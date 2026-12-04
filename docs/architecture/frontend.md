# Frontend

This file describes how this repository's own code is organized: a React single-page application
built with Vite, that renders data it fetches at runtime and stores none of its own. For the system
beyond this repository, see `deploy.md` and `data-pipeline.md` in this directory; for how
to build, test, and change this code, see `CONTRIBUTING.md` at the repository root.

## `src/config.json` is the spine

Confirmed by reading the file directly: `src/config.json` has two arrays, and almost every
structural change to this application starts by editing one of them.

`dashboards` currently has three entries (`user-activity`, `usage-behavior`, `hardware`), each
shaped `{ key, menuTitle, source, supportsRegions }`. `key` drives the route
`/dashboard/<key>` in `src/components/views/Main.jsx` and the navigation entry in
`src/components/views/Header.jsx`; `source` is an absolute production URL — confirmed, all three
currently point at `https://data.firefox.com/datasets/desktop/<key>`, which is exactly the bucket
path `data-pipeline.md` describes the transposer writing to. There is no environment variable for
the data source: you cannot point this application at a local transposer instance without editing
this file directly. **Adding a dashboard is adding one entry to this array**, plus an icon for its
link in the phone menu, a `.nav-<key> a::before` rule in `Header.styl`.

`nextButtons` has three entries shaped `{ from, to, text }`, each driving one "Proceed to …"
link via `src/components/decorators/withPageButtons.jsx`. `previousButtons` has the same shape and
drives the "Return to …" link that the same decorator puts beside it.

## Data flow

This application has no state library, no hooks-based state, and no Redux — state lives in
`this.state` on class components (the containers, the class `withFetch` wraps them in, `Spinner`,
and `LazyBoundary`), plus one `sessionStorage` key,
`preferredRegion`, set in `DashboardContainer.jsx`. Three containers do all of the data fetching:

| Container | Fetches | Notes |
|---|---|---|
| `containers/DashboardContainer.jsx` | `${source}/index.json` | title, description, metaDescription, sections, dates, metrics, summaryMetrics, `categories` (the region list), defaultCategory |
| `containers/MetricOverviewContainer.jsx` | `${dashboardSource}/${activeRegion}/${slug}/index.json` | title, description, `type: 'line'` or `'table'`, axes, columns, data, annotations |
| `containers/SummaryMetricContainer.jsx` | the same per-metric endpoint | buckets any population under 5% into an "Other" bucket |

`src/lib/withFetch.jsx` is the entire data-fetching layer, used in exactly those three files. It is
a higher-order component: `withFetch(props => url)(Container)` fetches the URL as JSON and passes
the container a `dataFetch` prop holding `pending`, `rejected`, `fulfilled`, `value`, and `reason`.
It refetches when the URL changes, going back to pending first, treats a non-2xx response as a
rejection, and ignores a response that arrives after a newer request has started. Responses are
kept in `src/lib/fetchCache.js` until the page reloads, so a page visited before shows its data on
the first render, and components asking for the same URL at once share one request. A failed
request isn't kept, so the next component to ask tries again. `src/index.jsx` uses the same cache
before React renders: on a dashboard's URL it calls `withFetch`'s `prefetchJSON` for that
dashboard's `index.json`. That way the request goes out while the much larger dashboard code is
still downloading, and `DashboardContainer` joins it when it mounts. Each container
handles those states itself: `DashboardContainer` renders `views/Spinner.jsx` while pending, the
two metric containers render a placeholder the size of what will replace it
(`views/MetricOverviewPlaceholder.jsx`, `views/SummaryMetricPlaceholder.jsx`), and all three render
`views/Error.jsx` on rejection. All reshaping of fetched data happens client-side, in the
`formatData` method of `ChartContainer`, `DataTableContainer`, and `SummaryMetricContainer` — `ChartContainer` sorts
its populations by maximum y-value and drops nulls; `DataTableContainer` sorts rows by value,
descending.

## Moving between pages

`views/Main.jsx` does on each client-side navigation what a full page load would. A link
navigation scrolls to the top; Back and Forward keep the position the browser restores. After
every navigation but the first page load, focus moves to the new page's heading, the element
marked `data-page-heading` with `tabIndex={-1}`, so a screen reader reads it and Tab continues
from there. Until the heading renders, `main` holds focus, and the heading takes it on arrival
unless the reader has moved focus by then. Pages with no heading of their own, such as Home,
leave focus on `main`. Only the page-level spinners (route loading and `DashboardContainer`)
announce "Loading" to screen readers, through a `role="status"` region filled when the dots
appear; the metric and summary placeholders are hidden from them.

## Rendering metric descriptions: a real sanitization boundary

Metric `description` strings are rendered as inline Markdown and inserted via
`dangerouslySetInnerHTML` — React's own escape hatch for inserting raw HTML, named the way it is
specifically to make a reader stop and check what's flowing into it. Confirmed by reading every call
site (`grep -rn "dangerouslySetInnerHTML" src/components/`): there are exactly four, two in
`views/Dashboard.jsx` (lines 57 and 65) and two in `views/MetricOverview.jsx` (lines 35 and 41).

The two files configure their `markdown-it` parser independently of each other, not from one shared
configuration — worth knowing before changing either, since a change to one does not affect the
other. Confirmed by reading both: `Dashboard.jsx` uses `markdownIt('zero').enable(['emphasis'])`;
`MetricOverview.jsx` uses `markdownIt('zero').use(markdownItSup).enable(['link', 'entity'])`.
Together, across the two files, exactly `link`, `entity`, `emphasis`, and `sup` are enabled on top
of the `zero` preset (which starts with every rule disabled, including raw HTML passthrough).
`src/tests/jest/MetricOverview.test.jsx` exists specifically to guard this — never widen either
file's enabled-rule list without extending that test to match.

### Security posture, as of this writing

`npm audit` reports no critical vulnerabilities against a fresh install; the exact count changes
as advisories are published, so run it rather than trusting a number here. This is down from an earlier, much worse baseline of 251 (21 of them critical), confirmed at the
time by tracing all 21 critical-severity package names through `npm ls <name>`: every one resolved
through exactly one of four build-only dependency roots — `react-scripts`, `nightwatch`, `request`,
or `npm-run-all` — none of which was imported by any file under `src/`, so none of them shipped to
the browser. All four have since been removed from this repository entirely (`react-scripts` and
`npm-run-all` replaced, `nightwatch` and `request` no longer used at all), which is why the critical
count is now zero.

Removing `metrics-graphics` also removed the only advisory against a package bundled into the
shipped build, a `d3-color` ReDoS pulled in by its `d3@4`. Every other flagged package is a build
or lint tool.

The one real, structural gap: **there is no Content-Security-Policy**, and the four
`dangerouslySetInnerHTML` sites above rely entirely on `markdown-it`'s `html: false` default
holding — true as of this writing, but not enforced by any test or header. Adding a CSP is a genuine
piece of security work, not something this documentation pass does on its own. It would have to allow `pa.firefox.com` in `script-src` and `connect-src`: Plausible's script runs with full access to the page, and can't be pinned with Subresource Integrity because its contents are controlled from Plausible's side.

## A confirmed code defect, not yet filed as an issue

Found while verifying this repository's own claims about itself. Two others found at the same time
have since been fixed (`c8422fb`, `96b5afc`).

- `views/SummaryMetric.jsx` line 67 defines a `_handleResize` method that is never attached to any
  event listener anywhere in the file (confirmed: no `addEventListener` call exists in it at all).
  The four hardware summary bars this component renders do not respond to window resize.

It is not filed as a GitHub issue as of this writing. Whoever picks it up should file it as an
issue first — this is exactly the kind of finding that belongs in the tracker, not as a
permanent list in this file, for the same reason the wider issue backlog isn't summarized in
these architecture docs.

## File layout

    src/
    ├── index.jsx                    entry: createRoot + HelmetProvider + BrowserRouter
    ├── config.json                  the route/dashboard table + page-button flow (above)
    ├── registerServiceWorker.js     only unregister() is called
    ├── setupTests.js                jest-dom matchers; fails on console.error
    ├── components/
    │   ├── containers/              6 class components; 3 fetch via withFetch (above)
    │   ├── decorators/              withPageButtons.jsx
    │   └── views/                   22 presentational .jsx files
    │       ├── styl/                Stylus source, hand-edited; includes/lib.styl holds shared variables
    │       ├── css/                 generated from styl/, gitignored — see CONTRIBUTING.md
    │       ├── fonts/                Mozilla Headline and Mozilla Text webfonts (woff2)
    │       └── img/                 header/ and footer/ (Firefox logos, Protocol social icons), icons/
    ├── lib/
    │   ├── fetchCache.js            withFetch's responses by URL, kept until the page reloads
    │   ├── lazyLoad.jsx             starts a dynamic import() now; renders the loaded code without suspending
    │   ├── LazyBoundary.jsx         error boundary + Suspense fallback; a failed chunk offers a page reload
    │   ├── measure.js               initPlausible(): loads Plausible's script unless Global Privacy Control or Do Not Track is on
    │   ├── withFetch.jsx            the data layer: fetches JSON and passes `dataFetch` to containers
    │   └── utils.js                 bumpSort, isFloat, prettifyNumber, getPageTitle
    └── tests/
        └── jest/                    unit tests, run by Vitest (see CONTRIBUTING.md)

    tests/
    └── playwright/                  end-to-end specs, run by Playwright (see CONTRIBUTING.md);
                                      deliberately at the repository root, not under src/

There is no `pages/`, `store/`, `hooks/`, `api/`, or `locales/` directory — this is a small enough
application that none has been needed. `public/` holds static files served as-is (`manifest.json`,
`contribute.json`, `img/`, and the Google Search Console verification file); `index.html` itself lives at the repository root, Vite's convention.
`scripts/indexHtmlPlugin.mjs` puts a copy of the header and an empty `main` into its `#root` at
build time and in the dev server, so the header paints as soon as the stylesheet arrives. React
replaces it on its first render. Every path serves the same `index.html`, so the copy can't mark
the current page's link: only React's header sets `aria-current`, and each link reserves the width
of its current-page style so that nothing moves when it does. The header's images are CSS
backgrounds, because Vite rewrites image paths in stylesheets but not in the copy. Below 880px the
links sit behind a menu button that React controls. The copy has the same button, closed and
doing nothing until React renders, so that the header doesn't change shape, and when scripts are
off, `@media (scripting: enabled)` in `Header.styl` lets the links show under the title instead. `src/index.jsx` renders that first time synchronously and, if a
visitor had already tabbed to a shell link or the menu button, moves focus to the same one in React's header. The dev server only adds styles once the scripts run, so there the
plugin also links the compiled `Application.css` and `Header.css` from the head, and the shell
doesn't paint unstyled. In a build, the same plugin lists the route chunks, what they
import, and their stylesheets as preloads, so they download alongside the main script rather than
after it. `lazyLoad` would fetch them anyway, so this adds no bytes. The chart chunk is left out,
because on a slow connection it takes bandwidth from the main script before anything needs it.
`tests/playwright/specs/fixtures/shell.spec.js` checks that the copy
matches `views/Header.jsx` and sits in the same place.
`build/` is gitignored output. Routes are exactly `/`, `/contact`, `/dashboard/<key>`, and a
catch-all not-found page.

## The dependency ceiling on modernizing this application

Two abandoned packages used to cap React at version 16: `react-refetch`, the data layer, and
`react-metrics-graphics`, the chart wrapper. `src/lib/withFetch.jsx` replaced the first. The charts
now draw with Observable Plot, a maintained library built on d3 7, through
`views/ObservablePlot.jsx`, which replaced the second and the abandoned `metrics-graphics` under it.

What holds the application on React 18 now is its lazy loading, not a dependency. React 19 keeps a
`Suspense` fallback on screen for at least 300 ms before revealing what it was waiting for. A
dashboard goes through two of those: the lazily loaded route in `views/Main.jsx`, then each
metric's lazily loaded chart in `views/MetricOverview.jsx`. The dashboard's data fetch can't start
until the first one ends. Measured on the production build with recorded data, the first chart
appeared after 45–80 ms on React 18 and 640–700 ms on React 19. Restructure that lazy loading before
moving to React 19, for example by loading the chart chunk with the dashboard and starting route
chunks before the first render.
