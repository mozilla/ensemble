# Contributing to ensemble

This is the canonical reference for building, testing, and changing this repository. For what the
system is and how its pieces fit together, see `docs/architecture/` instead — this file is about
how to work in the code, not what the code is.

## Build, test, and development commands

    npm install                          # confirmed clean on Node 24; no special flag needed
    npx playwright install chromium      # one-time browser download; needed before test:playwright

    npm start                            # npm-run-all --parallel watch:css watch:app -> Vite dev
                                          # server on :3000
    npm run build:css                    # one-shot Stylus compile; confirmed working, no flags needed

    npm run lint                         # lint:js (flat-config ESLint, covers .js and .jsx) + lint:styl
    npm run test:jest                    # vitest run; confirmed passing, no flags
    npm test                             # lint -> test:jest -> test:playwright -> npm audit
                                          # (posttest; never fails)

    npm run build                        # build:css -> build:app -> build:version.json (what CI and
                                          # the deploy run)
    npm run build:app                    # vite build; confirmed working, no flags needed
    npm run build:version.json           # writes build/version.json; must run after build:app, needs git on PATH
    npm run size                         # source-map-explorer on build/assets/index-*.js (rebuilds build/ with source maps first)
    npm run test:playwright              # every Playwright project; starts the dev server itself if
                                          # one isn't already running on :3000
    npm run test:playwright:recorded     # specs on the recording (CI's required check)
    npm run test:playwright:live         # the same specs on live data (CI's non-required check)
    npm run test:playwright:firefox      # recorded specs in Firefox over WebDriver BiDi (CI's non-required
                                          # check); needs Firefox installed, which Playwright doesn't download
    npm run record:fixtures              # re-record tests/playwright/fixtures/
    npm run generate:og-image            # redraw public/img/ogimage-v2.png, the sharing image

Run one Vitest file directly: `npx vitest run src/tests/jest/Dashboard.test.jsx` (confirmed
working). Run one Playwright spec directly: `npx playwright test home.spec.js`.

**Environment:** `.env` is checked into git and holds only public build-time config —
`VITE_SITE_TITLE='Firefox Public Data Report'`, `VITE_VALUE_DECIMAL_PLACES=3`. These are consumed by
`src/lib/utils.js` via `import.meta.env.VITE_*` —
Vite's own convention, not Node's `process.env` (which is not populated in the browser bundle at
all, except for the one special-cased `process.env.NODE_ENV` expression Vite replaces for
library-compatibility reasons). Override any of them inline: `VITE_SITE_TITLE='…' npm start`.

Plausible's script URL is not in `.env`. The deploy workflow sets `VITE_PLAUSIBLE_SCRIPT_URL` from the `PLAUSIBLE_SCRIPT_URL` variable of each GitHub environment, and `src/lib/measure.js` reads it, so a local run and CI load no analytics. The app only loads a per-site script on `pa.firefox.com` (`https://pa.firefox.com/js/pa-<id>.js`), and the deploy fails if an environment's variable is unset or anything else. To try it locally, set `VITE_PLAUSIBLE_SCRIPT_URL` inline.

This repository is a fully client-side bundle — anything in a `VITE_*` variable ships to the browser in
plain text, so a real credential never belongs in one, and this `.env` file deliberately holds none.

## Coding style and naming conventions

- `.jsx` for any file containing JSX — including `src/index.jsx` and `*.test.jsx`. Plain `.js` only
  for non-JSX modules (`lib/utils.js`, `setupTests.js`, `registerServiceWorker.js`, and the
  Playwright helper/config files under `tests/playwright/` and at the repository root).
- PascalCase filenames matching the default-exported component. Decorators are camelCase with a
  `with` prefix; `lib/lazyLoad.jsx` and `lib/LazyBoundary.jsx` are the exceptions (a small loader
  helper and an error-boundary component, not components themselves in the first case).
- One component per file, always `export default`. There are no named component exports anywhere in
  this repository; the only named exports at all are the helpers in `lib/utils.js`,
  `initPlausible` in `lib/measure.js`, and `unregister` in `registerServiceWorker.js`.
- The container/view split is the organizing principle — see `docs/architecture/frontend.md`.
  `containers/X.jsx` holds state and fetching and renders `views/X.jsx` with formatted props
  (`ChartContainer` → `Chart`, `DataTableContainer` → `DataTable`). Keep new data state out of
  `views/`: a view may hold only its own UI state, with `useState`.
- Function components are the default (18 of 22 views), written as anonymous default-exported
  arrows — `export default props => (...)` — with no `displayName` (hence `react/display-name:
  off`). Use a class only where state, refs, or lifecycle are genuinely needed: all 6 containers
  plus `ObservablePlot.jsx` (Observable Plot + `React.createRef`), `Spinner.jsx`, `MetricOverview.jsx`, `Footer.jsx`, and `LazyBoundary.jsx` (an error boundary, which must be a class component).
- Leading underscore for private class-property handlers (`_onRegionChange`, `_onDateChange`,
  `_setChartSize`). Keep using it in new code.
- Locals named `maybeX` hold a JSX fragment or `null` (`maybeDescription`, `maybeSummaryMetrics`,
  `maybeRegion`, `maybeGraphURL`). Keep the idiom.
- Styles attach via a global CSS side-effect import of the generated file at the top of the
  component: `import './css/Dashboard.css';`. Some components import several (`Chart.jsx` pulls
  `./css/Chart.css` and `./css/Metric.css`). `Metric.css` and `LabelledSelector.css` are shared partials with no component of their own.
- No TypeScript, no PropTypes, no CSS-in-JS or CSS Modules, no Prettier, no i18n. No MPL license
  headers on source files (unlike other MozMEAO repositories) — do not add them.
- `.editorconfig`: LF, final newline, trim trailing whitespace, 4-space indent for
  `py,yml,html,css,styl,js,json,md`. `.jsx` is missing from that list but 4-space is the de facto
  convention. No max line length is configured anywhere.
- Every dependency is exact-pinned — no `^` or `~` in `package.json`. Keep it that way.

**ESLint — one flat-config file, `eslint.config.js` at the repository root, covering both `.js` and
`.jsx`.** `npm run lint:js` runs `eslint .` with no other flags; there is no separate config for
`.jsx` and no invisible bundled config supplying one either (unlike the old create-react-app-era
setup, which linted `.jsx` invisibly through `react-scripts`). Errors: `eqeqeq`, `no-var`,
`prefer-const`, `no-console`, `no-global-assign`, `jsx-a11y/label-has-associated-control` (with
`assert: 'htmlFor'`), `no-redeclare` and `no-shadow` — the latter two with `builtinGlobals: true`,
so do not name a variable `name`, `status`, `history`, `event`, etc.
Warnings: `semi: always`, `prefer-arrow-callback`, `comma-dangle` (trailing commas required for
multiline arrays, objects, imports, and exports; never for function args or params). Off:
`react/prop-types`, `react/display-name`, `jsx-a11y/no-onchange`. `react/no-unescaped-entities`
forbids only `>` and `}`. `settings.react.version` is `'detect'` (reads the installed React version
automatically, rather than a hardcoded string). `src/tests/jest/**/*.test.jsx` additionally gets
`@vitest/eslint-plugin`'s recommended rules and Vitest's ambient globals (`it`, `expect`,
`beforeAll`, etc. — the same globals `globals: true` in `vite.config.mjs` provides at run time). Quote
style is not enforced (there is no `quotes` rule) — single quotes by convention. The `build`
directory is excluded via the config's own `ignores` array (flat config's replacement for
`.eslintignore`, which no longer exists).

## Supported browsers

We support browsers that are [Baseline Widely available](https://web.dev/baseline): the versions
of Chrome, Edge, Firefox, and Safari, on desktop and mobile, that support every feature that has
worked in all of them for at least 30 months. The floor moves forward on its own. To see today's
versions, run `npx browserslist "baseline widely available"`.

Use a web platform feature only if MDN or [webstatus.dev](https://webstatus.dev) marks it Baseline
Widely available. A feature marked Newly available works in the latest browsers but not yet in all
the supported ones.

`build.target` in `vite.config.mjs` is Vite's `'baseline-widely-available'`. Vite fixes the
versions that means at each major release, so they lag behind the policy. That is the safe
direction: Vite rewrites a little more syntax than it needs to. Vite adds no polyfills, so a
built-in method outside the policy ships as-is and throws in older browsers. Test code under
`tests/` runs in Node and Playwright's browsers, so the policy doesn't apply there.

## Styling: Stylus, outside webpack

`src/components/views/styl/*.styl` compiles to `src/components/views/css/*.css` via the `stylus`
CLI (`npm run build:css` / `watch:css`). Vite never sees the Stylus — this pipeline predates the
build tool and remains fully independent of it. One `.styl` file per component (PascalCase,
mirroring the component), plus `Application.styl` (global reset, Mozilla Headline and Mozilla
Text `@font-face`, body type, the page's frame, roughly 210 lines) and shared partials
`Metric.styl` and `LabelledSelector.styl`.

Shared variables and mixins live in `src/components/views/styl/includes/lib.styl`: the
breakpoints, the links' underline thickness, the Firefox.com design system's colours (named as in
its Figma file) and the dark theme's (from springfield's `flare-dark-theme.css`), the role colours
built from them, the font stacks, `$column-padding` and
`$frame-padding` for the centred content column and the header's and footer's content, the
dropdowns' and page buttons' heights, a mixin for each of the design's type styles, `page-title()`
for the dashboards' and Not Found's titles, and `trim()` and `figma-gap()`. Import it per-file with
`@import 'includes/lib'` — it is not globally injected.

Colour things with a role (`$page-color`, `$text-color`, `$focus-color`, `$pill-color`, …), not a
named colour or a hex value. Each role is `light-dark(<light>, <dark>)`, and `html`'s
`color-scheme: light dark` makes it follow the visitor's light or dark setting. So a new colour
needs a new role with both values, taking the dark one from springfield's dark theme. A colour
that is the same in both schemes, such as the footer's, is still written directly (stylint's
`colors` check is off).

Forced colours replace an icon mask's `background-color` with the forced background, so the icon
vanishes. Give each mask a `@media (forced-colors: active)` rule with `forced-color-adjust: none`
and a system colour (`ButtonText`, `LinkText` or `CanvasText`). The charts' and summary bars'
colours, written in `Chart.jsx` and `SummaryMetric.jsx`, pair any colour too dark for the dark
panel with a lighter one in a `light-dark()` string. `dark-mode.spec.js` checks every page's text,
icons, chart lines and summary segments in the dark scheme. `forced-colors.spec.js` and
`forced-colors-dark.spec.js` run the tests in `tests/playwright/forcedColorsTests.js` in a light and
a dark forced theme, so a new colour is checked in both.

Figma measures the space between two lines of text from the baseline of one to the top of the
capitals of the next. Turn such a gap into a CSS margin with `figma-gap()`, rather than trimming
the text with `text-box-trim`: the fallback fonts' capitals are a different height from the
Mozilla fonts', so trimmed text would move when the fonts arrive, which `font-fallback.spec.js`
catches. Padding is measured to the capitals too, so text right after a padding, such as a
dashboard's title below `main`'s, needs `figma-gap(0, 0, trim(…))` as its top margin.

This styling is not BEM. ID selectors carry the page landmarks — `#application`, `#main-header`,
`#main-navigation`, `#dashboard`, `#summary-metrics`, `#region`,
`#introduction` — with flat lowercase-dash classes for repeated pieces (`.metric-overview`,
`.dashboard-section`, `.data-table-wrapper`, `.labelled-selector`, `.page-buttons`, `.next-button`, `.striped`,
`.bar-label`). Descendant nesting with `&` handles states; responsive rules live in
`@media $base-tablet` / `@media $base-desktop` blocks at the bottom of each file. **Those element
IDs are also the end-to-end test selectors — renaming one breaks those tests silently.**

Inside a `@media` block, write a nested media query's selectors out in full. Stylus drops `&`
there: `.menu-button { @media (forced-colors: active) { &::before { … } } }` inside
`@media $menu-collapsed` compiles to a bare `::before`, which matches every element. Check the
compiled CSS after nesting one.

stylint (`.stylintrc`) runs with `maxErrors: 0` and `maxWarnings: 0`, so any finding fails the lint.
It enforces the CSS-like Stylus dialect, not the terse indented syntax: 4-space indent, single
quotes, `brackets: always`, `colons: always`, `semicolons: always`. Also `noImportant: true`,
`leadingZero: false` (`.5`, not `0.5`), `zeroUnits: never` (`0`, not `0px`), `universal: never` (no
`*`), `prefixVarsWithDollar: always`, `namingConvention: lowercase-dash` with
`namingConventionStrict: true`, `zIndexNormalize: 10`. Escape hatches are `// @stylint off` / `on` /
`ignore` comments — see the `@font-face` block in `Application.styl`.

## Writing code for the next reader

Code is read far more often than it is written, and in this repository the next reader is often
arriving after a long gap. Optimize for them.

- Use full, descriptive names. No single letters, no invented abbreviations. `activeRegion`, not
  `r`.
- Comments explain what and why, briefly, and only where the logic is non-obvious. Well-named code
  needs none. Delete comments that restate the code.
- Comments must stand on their own. Never reference a spec, a plan document, a requirement label, or
  a ticket ID as the explanation — the comment must make sense to someone who has only the file in
  front of them. A cross-reference alongside a self-contained explanation is fine.
- Never describe code that no longer exists. After a refactor, delete the comments it falsified.
  Prefer deleting an obsolete comment, branch, or test over leaving it beside its replacement.

## Testing guidelines

**Vitest + React Testing Library**, configured in the `test` block of `vite.config.mjs` (the same file that
configures the Vite build) — `environment: 'jsdom'`, `globals: true`, `setupFiles:
['./src/setupTests.js']`, scoped to `include: ['src/tests/jest/**/*.test.jsx']` specifically so
Vitest's own default file-discovery glob doesn't also try to run Playwright's `.spec.js` files.
Test files live in `src/tests/jest/`, named `PascalCase.test.jsx` (the directory is still
named `jest` even though Vitest is what actually runs these — a naming leftover from before this
repository's toolchain migration, not worth a rename on its own). JSX uses the automatic runtime, so test
files don't import React. They import `render` and `screen` from `@testing-library/react` and assert on the rendered DOM —
`container.querySelector('#dashboard-description')`, or `innerHTML` where the markup itself is the
point, as in the sanitization test. Wait with React Testing Library's
`waitFor` or `findBy*`, not `vi.waitFor`: React 18 warns when a lazily loaded route finishes outside
React's act(), and only RTL's helpers allow for that while they wait. The setup file also registers the jest-dom matchers
(`toHaveTextContent`, `toBeInTheDocument`) and fails any test that calls `console.error`
unexpectedly, so React warnings show up as failures. A test that expects an error replaces it first
with `vi.spyOn(console, 'error').mockImplementation(() => {})`. The existing style is top-level
`it(...)` with long descriptive sentences. No snapshots.

Containers fetch through `src/lib/withFetch.jsx`, which calls `window.fetch` with a `Request` each
time it fetches. Stub it with `fetchMock = vi.spyOn(window, 'fetch')` in `beforeEach` and read the
URL from `fetchMock.mock.calls[n][0].url`; `SummaryMetricContainer.test.jsx` is the simplest
example. The setup file restores the spy after each test. Containers whose view needs real layout (`views/Chart` uses Observable Plot) are tested by
replacing that view with `vi.mock` and asserting on the props it received, as
`SummaryMetricContainer.test.jsx` also does. Plain-markup views such as `views/DataTable` render for real.
`Chart.test.jsx` renders the real `views/Chart`, because Observable Plot draws real SVG in jsdom, and
asserts on the drawn chart: `svg.scale('y').domain`, tick text, line strokes (a palette colour's
`light-dark()` string, as written) against legend colors,
and the `chart-*` classes on each mark. jsdom can't hover, so the readout tests set `svg.value` and
dispatch an `input` event, as Plot does. `SummaryMetric.test.jsx` renders the real summary bar, which is plain
markup: each segment's share is its inline `flex-grow`, and the tests find its tabs and panels by role.
`Routes.test.jsx` renders `views/Application` inside `MemoryRouter` through a single `renderAt(path)`
function, so a router upgrade changes one place. It wraps the app in react-helmet-async's `HelmetProvider`.
Any test that renders a page with a `<Helmet>` needs that provider:
`render(ui, { wrapper: HelmetProvider })`. Its route cases come from
`config.json`. ESLint
allows the name `screen` in test files despite `no-shadow`'s `builtinGlobals`, because importing
React Testing Library's `screen` is that library's documented idiom.

**Playwright** specs live in `tests/playwright/specs/`, configured by `playwright.config.js` at the
repository root. Specs are `camelCase.spec.js` or `kebab-case.spec.js` (matching the component or
page under test), CommonJS. Every spec except `jsDisabled.spec.js` imports `test`, `expect` and,
where needed, `readFixture` from `tests/playwright/fixtureData.js` rather than from
`@playwright/test` — for example `test('Page loads', async ({ page }) => { await
expect(page.locator('#introduction')).toBeVisible(); })`. Shared helpers (`formatPercent`, `linkWorks`,
`linksWork`, `flagForUpdate`, `metricTitleIsCorrect`, `changeRegionAndWaitForMetrics`, and the
contrast helpers `contrastRatio`, `paintContrast`, `iconContrast` and `textContrastFailures`) live
in `tests/playwright/utils.js`. `linkWorks` and `linksWork` check only links within the app and skip
external URLs, which failed too often for reasons outside this repository. `flagForUpdate`
deliberately fails when an element count changes, to force a human to look. Playwright starts the
dev server itself (`webServer: { command: 'npm start', ... }`) if one isn't already running on
`:3000`, reusing an existing one when there is one — so if something unrelated is on `:3000`, the
suite silently tests that instead.

The same specs run in two modes, chosen by Playwright project:

- **Recorded**, the `chromium` project (every spec but `jsDisabled.spec.js`) plus `chromium-no-js`
  (`jsDisabled.spec.js` only, with `javaScriptEnabled: false`; Chromium-only because the Nightwatch
  suite it replaced only tested Chrome). `npm run test:playwright:recorded` runs these, and so does
  CI's "End-to-end tests" check, which the `main` ruleset requires before merging.
  `fixtureData.js`'s `test` answers every `https://data.firefox.com/datasets/desktop/**` request
  from `tests/playwright/fixtures/`, whose paths mirror the URLs, and answers other third-party
  requests (Plausible) with an empty response. It fails the test on any page error, any
  console error, or any dataset request with no recording. Only the default region and `Germany`
  are recorded; a metric request for another region is served the default region's file for the
  same metric, so specs can pick any region, while a missing metric or dashboard still fails.
- **Live**, the `live-data` project: the same specs, minus `fixtures/` (which read their expected
  values from the recording) and `jsDisabled.spec.js`, against the real data.firefox.com with no
  interception, other than signalling Global Privacy Control so the run doesn't count as visitors in
  Plausible. `npm run test:playwright:live` runs these, and so does CI's "Live data tests"
  check, which is **not** required.
- **Firefox**, the `firefox-bidi` project: the recorded specs, minus `jsDisabled.spec.js`, in a
  stock Firefox driven over WebDriver BiDi (Playwright's `moz-firefox` channel, not its patched
  `firefox` build). Playwright doesn't download that browser: it uses the Firefox installed on the
  machine, or the one at `FIREFOX_PATH`. `npm run test:playwright:firefox` runs it, and so does CI's
  "Firefox end-to-end tests" check with the current release, which is **not** required.
  `npm run test:playwright` runs every project, so it needs Firefox too.

Locally, Playwright reuses a dev server already running on port 3000 instead of starting its own.
Its own server sets a fake `VITE_PLAUSIBLE_SCRIPT_URL` for `measure.spec.js`, so that spec fails
against a plain `npm start`. Stop that server first, or start it as
`VITE_PLAUSIBLE_SCRIPT_URL='https://pa.firefox.com/js/pa-test.js' npm start`.

A spec that expects errors allows them with `test.use({ allowedErrors: /pattern/ })`. That takes a
single RegExp because `test.use()` reads an array as a `[value, options]` pair. To change one
response, register a later `page.route()`, which takes precedence, as `errors.spec.js` and
`descriptions.spec.js` do. The specs about what charts draw (`chart-series`, `region-data`,
`summary-bars`, `dates`, `boundaries`) serve a small controlled JSON body for one metric this way,
so their assertions don't depend on what was recorded. The `fixtures/` specs read expected values with `readFixture(...)`; the
`dashboards/*.spec.js` specs hardcode exact metric titles and section ordering. Those hardcoded
values match the recording, and the live check compares them with reality — so upstream data
changes break the live check by design. That is not a bug in the tests: a red "Live data tests"
means the recording is stale, and the fix is to update it in a separate pull request.

### Running the tests against live data

1. Run `npx playwright install chromium` once.
2. Run `npm run test:playwright:live`. It starts the local dev server and runs the specs against
   data.firefox.com.
3. To test a deployed site instead, run
   `PLAYWRIGHT_BASE_URL=https://data.firefox.com npm run test:playwright:live`. Any other
   environment works the same way; with `PLAYWRIGHT_BASE_URL` set, no local server is started.
   The deploy workflow runs this against each environment after deploying to it.
4. If port 3000 is already in use by something else, start `npx vite --port 3001 --strictPort` in
   another terminal and run with `PLAYWRIGHT_BASE_URL=http://localhost:3001`.
5. Expect failures when upstream data has changed. Read them as "the recording is stale", not "the
   code is broken". The hardware dashboard is slow to draw on first load with the full live
   data, so its "Charts render" test can need the retry.

### Updating the recorded data

1. Run `npm run record:fixtures`. It replaces `tests/playwright/fixtures/` with each dashboard's
   `index.json`, plus every metric and summary metric for the default region and for `Germany`
   where the dashboard supports regions, trimmed to the 12 most recent dates (the full hardware
   history runs to several megabytes).
2. Run `git diff --stat tests/playwright/fixtures` and skim it for unexpected changes: new or
   removed metrics, regions, titles, or odd populations such as a `"NULL"` bucket.
3. Run `npm run test:playwright:recorded`.
   - Failures in the `fixtures/` specs mean the data's shape changed, because those specs read
     their expected values from the recording.
   - Failures in the hardcoded-title specs (`dashboards/`) mean titles or ordering changed. Update
     the hardcoded expectations to match.
4. Run `npm run test:playwright:live`. It should now agree with the recorded run.
5. Commit the recording and any spec updates together, in one commit titled like "Re-record
   Playwright fixtures".

Tests describe the code as it is now. Assert what the code does; never add a test whose purpose is
to prove that removed behavior is absent — a negative assertion about history passes forever while
documenting nothing. Each test builds only the data it needs; there is no shared mega-fixture. Keep
assertions at the point where the thing is rendered rather than behind a `_getElement(wrapper)`-
style indirection layer, so a failure points straight at the markup it cares about.

## Footguns

| Trap | What happens |
|---|---|
| Switching branches without reinstalling | `node_modules` is not tied to git state. A branch switch can leave it holding packages from a different branch's `package.json` (a missing binary, a wrong dependency version resolved) that look like genuine bugs. Run `npm install` after every branch switch before trusting any command's output. |
| Gitignored `src/components/views/css/` | A fresh clone cannot resolve the CSS imports until `npm run build:css` runs. Never hand-edit `css/` — edit `styl/`. |
| Renaming a landmark ID | Breaks Playwright selectors silently. |
| `build:version.json` | Needs `build/` to already exist and `git` on PATH; must follow `build:app`. |
| `no-shadow` / `no-redeclare` with `builtinGlobals` | Naming a local `name`, `status`, `history`, `event` is a hard error. |
| Observable Plot charts and `g.chart-line path` | A population with a single data point, or a point with gaps on both sides, draws a zero-size line piece, shown as a dot (`g.chart-point circle`) instead. A line breaks wherever its population skips a date that another population on the chart has. To check that a chart drew a line, use `g.chart-line path` with `.filter({ visible: true }).first()`. A population with no points keeps its legend entry but draws no line, so match lines to legend entries by color, not by index. |

Known rot, recorded for recognition only, not as a roadmap: `react-app-polyfill` and
`babel-polyfill`, plus a `browserslist` of `>0.2%, not dead, not ie <= 10, not op_mini all`, were
IE11-era targeting — both removed in the Vite migration, since IE11 support was already effectively
dead. `distinct-colors@3.0.0` has no newer major.

## Git workflow

Work on a dedicated branch named `<issue-number>--kebab-case-summary` (for example,
`409--hardware-resize-performance`). If the issue ID is not obvious from the request, ask for it,
along with a short summary for the branch name, then read
`https://github.com/mozilla/ensemble/issues/ISSUE_ID` before writing any code — many of these
issues are years old, and the discussion carries context the title doesn't.

Work that will not finish in one session, or that touches several files, a migration, or a tooling
replacement, gets a written design document — an ExecPlan — committed to `docs/execplans/` alongside
the change it describes. See that directory's own `README.md` for the shape; a single-file fix or
anything a commit title already describes does not need one.

## Commit and pull request guidelines

Keep commit titles short and imperative, and reference the issue when there is one (`Display times
using UTC timezone`, `Fix hardware resize thrash (#409)`).

This project maintains a hand-managed version number in `package.json` that is not semver — the
first digit for major changes, the second for medium, the third for small — historically bumped at
deploy time. Do not bump it casually; ask.

If a changeset adds or changes a GitHub Actions workflow in `.github/workflows/`, check it with
[Zizmor](https://zizmor.sh/) before considering the work complete.

### Writing PR descriptions

There is no `.github/PULL_REQUEST_TEMPLATE.md` in this repository, so use these four headings every
time: **One-line summary**, **Significant changes and points to review**, **Issue / Bugzilla
link**, **Testing**. Answer one that doesn't apply with `n/a` — one word is a complete answer, and
inventing content to fill a heading is worse than admitting it is empty.

A description directs the reviewer's attention. It does not restate the diff, and it does not
explain this codebase back to the team that owns it. Check what actually changed
(`git diff --stat main...`, plus a scan for config, fixtures, and deletions) before writing, so the
description matches reality.

Take length out of describing the change.

**One-line summary.** One or two sentences: what the change does, and why, where the title does not
already make that obvious. Compress rather than qualify. "Debounce the hardware chart resize
handler" beats a long sentence explaining the whole mechanism and its motivation — say the point
once, and let the bullets below carry the rest.

**Significant changes and points to review.** Short bullets, most significant first, one clause
each. Nest a sub-bullet only where a consequence needs one; never go past two levels. Name a file
where the file is the point — "Remove the unused `BrowserHacks.styl`" — and prefer the bare filename
when it identifies the thing on its own.

Rejected, as a first draft might read:

> - **Debounced resize handler** (`ChartContainer.jsx`) — the hardware dashboard was thrashing on
>   every resize. **This is the most critical part to review** — it's the redraw path every chart on
>   the site shares.

Replacement, as it should read:

> - Replace one unthrottled `resize` listener per chart with a single, debounced listener shared
>   across all `ChartContainer` instances.
> - The hardware dashboard's 11 charts no longer each trigger their own redraw on every resize event
>   (#409).

- Say what changed. Add why only where the change does not already imply it.
- Do not rate your own change. No "low risk," "mechanical," "straightforward," and never a reflexive
  "this is the most critical part to review" — most PRs have no such thing, and a rating carries
  nothing a reviewer can act on.
- Do flag a change that is genuinely high-risk or wide blast radius, in one line, stating its reach
  as a fact rather than a rating: a change to the `markdown-it` sanitization allowlist (reaches every
  metric description on the site), a renamed landmark ID (breaks the end-to-end suite silently), or
  anything touching `config.json`'s shape rather than just its content.
- A side-effect worth knowing about but not risky — a duplicate file deleted, a stray import removed
  — is a plain bullet like everything else.
- Fold low-risk, mechanical fallout — a regenerated lockfile, a renamed CSS class, a fixture update
  — into its own short item after the substantive bullets, so it doesn't crowd out what the reviewer
  actually needs to think about.
- Flag genuine uncertainty about your own work — distinct from rating risk. Naming a real unknown is
  often the most useful sentence in the description.
- Never explain mechanics the team already knows: why `withFetch` isn't mocked in a test, how
  the container/view split works, what `flagForUpdate` does.
- Never describe your own process — not which approach you tried first, not what a review caught,
  not that the branch is stacked on another. Deliberately deferred scope is worth stating
  ("Ports the Nightwatch specs as-is; re-baselining the stale content assertions is a separate
  pass"), as is a change's provenance where it matters ("Matches the Playwright config shape already
  used in mozmeao/springfield and mozmeao/bedrock").

**Issue / Bugzilla link.** The full tracker URL, or `n/a`. List all of them where a change closes
more than one, and give context on a cross-reference: "Follow-up to #409, addressing the
WebKit-specific slowness noted while porting the end-to-end suite."

**Testing.** What a reviewer does by hand to check this. The one section worth expanding.

- Open with prerequisites where there are any: "Run `npm run build:css` first."
- Include setup commands a reviewer must run to see the change at all. Leave out test and lint
  commands (`npm test`, `npm run lint`) — those only re-check what CI already checks.
- Give the URL to load — `http://localhost:3000/dashboard/hardware`, not just "the hardware
  dashboard" — and the expected result once there.
- One step per thing to verify, phrased as a check — "Check the dashboard doesn't hang on resize,"
  not "resize the window → dashboard redraws instantly." `- [ ]` checkboxes where the reviewer is
  working through a list.
- Ask plainly for a close look when you want one.
