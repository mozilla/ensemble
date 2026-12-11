# Redesign the Hardware page from the Figma "Coat of Paint" designs (WT-2003)

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`,
`Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds. It is
maintained in accordance with `.claude/skills/execplans/references/PLANS.md`.

## Purpose / Big Picture

The Hardware page (`/dashboard/hardware`) already has the new frame from the Usage Behavior work:
the header, the white page card, the footer, the restyled metric headings and chart panels, and
the "Return to …" button. Its own parts still look like 2018. Purple full-width bars with plain
white text head each group of metrics. The four summary bars at the top are thin and drawn in
bright blue, red and green, at most 450px wide, with a round dot as a pointer. They don't follow
the window when it is resized. And the description is squeezed into a 578px column beside a
region dropdown that Hardware doesn't have.

After this work the page matches Mozilla's redesign at 1440px and 393px. Each group of metrics
opens with a rounded purple label. The summary is a section like the others, with its date
dropdown at the left. Below that are four 24px bars in the design's purples, reds, oranges and
yellows, in two columns on wider screens. Each bar has a pointer and a label under the segment
being read. The bars fill their column at any width and keep filling it as the window changes.
Each bar is a single stop in the keyboard's Tab order, and the arrow keys move between its
segments, as they do in a set of tabs. So keyboard and screen reader users can read every
segment's value, not only the largest. The description runs the full width of the column.

To see it, run the dev server and open <http://localhost:3000/dashboard/hardware> at 1440px and
at 393px. Compare it with the Figma frames named in `Context and Orientation`. The design's
sidebar of section links is not part of this plan (see Decision Log).

## Progress

- [x] (2026-12-07) Compared the Hardware frames with the page and the code, recorded the
      requester's decisions (this branch, no sidebar for now) and drafted this plan.
- [x] (2026-12-07) Milestone 1: section labels, the full-width description and the spacing
      between groups. The new `hardware.spec.js` test failed without the changes (description
      578px wide, not 934px) and passes with them. Measured: labels are 107.59px tall at 1440px
      (Figma's 108 is 40 + 27.6 + 40, rounded) and 102.08px at 393px, 59.04px above their first
      metric heading, and 104px or 80px below the group before. User Activity's and Usage
      Behavior's headers measure the same as before at 1440px and 393px. `npm run lint` and
      `npm run test:jest` pass. `npm run test:playwright:recorded` passes apart from
      `measure.spec.js` on the reused server.
- [x] (2026-12-07) Milestone 2: the summary bar rebuilt as HTML, without D3. 11 of the 12 tests
      in the new `SummaryMetric.test.jsx` failed against the old bar, and all pass against the new
      one. The 3 new `summary-bars.spec.js` tests pass. Measured at 1440px: the bar is 19.08px below
      its title, the pointer and the label are centred on their segment, the label is 26.32px below
      the bar, and an item is 107.59px from its title's capitals to its label's baseline. `npm run
      lint`, `npm run test:jest` (169 tests) and `npm run build` pass. `npm run
      test:playwright:recorded` passes 154 tests, and fails only `measure.spec.js` on the reused
      server.
- [x] (2026-12-07) Milestone 3: the summary section's layout. Measured at 1440px and 393px: the
      description's last baseline is 80px above the heading's capitals, the dropdown is 24px below
      the rule, the first titles' capitals are 24px below the dropdown, rows (and, on a phone,
      items) are 24px apart from label baseline to title capitals, and the last label's baseline
      is 104px (80px on a phone) above the first group's label. The columns are 427px wide and
      80px apart at 1440px. `font-fallback.spec.js` passes on Hardware at 375px, 412px and 1280px.
      Usage Behavior's Top Add-ons dropdown and table measure the same as before at both widths.
      `npm run lint` and `npm run test:jest` pass, and `npm run test:playwright:recorded` passes
      157 tests, failing only `measure.spec.js` on the reused server.
- [x] (2026-12-07) Milestone 4: check against Figma, full validation, and `Outcomes &
      Retrospective`. The page's boxes agree with `get_metadata` on both frames: the intro at 146px
      (136px on a phone), 80px to the summary, 104px (80px) to the first label, 64px from each
      label to its first metric and between metrics, 104px (80px) between groups, and 80px from the
      last group to the page buttons. Windows of the page at 1440px and 393px match the frames'
      screenshots apart from the decided differences, and look right at 768px and 1024px. Against
      a worktree of `b30847c`, User Activity, Usage Behavior and Home are pixel-identical at 1440px
      and 393px. At 375px, 1440px and 2560px, arrowing through all 12 segments selects each one,
      keeps its label inside its bar, and never makes the page scroll sideways. Validation: `npm run
      lint` clean; `npm run test:jest` 169 passed; `npm run build` succeeds, and `package.json` no
      longer lists `d3-scale` or `d3-selection`; `npm run test:playwright:recorded` 154 passed and
      4 skipped against a server started with `VITE_PLAUSIBLE_SCRIPT_URL` (the 4 skip whenever
      `PLAYWRIGHT_BASE_URL` is set, and passed on the reused server); `npm run
      test:playwright:live` 68 passed.

## Surprises & Discoveries

- Observation: the summary bars never redraw when the window is resized. `SummaryMetric.jsx`
  measures the column once when it mounts. Its `_handleResize` method is never attached to an
  event. `docs/architecture/frontend.md` records this as "a confirmed code defect, not yet filed
  as an issue".
  Evidence: no `addEventListener` call in `src/components/views/SummaryMetric.jsx`.
- Observation: a sidebar's link names would come from the metrics' own files, not the dashboard's
  `index.json`, which lists only each section's title and its metrics' slugs. Each metric's title
  is in its own `<source>/default/<slug>/index.json`. `withFetch` keeps one request per URL and
  shares it, so a sidebar asking for those files would cost no extra requests. This is recorded for
  whoever builds the sidebar later.
  Evidence: `tests/playwright/fixtures/hardware/index.json` has `sections[].metrics` as slugs
  only. `src/lib/withFetch.jsx`'s `cachedFetch` reuses an entry per URL.
- Observation: on the recorded data the summary bars have 2 to 4 segments. Populations under 5%
  are combined into "Other", so in theory a bar could have 20.
  Evidence: `gpuVendor` has 5 populations, `cpuVendor` 4, `osName` 11, `hasFlash` 1 (shown as
  True and False). The page at 1440px showed 4, 3, 3 and 2 segments.
- Observation: the design's summary hides its date dropdown. The summary is a `Section Master`
  instance with `showDateDropdown` false, but the same component's dropdown, used under Usage
  Behavior's Top Add-ons, shows where it goes: 24px below the heading's rule and 24px above what
  follows.
- Observation: removing `d3-scale` and `d3-selection` from `package.json` doesn't remove them from
  `node_modules`. Observable Plot depends on all of `d3`, which depends on both. So
  `npm ls d3-scale d3-selection` still lists them, under `@observablehq/plot`. Validation item 5
  now checks that they aren't direct dependencies.
  Evidence: `npm ls d3-scale d3-selection` shows `@observablehq/plot@0.6.19 > d3@7.9.2 > d3-scale@4.0.3`.
- Observation: `AGENTS.md`, `CONTRIBUTING.md` and `docs/architecture/frontend.md` said the
  application had no state hooks. That had been untrue since the Usage Behavior plan gave the
  header's menu button a `useState`. All three now say that two views keep their own UI state with
  `useState`, and the rule "keep new state out of `views/`" now says data state.
- Observation: stylint's list of valid properties doesn't have `container-type` or `rotate`. Both
  are now in `.stylintrc`'s `customProperties`, beside `mask` and `gap`.
- Observation: the section label's 40px desktop title has no type style in Figma. The phone
  label uses `Mobile/text-title-md`, 32px on a 1 line height. The desktop label is condensed
  Mozilla Headline 600 at 40px, 0.95 line height and -0.2px tracking, with no style name.

## Decision Log

- Decision: the design's sidebar of section links (`Side Bar`, `123822:167196`) is left out.
  Rationale: the requester said to ignore the sidebar for now. The layout below doesn't rule it
  out: the content column keeps its width and position, and the sidebar would sit in the space to
  its left at 1440px.
  Date/Author: 2026-12-07, requester.
- Decision: this work stays on branch `WT-2003--usage-behavior-redesign`, with its own plan file.
  The file's name doesn't repeat the branch's summary, as the addendum to `PLANS.md` asks, because
  the branch already has the Usage Behavior plan (`docs/execplans/2026-12-03-usage-behavior-redesign.md`).
  Rationale: the requester chose to keep one branch. The two plans are separate pieces of work,
  and the `execplans` skill forbids a second plan for the same work, not a plan for different
  work.
  Date/Author: 2026-12-07, requester.
- Decision: the summary bar is rebuilt as HTML and CSS, and `d3-scale` and `d3-selection` are
  removed from the dependencies.
  Rationale: the design's bar is a row of segments with rounded ends, a pointer and a text label.
  In HTML the segments are percentages of a fluid row, so the bar fills its column at any width
  without measuring it. That also fixes the resize defect (see Surprises). The label is ordinary
  text in the site's fonts. `SummaryMetric.jsx` is the only file that imports either package.
  Date/Author: 2026-12-07, Claude.
- Decision: each bar follows the tabs pattern of the WAI-ARIA Authoring Practices Guide (APG),
  with automatic activation. The row of segments is a `tablist`, labelled by the item's title.
  Each segment is a `<button role="tab">` with `aria-selected`, and with `aria-controls` pointing
  at its label. Each label is a `tabpanel` labelled by its segment, hidden unless that segment is
  selected. The bar is one Tab stop, which lands on the selected segment: that segment has
  `tabindex="0"` and the others `-1`, a "roving tabindex". Left and Right select the previous or
  next segment and move focus to it, wrapping at the ends, and Home and End go to the first and
  last. Up and Down are left to scroll the page, as the APG says for a horizontal tab list.
  Hovering or clicking a segment selects it too, without moving focus.
  Rationale: today only the mouse can show a segment's value, and a screen reader reads only the
  largest. The requester asked for one Tab stop per bar, with arrow keys inside it as in tabs,
  and for fitting ARIA roles. The APG defines tabs as panels shown one at a time, each labelled by
  a tab, and that is how the bar works: a segment shows its own label below. The radio group and
  listbox patterns use the same keys, but they announce a choice to be made, as in a form, which
  this isn't. The APG recommends automatic activation when a panel shows at once, as these do.
  Date/Author: 2026-12-07, requester (one Tab stop, arrow keys) and Claude (the tabs pattern).
- Decision: each segment's tab is named with its value as well as its name, for example
  "Intel (63.744%)". The panels are not in the Tab order.
  Rationale: a screen reader reads a tab's name as focus reaches it, so arrowing along the bar
  reads every value. The APG says a panel with nothing focusable in it should have
  `tabindex="0"`. Here that would give every bar a second Tab stop, for text its tab has just read
  out. A screen reader can still reach a panel with its reading keys.
  Date/Author: 2026-12-07, Claude.
- Decision: the segments are coloured in the order light purple `#7543e3`, red `#ff453f`,
  orange +1 `#ff9456`, yellow -1 `#ffe500`, purple `#3a0f6e` and black 1 `#42414d`, then the same
  six again.
  Rationale: the first four are the design's, in its order. It uses no more than four. The next
  two are the design system's other colours on this page, and both are distinct from yellow,
  which they would follow.
  Date/Author: 2026-12-07, Claude.
- Decision: the pointer is the design's SVG, used as a CSS mask, so that it can take the colour of
  whichever segment it points at. As before, a segment under 4% gets its label but no pointer.
  Rationale: Figma draws it in the first segment's purple. A segment under 4% can be narrower than
  the 24px pointer.
  Date/Author: 2026-12-07, Claude.
- Decision: a label is centred under its segment unless that would take it past either end of
  the bar. Then it stops at the end.
  Rationale: the design centres it. Centred under a thin last segment, a label would hang past the
  column, and on a phone past the window, which would scroll sideways.
  Date/Author: 2026-12-07, Claude.
- Decision: the summary keeps its date dropdown, at the left between its heading and its bars.
  Rationale: the bars show one week's values and the dropdown picks the week. The site's own
  content is the authority (see the Usage Behavior plan's first decision).
  Date/Author: 2026-12-07, Claude.
- Decision: the description takes the whole column when a dashboard has no region dropdown.
  Rationale: Hardware's `Page Intro` (`123845:171393`) has no dropdown and its text fills the
  934px. Usage Behavior's, beside a dropdown, is 578px wide.
  Date/Author: 2026-12-07, Claude.
- Decision: the section label's 40px title, the two-column summary and the 104px gap between
  groups start at `$base-tablet` (550px). Below it they are 32px, one column and 80px.
  Rationale: Figma has only the 1440px and 393px frames, and the Usage Behavior work switches its
  type and layout at `$base-tablet` too.
  Date/Author: 2026-12-07, Claude.
- Decision: a label is kept inside the bar with CSS, not measured with JavaScript. `.summary-bar`
  is a size container, and a label's `translate` is
  `clamp(0px, var(--centre) * 100cqw - 50%, 100cqw - 100%)`, where `--centre` is the middle of
  its segment as a fraction of the bar. The pointer uses the same `--centre`.
  Rationale: it needs no layout effect and no `ResizeObserver`. It also follows the label's own
  width when the fonts arrive, which an observer on the bar would miss.
  Date/Author: 2026-12-07, Claude.
- Decision: the focus ring is inside the focused segment, a 2px blue ring with 2px of white inside
  it, drawn with inset `box-shadow`. The bar clips its segments to its rounded ends.
  Rationale: a plain blue outline inside a purple segment has a contrast of about 1.2:1. An outline
  outside the segment would mean rounding the end segments instead of clipping the bar, and the
  bar then loses its rounded end when its last segment is thinner than its 4px corner, as Has
  Flash's 0.18% "True" is. With two colours, one of them stands out against any segment.
  Date/Author: 2026-12-07, Claude.
- Decision: in forced colours, the segments and the pointer keep their colours, and the focused
  segment's ring has a 2px `Highlight` outline over its blue.
  Rationale: forced colours painted every segment and the pointer in the page's background
  colour, so the bar disappeared, and they removed the ring's box shadow. A Codex review found the
  ring, and a Copilot review the colours. The colours are the data, as in a chart, so the bar opts
  out with `forced-color-adjust: none`, which brings the ring back too. Chromium takes forced
  colours from `emulateMedia` and Firefox from a setting, so `forced-colors.spec.js` runs in both.
  Date/Author: 2026-12-11, Claude.
- Decision: hovering a segment still selects it, but the focused segment stays the bar's Tab stop
  until focus leaves the bar. A change of values resets the selection itself, not only what shows.
  Rationale: a Copilot review found two faults. With focus in a bar, hovering another segment made
  that segment the Tab stop, so Tab moved to it instead of leaving the bar. And choosing another
  date, then the first one again, brought back the segment selected before.
  Date/Author: 2026-12-11, Claude.
- Decision: each segment's width is its value as `flex-grow`, on a `flex-basis` of 0, not its
  value as a percentage `flex-basis`.
  Rationale: the values don't always add up to exactly 100. Growing in proportion always fills
  the bar exactly.
  Date/Author: 2026-12-07, Claude.
- Decision: the selection goes back to the largest segment when the bar's names and values change,
  not whenever `data` is a new array.
  Rationale: `SummaryMetricContainer` builds a new array on every render, so comparing arrays
  would reset the selection, and move the Tab stop, on renders that change nothing.
  Date/Author: 2026-12-07, Claude.
- Decision: the old `.customizable-date` rules in `CustomizableDate.styl` (a centred, wrapping
  flex row, a 20px margin round the dropdown, and a `spaced` class) are deleted, and so is the
  code in `CustomizableDate.jsx` that added `spaced`. What is left is the Top Add-ons rules.
  Rationale: the summary was the last thing they styled, and it now has its own grid. Top Add-ons
  overrode every one of them. Its dropdown and table measure the same without them.
  Date/Author: 2026-12-07, Claude.
- Decision: `font-fallback.spec.js` waits for Hardware's summary, and for no summary placeholders
  to be left, before it lets the fonts load.
  Rationale: the bars arrive after `#dashboard-title`, and their titles and labels are what might
  move when the fonts load.
  Date/Author: 2026-12-07, Claude.
- Decision: in `font-fallback.spec.js`, Hardware gets a one-line description.
  Rationale: CI's Linux Chromium failed the 375px case. There, the description takes seven lines in
  the fallback font and six in Mozilla Text, which moves the summary 23px. The fallback is scaled to
  match the Mozilla font within a few percent, so a long paragraph can still wrap differently at
  some widths. User Activity's description is the check on paragraphs, and Hardware is there for
  its summary. Linux Chromium also reports the summary's pointers as moving from the window's
  corner, which raised the score from about 0.014 to 0.077. On macOS they move with the summary.
  The user chose this fix.
  Date/Author: 2026-12-11, requester and Claude.
- Decision: a summary bar's placeholder is the same size as the bar, with nothing drawn in it.
  Rationale: Figma has no loading state, and today's placeholder is empty too.
  Date/Author: 2026-12-07, Claude.

## Outcomes & Retrospective

Hardware now matches the Figma frames at 1440px and 393px. Its groups open with rounded purple
labels, its description takes the whole column, and its summary has the design's heading, a date
dropdown at the left, and four 24px bars in two columns, one on a phone. The bars are HTML, fill
their column at any width and follow the window, so the resize defect is gone. Each bar is a set of
tabs: one Tab stop, arrow keys between segments, and every segment's value read out. `d3-scale` and
`d3-selection` are no longer dependencies of the site, though Observable Plot still brings its own
copies. User Activity, Usage Behavior and Home didn't change.

Apart from the decisions above (no sidebar, the site's own text, the date dropdown where the design
has a paragraph, real charts, and four groups rather than two), the one difference is the one the
Usage Behavior plan found: Chromium on macOS draws the type heavier than Figma's renders, most of
all white on the labels' purple. The computed sizes and weights match.

What worked: measuring every gap against `get_metadata` and the `trim()` arithmetic, not by eye,
and keeping the label inside the bar with container query units instead of JavaScript. Two
planned details changed once they were drawn: the inset blue focus outline didn't show on purple,
and the bar's rounded ends broke when a segment was thinner than its corner. Both are in the
Decision Log.

Follow-ups:

- The sidebar of section links (`Side Bar`, `123822:167196`), deferred by the requester. Its names
  can come from the metrics' own files (see Surprises).
- A segment under about 1px wide, like Has Flash's 0.18% "True", can't be hovered or clicked. The
  keyboard still reaches it. A minimum width, or a bar that rounds small values up, would need a
  design decision.
- Home, Contact and Not Found still need their own designs and plans, as the Usage Behavior plan
  says.

## Context and Orientation

This plan follows `docs/execplans/2026-12-03-usage-behavior-redesign.md`, the "Usage Behavior
plan", which is committed on this branch and done. It relies on these parts of it:

- The colour tokens, type mixins and spacing helpers in
  `src/components/views/styl/includes/lib.styl`. The type mixins (`text-title-md()`,
  `text-title-sm()`, `text-body-sm()` and others) are named after Figma's type styles.
  `trim($font-size, $line-height)` is how far a line box reaches above the capitals, or below the
  baseline, of its text. `figma-gap($gap, $above, $below)` turns a Figma gap into a CSS margin by
  taking off the `trim()` of the text on either side. Figma measures every gap between text
  layers from the baseline of one to the capitals of the next, because it trims every text layer
  with `text-box-trim`. That includes the space between a padded box's edge and its text. The site
  doesn't use `text-box-trim`, because the fallback fonts' capitals differ in height from the
  Mozilla fonts' and the page would move when the fonts arrived. Pass `0` for a side that isn't
  text.
- The metric styling every dashboard shares (`MetricOverview.styl`, `StripedHeader.styl`,
  `Chart.styl`, `CustomizableDate.styl`, `DataTable.styl`): 32px headings with a 2px rule, the grey
  chart panel, and 59.04px (`figma-gap(64px, 0, trim(32px, 1))`) between metrics.
- The rule that the site's own text is the authority. Figma's text is placeholder ("Lorem ipsum",
  "Title (000.000%)") and nothing is reworded to match it.

**The page.** `/dashboard/hardware` is one entry in `src/config.json`'s `dashboards`, with
`source` `https://data.firefox.com/datasets/desktop/hardware`. `containers/DashboardContainer.jsx`
fetches `<source>/index.json`, which gives the title, description, `dates`, `summaryMetrics` (four
metric slugs: `gpuVendor`, `cpuVendor`, `osName`, `hasFlash`) and `sections`. Each section is a
`key`, a `title` and its metrics' slugs. The four sections are Graphics, Processor, Operating
System and Plugins. Each metric's own data, with its title, is at
`<source>/default/<slug>/index.json`. `src/lib/withFetch.jsx` fetches each URL once and shares it.
The recorded copy of all this, which most Playwright specs run on, is in
`tests/playwright/fixtures/hardware/`.

`src/components/views/Dashboard.jsx` renders the page as `article#dashboard`. It contains:

- `header.dashboard-header`, with `h2#dashboard-title`, `#dashboard-description` and, on
  dashboards with more than one region, `aside#region`. Hardware has one region, so no dropdown.
- `section#summary-metrics`, holding a `CustomizableDateContainer`. Its view,
  `views/CustomizableDate.jsx`, renders `div.customizable-date`. Inside are the title component it
  is given (a `StripedHeader`, the `h3.striped` "Summary"), the date dropdown
  (`div.labelled-selector` with `select#date-selector`), and its children, here four
  `SummaryMetricContainer`s, with the chosen date passed to each.
- A visually hidden `h3#metrics-heading`, "Metrics".
- `section#dashboard-sections`, holding one `views/DashboardSection.jsx` per section. Each is
  `section#<key>.dashboard-section`, with `header > h4.dashboard-section-title.contrasted`. Then a
  `MetricOverviewCollection` of `div.metric-overview`s, with ids `<key>-metric-overview-<n>`.
  `.contrasted` is a global rule in `Application.styl` (purple background, white 32px text), and
  Home uses it too.

**The summary bar.** `containers/SummaryMetricContainer.jsx` turns a metric's data for the chosen
date into a list of `{ id, name, value }`. `value` is a percentage. Populations under 5% are added
together as "Other". A metric with one population becomes "True" and "False". The list is sorted
largest first, with "Other" last. `views/SummaryMetric.jsx` draws it with D3 as an SVG at most
450px wide and 90px tall. Each segment is a `rect.bar` coloured from an 11-colour list, with a
`circle.bar-arrow` and a `text.bar-label` ("Intel (63.744%)"). Only the largest segment's label
shows until the mouse hovers or clicks another. While the data loads,
`views/SummaryMetricPlaceholder.jsx` renders an `aria-hidden` `div.summary-metric` with an empty
450×90 SVG.

**Styles.** Each view has a Stylus file in `src/components/views/styl/`. `npm run build:css`
compiles them into the gitignored `src/components/views/css/`, which the views import. This plan
touches `Dashboard.styl` (`.dashboard-header` is a grid at `$base-tablet` with a `minmax(0, 578px)`
text column and an `auto` dropdown column), `DashboardSection.styl`, `SummaryMetric.styl`,
`CustomizableDate.styl` and `includes/lib.styl`. `$base-tablet` is `min-width: 550px`. stylint
runs in strict mode, so `npm run lint` fails on its warnings.

**Tests that know the summary bar's markup.** These tests select `rect.bar`, `text.bar-label` or
`circle.bar-arrow`:

- `src/tests/jest/SummaryMetric.test.jsx`, which renders the real bar and stubs `offsetWidth`.
- `src/tests/jest/SummaryMetricContainer.test.jsx`.
- In `tests/playwright/specs/fixtures/`: `hardware.spec.js`, `summary-bars.spec.js`,
  `dates.spec.js`, `navigation.spec.js` (its loading selector) and `placeholders.spec.js` (the
  placeholder must take the bar's exact box, at 375px and 1280px).

**The design.** The Figma file key is `5ebjB97defiRGZ7C5N0Hoi`, in section "🚧 WIP | Coat of
Paint" (`123659:36900`). Every frame there is named "Home", so use the node IDs. Hardware is
`123822:166630` at 1440px and `123845:175626` at 393px. Inside the desktop frame:

- the intro is `Page Intro` `123845:171393`;
- the summary is `Section Master` `123845:173533`;
- the group labels are `Section Label` `123845:171357` and `123845:171358`;
- the metrics are `Section Master` instances such as `123845:173591`;
- the sidebar is `Side Bar` `123822:167196` (out of scope);
- the buttons are `Pagination` `123845:171337`.

In the phone frame, the summary is `123845:176083` and the first label is `123845:176293`. Figma's
MCP server returns a node's exact values with `get_design_context`. Its asset URLs expire after 7
days, so ask again if one has.

The values this plan uses:

- **The intro.** The title and description are as on Usage Behavior. The description's box is
  the full 934px.
- **The section label.** It is a box filled with Purple `#3a0f6e`, with 24px corners and 40px
  padding on every side. Its title is white condensed Mozilla Headline 600: 40px on a 0.95 line
  height with -0.2px tracking on desktop, and 32px on a 1 line height on a phone. The label is
  108px tall on desktop and 102px on a phone.
- **The vertical spacing.** The intro's description is 80px above the summary's heading. The
  summary's last line is 104px above the first label on desktop, and 80px on a phone. Each label
  is 64px above its first metric's heading, and metrics are 64px apart. The last chart of a group
  is 104px above the next label on desktop, and 80px on a phone.
- **The summary.** The heading is `text-title-sm` (32px), with the shared 2px rule. Then come the
  four items, 24px below the rule, in two columns 80px apart on desktop, with 24px between rows.
  On a phone they are in one column, 24px apart.
- **A summary item.** Its title is `text-title-xs`, condensed Mozilla Headline 600, 24px on a 1.1
  line height, in black `#000`. The bar is 24px below it: a row of segments 24px tall and the full
  width of the item, with 4px corners, clipped. The pointer hangs from the bar's bottom edge,
  centred on its segment. It is the SVG `Rectangle 1` in the summary's `get_design_context`
  response: 24px wide, 13.33px tall, pointing down, in a 16px-tall box. The label is
  `text-body-sm` in black, centred under the pointer, 16px below the pointer's box. An item is
  108px tall between its title's capitals and its label's baseline.

## Plan of Work

### Milestone 1: section labels, the full-width description and the spacing between groups

At the end of this milestone, each group on Hardware opens with the rounded purple label. Groups
are 104px apart on desktop and 80px on a phone. Hardware's description fills the column. Nothing
changes on User Activity or Usage Behavior, whose descriptions sit beside a region dropdown.

1. In `includes/lib.styl`, add `$purple = #3a0f6e` beside the other Figma colours.
2. In `views/DashboardSection.jsx`, drop `contrasted` from the title's classes.
3. Rewrite `DashboardSection.styl`.
   - `.dashboard-section-title` gets `$purple`, white text, 24px corners, margin 0 and
     `padding: figma-gap(40px, 0, trim(32px, 1)) 40px`. Its type is the condensed Headline at
     32px on a 1 line height. From `$base-tablet` it is 40px on a .95 line height with
     `letter-spacing: -.005em`, and the vertical padding is `figma-gap(40px, 0, trim(40px, .95))`.
     No mixin has these values, so set them here, with a comment that the design has no type
     style for the 40px title.
   - `.dashboard-section .metric-overview-collection` gets
     `margin-top: figma-gap(64px, 0, trim(32px, 1))`.
   - `.dashboard-section + .dashboard-section` gets `margin-top: 80px`, and `104px` from
     `$base-tablet`. Both edges are boxes, so the gap needs no `figma-gap`.
4. In `views/Dashboard.jsx`, add a `has-region` class to `header.dashboard-header` when there is a
   region dropdown. In `Dashboard.styl`, use the two-column grid with the 578px text column only
   for `.dashboard-header.has-region`. Without it, the header is one column at every width.
5. Check whether `AGENTS.md`, `CONTRIBUTING.md` or `docs/architecture/frontend.md` say that the
   dashboard section titles use `.contrasted`, and update what they say.

Proof: add a test to `tests/playwright/specs/fixtures/hardware.spec.js` at 1280px. It checks that
`#dashboard-description` is as wide as `#dashboard`, and that each `.dashboard-section-title`'s
computed background is `rgb(58, 15, 110)`. Both checks fail before this milestone and pass after
it. Run `npm run build:css`, `npm run lint`, `npm run test:jest` and
`npm run test:playwright:recorded`. At 1440px, compare a label with Figma's `123845:171357`.

### Milestone 2: the summary bar rebuilt as HTML, without D3

At the end of this milestone, each summary bar is the design's 24px bar. It is a row of segments,
with a pointer and a label, and it fills its column at any width. Each bar is one Tab stop, and
the arrow keys move between its segments. The layout around the bars doesn't change until
Milestone 3.

1. Save the pointer, unchanged, to `src/components/views/img/summary/pointer.svg`. It is the
   `Rectangle 1` asset from `get_design_context` on `123845:173533`. Download it into a new empty
   directory first, then copy it in. Its root has `width="24"` and `height="13.3333"`, and its path
   points up. The design turns it 180°, so turn it in CSS, not in the file.
2. In `includes/lib.styl`, add `$light-purple = #7543e3` and a `text-title-xs()` mixin, from the
   Figma style of that name: `$font-family-headline-condensed`, `font-stretch: 75%`, weight 600,
   24px on a 1.1 line height.
3. Rewrite `views/SummaryMetric.jsx` as a function component, to the markup in `Interfaces and
   Dependencies`, with the tabs pattern in the Decision Log.
   - It keeps the index of the selected segment in state. It starts at 0, the largest segment, and
     goes back to 0 when `data` changes, for example when another date is chosen.
   - A segment's `mouseenter` and `click` select it.
   - A `keydown` handler on the tablist handles ArrowRight and ArrowLeft (next and previous,
     wrapping at the ends), Home and End. It selects that segment and moves focus to it. It calls
     `preventDefault()` only for those four keys, and leaves every other key alone.
   - Only the selected segment has `tabIndex={0}`. The others have `-1`.
   - Build the ids that `aria-labelledby` and `aria-controls` need with React's `useId()`, so that
     no two bars on a page share one.
   - Each segment's width is its `value` as a percentage, through `flex-basis`, so nothing measures
     the column.
   - The colours are the six in the Decision Log, in a constant with their Figma names in a
     comment.
   - The pointer and label of the selected segment show, and the others' are `hidden`. A segment
     under 4% shows no pointer.
4. Keep each label inside the bar. In a layout effect, and again from a `ResizeObserver` on the
   bar, measure the selected label. Set its `left` to the segment's centre less half its width,
   held between 0 and the bar's width less the label's. Disconnect the observer on unmount.
5. Rewrite `views/SummaryMetricPlaceholder.jsx` to the same markup, with an empty bar, no
   segments, no roles and an empty label line of one line's height. Keep `aria-hidden="true"` on its
   `div.summary-metric`.
6. Rewrite `SummaryMetric.styl`. The title (`h4`) gets `text-title-xs()` in `#000`, with margin 0.
   - `.bar-segments` is 24px tall, `display: flex`, with 4px corners and `overflow: hidden`,
     `figma-gap(24px, trim(24px, 1.1))` below the title.
   - `.bar` resets the button's border, padding and background, keeps the colour it is given
     inline, and gets the 2px `$link-color-hover` focus outline the site uses elsewhere, inset by
     2px so the bar's clipping doesn't cut it off. The APG asks for selection and focus to look
     different. Here the pointer and label show the selected segment and the outline shows the
     focused one.
   - `.bar-arrow` is 24px wide and 13.33px tall. It is absolutely positioned at the bar's bottom
     edge, centred on its segment, with `mask: url('../img/summary/pointer.svg')`, `rotate: 180deg`,
     and its segment's colour as its background.
   - `.bar-label` is `text-body-sm()` in `#000`, absolutely positioned, with its top
     `figma-gap(32px, 0, trim(16px, 1.4))` below the bar.
   - Give `.summary-bar` enough height for the label's line, so that the item has its 108px of
     content.
   - Delete the old `.summary-metric-placeholder-bar` rule.
7. Remove the two D3 packages: `npm uninstall d3-scale d3-selection`. Check that nothing else
   imports them (`grep -rn "from 'd3" src`) and that `.github/dependabot.yml` doesn't name them.
8. Update the tests to the new markup, keeping what each one checks.
   - In `SummaryMetric.test.jsx`, drop the `offsetWidth` stub and read each `.bar`'s `flex-basis`
     instead of a pixel width: `['50%', '30%', '15%', '5%']` for the first case.
   - Change `rect.bar` to `.bar`, `text.bar-label` to `.bar-label`, and `circle.bar-arrow` to
     `.bar-arrow` in the specs listed in `Context and Orientation`. "Visible" now means not
     `hidden`.
   - Add to `SummaryMetric.test.jsx`, finding things by role as Testing Library does:
     - `getByRole('tablist', { name: 'GPU Vendor' })` finds the bar, and its tabs are named
       "Intel (50%)" and so on.
     - Only the selected tab has `aria-selected="true"` and `tabindex="0"`.
     - ArrowRight moves focus and selection to the next tab and shows its panel. ArrowLeft on the
       first tab wraps to the last. Home and End go to the ends. ArrowDown does nothing.
     - The shown label has the role `tabpanel` and is named by its tab.
   - Add to `summary-bars.spec.js`:
     - At 375px, after clicking the last segment, its label's box is inside the bar's box.
     - Pressing Tab from the date dropdown focuses the first bar's selected segment, with an
       outline. Pressing it again focuses the second bar's selected segment, not the first bar's
       next segment. ArrowRight then shows the next segment's label.
9. Update the docs that describe the old bar:
   - `AGENTS.md`'s class list (`SummaryMetric.jsx` is no longer a class) and its two testing notes
     that describe D3 and the `offsetWidth` stub;
   - the same three places in `CONTRIBUTING.md`;
   - the "confirmed code defect" section of `docs/architecture/frontend.md`, which this fixes.
     Delete that section. Its other two defects were already fixed, and the docs describe code as
     it is.

Proof: the new tests fail against the old bar and pass against the new one. Run `npm run lint`,
`npm run test:jest`, `npm run test:playwright:recorded` and `npm run build`. Drag the window from
1440px down to 375px and watch the bars follow it. Then Tab into a bar and arrow along it.

### Milestone 3: the summary section's layout

At the end of this milestone, the summary matches `123845:173533` on desktop and `123845:176083`
on a phone. The heading and its rule come first, then the date dropdown at the left, then the bars
in two columns, or one on a phone. The first group's label sits 104px below, or 80px on a phone.

1. In `Dashboard.styl`, lay out `#summary-metrics .customizable-date` as a grid. The heading and
   the `.labelled-selector` span every column. There is one column, and two equal ones with an
   80px gap from `$base-tablet`.
   - The dropdown's pill is 24px below the heading's rule.
   - The first row of titles is `figma-gap(24px, 0, trim(24px, 1.1))` below the pill.
   - Each later row is `figma-gap(24px, trim(16px, 1.4), trim(24px, 1.1))` below the row above.
   - The `.customizable-date` rules in `CustomizableDate.styl` that centre the dropdown and wrap
     its children (`justify-content: space-around` and the 20px margin) must not apply here.
     Override them in this rule, or limit them to the pages that still use them. Usage Behavior's
     Top Add-ons uses `.customizable-date.metric` and must not change.
2. Give `#dashboard-sections` a top margin of `figma-gap(80px, trim(16px, 1.4))`, and
   `figma-gap(104px, trim(16px, 1.4))` from `$base-tablet`. That is measured from the last row's
   label.
3. Add `/dashboard/hardware` to the pages in
   `tests/playwright/specs/fixtures/font-fallback.spec.js`, ready when
   `#summary-metrics .summary-metric:not([aria-hidden])` is attached. The new 24px and 40px
   condensed titles then get the same check for moving when the fonts arrive. If it fails for a
   reason that isn't the fonts, record why in `Surprises` and leave the page out.

Proof: `placeholders.spec.js`'s summary test passes at 375px and 1280px. Measure the heading's,
the dropdown's and the first title's boxes at 1440px and 393px. Each should be within 1px of the
Figma frame's positions, less the `trim()` of the text. Run `npm run lint` and
`npm run test:playwright:recorded`.

### Milestone 4: check against Figma, full validation, and the retrospective

1. Take full-page screenshots of <http://localhost:3000/dashboard/hardware> at 1440×900 and
   393×852. Compare them with `get_screenshot` of `123822:166630` and `123845:175626`, apart from
   the decided differences: the sidebar, the site's own text, the date dropdown, chart heights and
   the number of groups. Check where the boxes are against `get_metadata`, not by eye. Look at
   768px and 1024px too. Chromium's full-page capture repeats the top of a page this tall (about
   9,500px), so check it a window at a time.
2. Look over User Activity and Usage Behavior at 1440px and 393px, to check that Milestones 1 and
   3 didn't move them.
3. Run the full validation below and record the results in `Progress`.
4. Write `Outcomes & Retrospective`, listing the sidebar as the first follow-up.

## Concrete Steps

Work in the repository root, `/Users/shobson/Sites/ensemble` on the author's machine. After
editing Stylus, run:

    npm run build:css

To look at the page, start the dev server:

    npx vite --port 3000 --strictPort

If port 3000 is taken by a server you didn't start, use another port. Stop only a server you
started.

To check one spec while working:

    npx playwright test --project=chromium fixtures/summary-bars.spec.js

Expected result: every test passes, ending with a line like

    5 passed (3.0s)

The Plausible spec, `fixtures/measure.spec.js`, fails on a dev server that wasn't started with
`VITE_PLAUSIBLE_SCRIPT_URL`. Playwright's own server is. A server that was already running on
port 3000 may not be.

## Validation and Acceptance

The work is done when all of these hold:

1. `npm run lint` reports no errors and no stylint warnings.
2. `npm run test:jest` passes every file, including the new summary bar tests.
3. `npm run test:playwright:recorded` passes every spec, apart from `measure.spec.js` on a reused
   server (see `Concrete Steps`). If that is the only failure, run it against a server started
   with `VITE_PLAUSIBLE_SCRIPT_URL`.
4. `npm run test:playwright:live` passes, or fails only because the weekly data changed. Say which.
5. `npm run build` succeeds. `package.json` doesn't list `d3-scale` or `d3-selection`. `npm ls`
   shows them only under `@observablehq/plot`.
6. At 1440px, <http://localhost:3000/dashboard/hardware> matches Figma frame `123822:166630` in
   colours, type, spacing and layout, apart from the decisions above. At 393px it matches
   `123845:175626` in the same way.
7. Between 375px and 2560px, every summary bar fills its column. It follows the window as it is
   dragged narrower and wider, with no reload. No label crosses either end of its bar, and the
   page never scrolls sideways.
8. Each summary bar is one stop in the Tab order, which lands on its selected segment with a
   visible outline. Left and Right move between its segments, wrapping at the ends, and Home and
   End go to the first and last. Each move shows that segment's label. A screen reader announces
   the bar as a tab list named after its metric, and each segment as a tab named with its value,
   such as "Intel (63.744%)".
9. Choosing an older date in the summary's dropdown redraws the bars with that week's values.
   `dates.spec.js` checks this.
10. User Activity and Usage Behavior look as they did before this work, at 1440px and 393px.

## Idempotence and Recovery

Every step edits source files or reruns commands, and can be repeated. `npm run build:css`
rewrites the gitignored compiled CSS. `npm uninstall` changes `package.json` and
`package-lock.json`. To undo it, restore both from git and run `npm ci`. Download Figma assets into
a fresh `mktemp -d` directory, then copy them into the project. Never run a tool from inside the
download directory.

## Artifacts and Notes

The pointer as Figma exports it, for checking the saved file:

    <svg ... width="24" height="13.3333" viewBox="0 0 24 13.3333" fill="none" ...>
    <path id="Rectangle 1" d="M0 13.3333H24L15.2 1.6C13.6 -0.533333 10.4 -0.533333 8.8 1.6L0 13.3333Z" fill="#7543E3"/>
    </svg>

The spacing values above, worked out by `figma-gap()` with the `trim()` of each style.
`trim(16px, 1.4)` is 5.68, `trim(24px, 1.1)` is 4.92, `trim(32px, 1)` is 4.96 and `trim(40px, .95)`
is 5.2.

    label padding, phone               figma-gap(40px, 0, trim(32px, 1))                   35.04px
    label padding, tablet and up       figma-gap(40px, 0, trim(40px, .95))                 34.8px
    label to first metric heading      figma-gap(64px, 0, trim(32px, 1))                   59.04px
    summary title to bar               figma-gap(24px, trim(24px, 1.1))                    19.08px
    bar to label                       figma-gap(32px, 0, trim(16px, 1.4))                 26.32px
    dropdown to first summary title    figma-gap(24px, 0, trim(24px, 1.1))                 19.08px
    summary row to summary row         figma-gap(24px, trim(16px, 1.4), trim(24px, 1.1))   13.4px
    last summary label to first label  figma-gap(80px | 104px, trim(16px, 1.4))            74.32px | 98.32px

## Interfaces and Dependencies

`src/components/views/SummaryMetric.jsx` keeps its props. `title` is a string. `data` is the
array `SummaryMetricContainer` builds: `{ id, name, value }`, largest first and "Other" last, where
`value` is a percentage. It renders:

    div.summary-metric
      h4                                  the title, with an id from useId()
      div.summary-bar                     a size container, for the label's clamp
        div.bar-segments                  role="tablist", aria-labelledby the h4
          button.bar  (one per segment)   type="button", role="tab", id, aria-selected,
                                          aria-controls its label, tabIndex 0 if selected else -1,
                                          aria-label "<name> (<value>%)", onKeyDown,
                                          style { flexGrow: value, backgroundColor }
        span.bar-arrow  (one)             aria-hidden, the selected segment's, left out when
                                          its value is under 4; style { --centre, backgroundColor }
        div.bar-label   (one per segment) role="tabpanel", id, aria-labelledby its segment,
                                          hidden unless its segment is selected, "<name> (<value>%)",
                                          style { --centre }

The value is formatted by `prettifyNumber` from `src/lib/utils.js`, as now. `SummaryMetricPlaceholder.jsx`
renders `div.summary-metric[aria-hidden="true"]` with the same `h4`, `div.summary-bar` and
`div.bar-segments`, and a `div.bar-label` holding a non-breaking space, so that it has a line's
height. It has no segments, no pointer and no roles.

Remove from `package.json`'s dependencies: `d3-scale` and `d3-selection`. Add no new dependency.
`ResizeObserver` and CSS `mask` are Baseline Widely available.

## Revisions

2026-12-07: the requester asked for each summary bar to be one Tab stop, with arrow keys between
its segments as in tabs, and for fitting ARIA roles. The segments had been planned as separate
buttons, each its own Tab stop. They now follow the APG tabs pattern (see Decision Log). This
changes Milestone 2's steps 3, 5, 6 and 8, Validation item 8 and `Interfaces and Dependencies`.

2026-12-07: Milestone 2 changed four things from the plan, each recorded in the Decision Log. The
label is clamped in CSS instead of by a layout effect, the focus ring is inside the segment in two
colours, segments grow by their value instead of taking it as a basis, and the selection resets
when the values change. The keyboard handler is on each tab rather than on the tab list, because
`jsx-a11y` requires an element with a key handler and the `tablist` role to be focusable, and the
APG's tab list isn't. There is one pointer rather than one per segment, since only one shows.
Validation item 5 now allows for Observable Plot's own copy of the two D3 packages.

2026-12-11: a Codex review found that the summary bars' focus ring disappeared in forced colours.
They now have an outline there. A Copilot review then found that the segments and pointer
disappeared in forced colours too, that hovering moved the bar's Tab stop, and that a stale
selection came back with earlier values. All are fixed (see Decision Log).
