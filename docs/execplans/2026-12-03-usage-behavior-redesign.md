# Restyle the Usage Behavior page, and the frame every page shares, to the new Firefox design

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`,
`Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds. It is
maintained in accordance with `.claude/skills/execplans/references/PLANS.md`, including its
"Ensemble addendum", which overrides the upstream text where the two disagree.

## Purpose / Big Picture

The Firefox Public Data Report still looks like it did in 2018: a narrow page with a purple title
box, small bold section headings, unstyled browser dropdowns and a separate footer.
Mozilla's designers have redrawn every page in the current Firefox design system, in a Figma
section called "🚧 WIP | Coat of Paint". This is Jira ticket WT-2003. The ticket is on Mozilla's
Jira, not GitHub, so there is no GitHub issue to link.

This plan does the first page, Usage Behavior (`/dashboard/usage-behavior`). Most of what that page
needs is shared with every other page: the colours and type, the white page card, the header, the
footer and the "Proceed to …" buttons. So after this work every page has the new frame, and the
three dashboards share the new metric styling. Only Usage Behavior is checked against its own
Figma frame. The other pages' own layouts (Home's cards, Hardware's sidebar and summary bars,
Contact's buttons) are later work.

After this work, on <http://localhost:3000/dashboard/usage-behavior>:

- The header runs the full width of the window, with the Firefox logo, a condensed title and the
  current page's link in semibold. On a phone the links sit behind a menu button.
- The page sits on a white card with large rounded bottom corners, over the dark purple footer.
- The page title is large and black, with no purple box. The region dropdown is a grey rounded
  pill.
- Each metric has a large condensed heading over a light grey rule. Each chart sits on a light grey
  rounded panel, which also holds the chart's place while it loads.
- The Top Add-ons table has the new header, rule and stripes, and its date dropdown is a pill too.
- Below the metrics, "Return to User Activity" sits at the left and "Proceed to Hardware" at the
  right, as grey pills. On a phone they show only their arrows.

To see it working, run `npm start`, open that URL at 1440 px and at 393 px wide, and compare it
with the Figma frames named in `Context and Orientation`.

All text on the site stays as it is. The Figma frames use placeholder text, and the site's own
text is the authority. The only new text is what this plan says it adds (the "Return to …" links
and the menu button's name), and its wording comes from the requester.

## Progress

- [x] (2026-12-03) Compared the Figma frames with the live page and the Stylus, recorded the
      requester's decisions, created branch `WT-2003--usage-behavior-redesign` and drafted this
      plan.
- [x] (2026-12-03) Settled the open wording (back link to `/`, the menu button's name) and the
      footer order. Added the open phone menu and the footer from Figma's "System | Nav & Footer"
      section.
- [x] (2026-12-03) Milestone 1: tokens, type, and the white page card. The colour tokens, type
      mixins, `trim()` and `figma-gap()` are in `includes/lib.styl`, with a condensed Headline
      fallback face. Charts and Hardware's summary bars size from `mainContentWidth()`.
- [x] (2026-12-03) Milestone 2: the header, at desktop widths. `jsDisabled.spec.js`'s logo test
      passes against the production build as well as the dev server.
- [x] (2026-12-03) Milestone 3: the footer, with Firefox first. The new footer is 436px tall at
      1280px, so `footer.spec.js` is back to its 1280×900 window.
- [x] (2026-12-04) Milestone 4: the dashboard intro, metrics, chart panel, dropdowns and table.
      Milestone 1's paragraph margin was wrong and is fixed here (see Surprises).
- [x] (2026-12-04) Milestone 5: the "Return to …" and "Proceed to …" buttons. The new Vitest and
      Playwright walks both fail with `previousButtons` emptied. `forward-16.svg` is deleted, and
      `links.spec.js` now checks the grey pill's colours instead of the old purple button's.
- [x] (2026-12-04) Milestone 6: the phone menu, with the fallback in step 8, because the Popover
      API is not Widely available (see Decision Log). The no-JavaScript specs and `menu.spec.js`,
      whose icon test covers the open menu, pass against the production build. The new
      `shell.spec.js` test fails with the `index.jsx` change reverted.
- [x] (2026-12-04) Milestone 7: compared Usage Behavior with both Figma frames, and looked over the
      other pages at 1440px and 393px, then at 768px and 1024px. Fixed three things this found:
      the dashboard title sat 6.24px low (4.96px on a phone), superscripts made their lines
      taller, and the narrower charts' year labels touched on a phone (see Surprises). Validation,
      by item: (1) lint clean. (2) Vitest 163 passed. (3) recorded Playwright 150 passed, 1
      failed: `measure.spec.js`, because the dev server it reused on :3000 wasn't started with
      `VITE_PLAUSIBLE_SCRIPT_URL`. All 4 of its tests pass against a server that was. (4) live
      data 68 passed. (5) build succeeds. (6) matches apart from the decisions. (7) and (8)
      `menu.spec.js`, `jsDisabled.spec.js` and `font-fallback.spec.js` pass on the dev server and
      on the production build. (9) all four summary bars at 375px sit in the 16–359px column, and
      `placeholders.spec.js` passes. (10) at 2560px the header and footer content runs from 576px
      to 1984px. (11) Tab reaches the logo, the four links (the menu button on a phone), the
      region dropdown, the six legend entries, the date dropdown and both page buttons, each
      with an outline.

## Surprises & Discoveries

- Observation: `ChartContainer` sizes every chart from the width of `#application > main`, found
  by selector, not from the chart's own wrapper.
  Evidence: `src/components/containers/ChartContainer.jsx`, `componentDidMount` sets
  `this.parentNode = document.querySelector('#application > main')`, and `getChartSize()` reads
  its `offsetWidth`. Once `main` spans the window (Milestone 1) that measures the wrong thing.
- Observation: Hardware's summary bars have the same coupling. `views/SummaryMetric.jsx` draws its
  bar as wide as `#application > main`, up to 450px, and `.summary-metric-placeholder-bar` in
  `SummaryMetric.styl` copies that with `width: 450px; max-width: 95vw`, which assumes `main` is
  95vw wide. Once `main` spans the window with side padding, a 375px window would get a 375px bar
  in a 343px column, and the placeholder would no longer match the bar.
  Evidence: `SummaryMetric.jsx` sets `this.parentNode = document.querySelector('#application > main')`
  and compares its `offsetWidth` with `maxWidth: 450`.
- Observation: no image path written into the shell survives a production build.
  `indexHtmlPlugin` adds the shell in a `transformIndexHtml` hook with `order: 'post'`, after Vite
  has found and rewritten the asset URLs in `index.html`. So an `<img src="/src/…">` in
  `shellHtml()` works on the dev server, which serves `src/` as it is, and points at a missing file
  on the deployed site. Only visitors without JavaScript would see it, for as long as they stay,
  and neither the dev-server tests nor a successful build would catch it.
- Observation: `src/index.jsx` hands focus from the shell's header to React's by finding the
  focused link's `href` again after the first render. It only looks for links, and the first render
  replaces the whole shell. A phone menu opened before the scripts finish would close, and focus on
  a link inside it, or on the menu button, would be lost.
- Observation: the Figma spacing is measured between trimmed text boxes. Every text layer has
  `text-box-trim: trim-both` with `text-box-edge: cap alphabetic`, so a "24px gap" runs from the
  baseline of one line to the cap height of the next. Without trimming, CSS line boxes add half
  the leading above and below each line, and the same margins look larger.
- Observation: trimming text to its capitals would move the page when the Mozilla fonts arrive.
  The fallback faces match the Mozilla fonts' widths, not their capitals: measured in Chromium,
  Mozilla Text's and Headline's capitals are .69em tall, the Text fallback's .78em and the condensed
  fallback's .51em. With `text-box` trimming every line to its capitals, the dashboard's lines move
  by up to about 20px in total at the swap, far past `font-fallback.spec.js`'s 0.01 limit.
  Evidence: a throwaway script that measured, in each face, the height of a span trimmed with
  `text-box: trim-both cap alphabetic`.
- Observation: Figma's gap between paragraphs is not measured like its other gaps. A metric's
  description is one trimmed text layer holding several paragraphs with a 16px bottom margin
  each, and trimming only cuts the first line's top and the last line's bottom. So paragraphs are
  16px apart box to box, and Milestone 1's `figma-gap(16px, …)` (4.64px) was wrong.
  Evidence: the Section Master layers in `get_design_context`, and the design's render, where the
  first lines of two paragraphs are 38px apart: a 22.4px line plus 16px.
- Observation: with the new type, User Activity's description shifted the page by 0.0143 at 412px
  when the fonts arrived, over `font-fallback.spec.js`'s 0.01. In the Arial fallback its second line
  filled 378 of 380px, and in Mozilla Text "web." wrapped onto a third line. Measured on the
  dashboards' descriptions, Mozilla Text is 109.4% of Arial's width overall, as the existing
  fallback assumed, but from 107.2% to 110.9% a paragraph.
  Evidence: `getClientRects()` on the description in each font, and DOM widths of each fixture
  description at 100px.
- Observation: a header whose height is a fraction of a pixel shows a grey line under it. The
  header and `main` are both white over `#application`'s dark purple, and the pixel row they share
  is drawn half from each, so some purple shows through. The logo is 41.71px tall, which made the
  header 65.7px.
  Evidence: a screenshot at 1440px, and `elementFromPoint` either side of the line finding only
  the header and `main`, neither with a border or shadow.
- Observation: condensed Mozilla Headline needs Arial Bold at `size-adjust: 70.55%` to match its
  width. Measured as the first-load plan describes, with the dashboard's metric headings at 32px.
- Observation: the design's chart stand-in is `#efeff1` at 40% opacity. Over white that is
  `#f9f9f9`, within one step of the `grey-1` token `#f9f9fb`.
- Observation: the heading rule and the table rule come as SVGs in Figma. The heading rule is a
  2px `#e8e8e8` line. The rule under the table header is a 1px black line.
- Observation: the body text is weight 200 today (`body` in `Application.styl`), not 400.
- Observation: stylint runs with `valid: true`, so it rejects any property it doesn't know unless
  it is listed in `customProperties` in `.stylintrc`.
- Observation: the deploy copies one `index.html` to every route path, so the header copy in it
  (the "shell", see `Context and Orientation`) can't know which page it is on. It can't mark the
  current link.
- Observation: `main`'s 80px top padding in Figma runs to the capitals of the dashboard title, so
  the title, with no gap to convert, still needed its trim taken off. It sat 6.24px lower than
  the design at 1440px, and 4.96px lower on a phone, and everything below it moved down with it.
  Evidence: `#dashboard-title` started at 146px, which is where the design puts its capitals. The
  fix is `figma-gap(0, 0, trim(…))` as its top margin. It is in `AGENTS.md` and
  `CONTRIBUTING.md` now.
- Observation: the metric descriptions' superscripts ("2<sup>nd</sup>", from `markdown-it-sup`)
  made their lines 2–3px taller than 22.4px. Top Languages' second paragraph was 72px tall instead
  of 67.2px. `sup { line-height: 0 }` fixes it.
- Observation: the chart panel's padding left phone charts 32px narrower, and with a y-axis label
  User Activity's chart has about 210px to draw in. Its six requested x ticks became yearly
  labels about 36px apart, each about 37px wide, so they touched.
- Observation: `shell.spec.js`'s two focus tests hold back `/src/index.jsx`, which only the dev
  server serves. Against `vite preview` nothing is held, so React renders first and they fail.
  A temporary copy that held `/assets/index-*.js` passed against the build, so the handover works
  there too.
- Observation: once the header stuck on phones, `region-data.spec.js`'s 375px chart test failed
  about one run in ten. It measured the chart while the header was still catching up with the
  scroll or shrinking, when what follows the header can be 1/64px out.
  Evidence: it failed 4 of 40 runs, each time by 0.015625px. Waiting for the header's class to
  match its position and for its transitions to end, it passed 120 of 120 in Chromium and Firefox.
- Observation: Stylus drops `&` in a media query nested inside a selector that is itself inside a
  `@media` block. The menu button's forced-colours rules first compiled to bare
  `[aria-expanded='true']` and `::before` rules, which matched every element. It is in `AGENTS.md`
  and `CONTRIBUTING.md` now.
- Observation: Firefox ignores `border-image` in forced colours, as well as gradient backgrounds,
  but keeps `background-color` (as `Canvas`) and `url()` background images.
  Evidence: in forced colours, the stuck header's computed `border-image-source` is `none` in
  Firefox, and its text overlapped the description scrolling under it.

## Decision Log

- Decision: the site's own text is the authority. Nothing is reworded to match Figma's placeholder
  text. This keeps, among others, the "Usage Behavior" title (Figma says "User Behavior"), the
  "Add-on" column (Figma "Add-On"), the date format "November 23, 2026" (Figma "November 16
  2026"), the footer's links, and the footer's Firefox logo link (Figma shows a "Firefox Public
  Data Report" wordmark).
  Rationale: the requester said the designs use placeholder text.
  Date/Author: 2026-12-03, requester.
- Decision: add a back link on every page that has a previous page, worded "Return to <page>".
  Rationale: the design has back and forward buttons. The requester supplied the wording.
  Date/Author: 2026-12-03, requester.
- Decision: User Activity's back link, whose target is `/`, says "Return to Home".
  Rationale: the site has no other name for that page. The requester chose the wording.
  Date/Author: 2026-12-03, requester.
- Decision: no back link on Home, the first page. The Home frame shows a faded one. A disabled link
  can't be focused or followed, so it tells nobody anything.
  Date/Author: 2026-12-03, Claude.
- Decision: the light grey panel is the chart's placeholder while it loads, and it stays behind
  the chart once the chart has drawn. It applies to line charts only, because the design shows
  the table with no panel.
  Rationale: the requester's choice.
  Date/Author: 2026-12-03, requester.
- Decision: the panel's colour is `grey-1` (`#f9f9fb`), not `#efeff1` with `opacity: .4`.
  Rationale: opacity would fade the chart drawn on top. The two colours look the same over white
  (see Surprises).
  Date/Author: 2026-12-03, Claude.
- Decision: keep the chart's size as it is: as wide as its column, and square up to 400px tall.
  The Figma stand-ins are 400px tall on desktop and 240px tall on a phone.
  Rationale: the stand-ins are empty boxes, and desktop already matches. Changing the phone height
  would change `ChartContainer`'s sizing and what `placeholders.spec.js` checks, for a box nobody
  has designed real content for. Ask the designer if the shorter phone chart matters.
  Date/Author: 2026-12-03, Claude.
- Decision: every image in the header (the logo, the menu button's two icons and the menu links'
  icons) is a CSS background or mask in `Header.styl`, not an `<img>` in the markup. React's header
  and the shell share the same classes and so the same images.
  Rationale: Vite rewrites and fingerprints `url()`s in the stylesheets, which the shell already
  uses in production, but it never sees paths written into the shell (see Surprises). This keeps
  one copy of each image with a fingerprinted name, rather than a second, unfingerprinted copy in
  `public/`. All of them are decorative: the logo sits inside a link that already has the site's
  name as its text, and each menu icon sits beside its link's text.
  Date/Author: 2026-12-03, Claude.
- Decision: `ChartContainer` and `SummaryMetric` both get their width from one new helper,
  `mainContentWidth()` in `src/lib/utils.js`: the width of `#application > main` without its side
  padding.
  Rationale: both measured `main` by the same selector, and both break the same way when `main`
  gains padding. One function keeps them in step with each other and with the placeholders.
  Date/Author: 2026-12-03, Claude.
- Decision: restyle the browser's own `<select>` with `appearance: none` and a chevron background
  image, rather than build a custom dropdown.
  Rationale: keeps the keyboard, screen reader and phone behaviour the browser provides. The
  requester agreed.
  Date/Author: 2026-12-03, requester.
- Decision: no `text-box` trimming. Turn each Figma gap between lines of text into a CSS margin
  with `figma-gap()` in `includes/lib.styl`, which subtracts the part of each line's box that Figma
  doesn't count, worked out by `trim()` from the Mozilla fonts' metrics.
  Rationale: this replaces the earlier decision to use `text-box: trim-both cap alphabetic` as
  progressive enhancement. Trimming moves the text when the fonts swap (see Surprises), which
  `font-fallback.spec.js` fails. With margins the gaps are exact in the Mozilla fonts, and the
  fallback fonts only differ in where the capitals sit inside an unchanged line box. The requester
  chose it.
  Date/Author: 2026-12-03, requester.
- Decision: Milestone 1 ran `footer.spec.js`'s footer-at-the-bottom check in a 1280×1000 window,
  and Milestone 3 put it back to 1280×900.
  Rationale: the check needs a page shorter than the window. The card's 80px top and bottom
  padding made Contact 933px tall at 1280px with the old 584px footer. With the new 436px footer it
  is 763px.
  Date/Author: 2026-12-03, Claude.
- Decision: between the phone and desktop designs, the footer keeps the desktop rows and lets them
  shrink and wrap: the two link columns narrow from 339px and 221px, and the legal links wrap below
  the licence once they no longer fit beside it.
  Rationale: Figma has no tablet footer. This keeps the desktop order and spacing at every width
  from 550px.
  Date/Author: 2026-12-03, Claude.
- Decision: rename `src/components/decorators/withNextButton.jsx` to `withPageButtons.jsx`, and
  `src/components/views/NextButton.jsx` to `PageButtons.jsx`. The forward link keeps its
  `.next-button` class.
  Rationale: they now render a back link too, and a name that describes half of what the code does
  misleads the next reader. The class stays because the Playwright specs select it, and it still
  names the forward link accurately.
  Date/Author: 2026-12-03, Claude.
- Decision: add the back links as a `previousButtons` array in `src/config.json`, shaped like
  `nextButtons` (`from`, `to`, `text`).
  Rationale: the text lives beside the forward links' text, and the existing tests already iterate
  `nextButtons` the same way.
  Date/Author: 2026-12-03, Claude.
- Decision: the footer puts the Firefox section before the Mozilla section, in the markup, at every
  width. The phone frame puts Firefox first and the desktop frame puts Mozilla first.
  Rationale: reordering with CSS at one width would make the visual order differ from the reading
  and tab order, so the order is the same everywhere. The requester chose Firefox first.
  Date/Author: 2026-12-03, requester.
- Decision: the phone design applies below `$base-tablet` (550px). The desktop design applies from
  550px up, with a fluid column of at most 934px. The page card's bottom corners are 48px below
  `$base-desktop` (1200px) and 148px from it. The header switches to the menu button below the
  width where its title and four links fit on one line, measured in Milestone 2 and recorded here.
  Rationale: Figma has only a 1440px and a 393px frame. These are the existing breakpoints in
  `includes/lib.styl`.
  Date/Author: 2026-12-03, Claude.
- Decision: the header's and footer's backgrounds run the full width of the window, but their
  content stays inside a centred box at most 1440px wide, with the design's 16px side padding
  inside it. So on a window wider than 1440px the logo and links stop following the window's
  edges.
  Rationale: the requester's choice, so the header and footer don't stretch across a very wide
  monitor. 1440px is the design's desktop frame.
  Date/Author: 2026-12-03, requester.
- Decision: the header marks the current link with `Link` and `useLocation()`, not `NavLink`.
  Rationale: `NavLink` always renders a `class` attribute (empty, or `active`), which the shell's
  copy of the header would have to match for `shell.spec.js`'s markup comparison. A comparison of
  the path with each link's target does the same job, because the routes are exact.
  Date/Author: 2026-12-03, Claude.
- Decision: the header's title and four links fit on one line from 860px wide, measured in the
  Mozilla fonts. Milestone 6 shows the menu button below 880px, which leaves room for fonts that
  render slightly wider.
  Date/Author: 2026-12-03, Claude.
- Decision: the logo sits at its own size, 40.37 by 41.71px, centred in a 42px-tall box, so the
  header is a whole 66px tall (see Surprises).
  Date/Author: 2026-12-03, Claude.
- Decision: the Mozilla Text fallback's regular face is scaled to 110.2%, not 109.43%.
  Rationale: at 110.2% all six of `font-fallback.spec.js`'s checks pass, and User Activity's
  description stops shifting at 412px. The fallback is now 0.7% wider than Mozilla Text on
  average, which is inside the range that single paragraphs vary by, so some untested paragraph
  could wrap differently instead. The requester chose it.
  Date/Author: 2026-12-04, requester.
- Decision: the dashboard intro is no longer `position: sticky`.
  Rationale: the design doesn't show it, and with the 48px title and its description the intro
  would cover 100px or more of the window all the way down the page. No test or issue records why
  it was sticky; it came in with the 2018 Stylus conversion.
  Date/Author: 2026-12-04, Claude.
- Decision: this reverses the decision above. From 720px wide, the title and the region dropdown
  share a row, and that row sticks to the top of the window. Once it sticks, the title shrinks
  from 48px to 24px. The description now follows the header at full width and scrolls away.
  Below 720px the dropdown sits under the title, and nothing sticks.
  Rationale: the requester wanted the region dropdown in reach all the way down the page, as
  before the redesign, without the description that made the old intro too tall. Putting the
  dropdown on the title's row also fixes the squeeze between 550px and about 950px: beside the
  description, it left the text a 176px column at 600px. Usage Behavior's title and dropdown
  need 680px, and the extra 40px is room for fonts that render wider.
  Date/Author: 2026-12-08, requester.
- Decision: this changes the decision above. Below 720px wide, the header sticks too if the
  window is at least 700px tall, with the 24px title above the dropdown, 103px tall on a phone.
  The one-row header sticks only if the window is at least 500px tall. In shorter windows, such as
  a phone on its side, the header scrolls away.
  Rationale: the designer asked for the sticky header on phones when there is enough space. The
  requester chose window height as the measure, since on a phone the title and dropdown can't
  share a row: the dropdown alone is up to 294px wide.
  Date/Author: 2026-12-09, requester and designer.
- Decision: the page buttons turn `$black-1` (#42414d) with white text and arrows on hover, not
  `$grey-2`.
  Rationale: the designer's feedback.
  Date/Author: 2026-12-09, designer.
- Decision: this extends the decision that the menu closes when the location changes. The menu
  forgets the location `key` it was opened at once the location moves on, and it closes when
  focus leaves the header for an element outside it, but not when focus goes nowhere.
  Rationale: a Codex review found two faults. React Router gives an entry its old `key` back on
  Back, so going Back to the page the menu was opened on opened it again. And Tab from the menu's
  last link moved focus to the region dropdown under it. Closing the menu shows the control that
  has focus. Focus goes nowhere when a tap on the menu's blank space takes it from a link, or when
  the window loses focus, and neither should close the menu.
  Date/Author: 2026-12-11, Claude.
- Decision: `Main` moves focus to the page's heading after every navigation, by the location `key`,
  not only when the path or the kind of navigation changes.
  Rationale: a Copilot review found that following the menu's link to the page already open a
  second time left focus on the link, which the closing menu hides. React Router makes such a link
  a replace, so the second time neither the path nor the kind of navigation changes.
  Date/Author: 2026-12-11, Claude.
- Decision: a chart is never wider than its panel. Narrower than `minChartWidth` (264px), it takes
  the panel's width, and is square.
  Rationale: a Copilot review found that in a 320px window the panel leaves 256px. The chart stayed
  264px wide and 400px tall, so it overflowed the panel, and the page below moved down 144px when
  it loaded. 320px is the width WCAG's reflow criterion uses.
  Date/Author: 2026-12-11, Claude.
- Decision: in forced colours the page buttons' arrows are `LinkText`, the colour forced colours
  give the links' text.
  Rationale: a Copilot review found that forced colours painted the masked arrows in the buttons'
  background colour, so on a phone the buttons showed nothing. Opting the arrows out of forced
  colours isn't enough on its own: Chromium then paints them in the link's unforced `$black-1`.
  Date/Author: 2026-12-11, Claude.
- Decision: `Dashboard` always renders `#dashboard-description`, empty when a dashboard has no
  description, and the stuck header's lost height goes into the description's top padding rather
  than its top margin. An empty description has no top margin.
  Rationale: a second Copilot review found that without a description nothing took up that
  height, so everything below moved up 17.6px when the header stuck (11.03px on a phone). A
  margin would collapse with the header's, and an empty description's top margin with its bottom
  one; padding stops both. But that padding also stops the empty description's margins collapsing
  through it, so its top margin would count only once the header stuck.
  Date/Author: 2026-12-11, Claude.
- Decision: in forced colours the phone menu button's icon is a mask on its `::before`, in
  `ButtonText`, and the dropdowns, the region and date `<select>`s, go back to `appearance: auto`
  for the browser's own arrow.
  Rationale: the same review found that forced colours keep the icons' and chevrons' dark fills,
  which a dark theme hides. A mask on the button itself would hide its focus ring too. The
  browser's arrow follows the forced colours.
  Date/Author: 2026-12-11, Claude.
- Decision: in forced colours the sticky header has a `Canvas` background colour and its image's
  colours are `Canvas` and `CanvasText`. Once stuck, its rule is a `CanvasText` bottom border too,
  taking 1px from its bottom padding.
  Rationale: checking the review's fixes found that Chromium kept the header's white image in a
  dark theme, and that Firefox drops the image, so what scrolled under the stuck header showed
  through it. Firefox keeps a background colour, and draws the border, which in Chromium the
  image covers. In Firefox the background stops at the column's edges, where nothing scrolls.
  Date/Author: 2026-12-11, Claude.
- Decision: the region dropdown keeps the browser's width for a `<select>`, the width of its
  longest option, rather than the design's pill that fits "Worldwide".
  Rationale: only `field-sizing: content` sizes a `<select>` to its chosen option, and it is not
  Baseline. A fixed width would clip long region names.
  Date/Author: 2026-12-04, Claude.
- Decision: the chart panel has 24px of padding from `$base-tablet` and 16px on a phone, and the
  chart's own 20px top margin is gone, so the readout line sits at the top of the panel's content.
  Rationale: Figma's panel is an empty stand-in with no padding of its own, and 24px and 16px are
  the design's spacing steps used for the page's other insets.
  Date/Author: 2026-12-04, Claude.
- Decision: each page button's text is in its own `span.page-button-text`, which is visually
  hidden below `$base-tablet` with a `visually-hidden()` mixin now shared with the
  `.visually-hidden` class. `includes/lib.styl` gains `$below-tablet` for it, a `max-width` query,
  because Stylus can't parse media range syntax.
  Rationale: hiding the text needs an element around it, and the text stays the link's name.
  Date/Author: 2026-12-04, Claude.
- Decision: the phone menu is a `<button aria-expanded aria-controls>` that React controls, not a
  popover.
  Rationale: webstatus.dev lists the Popover API as Baseline Newly available since 2025-01-27, so
  it isn't Widely available until mid-2027. This is the plan's fallback, with one change: the
  shell has the same button, closed and inert until React renders, and Header.styl hides the links
  behind it only under `@media (scripting: enabled)`, which is Widely available (since
  2026-06-07). So the header doesn't change shape when React takes over, and with scripts off the
  links still show, under the title. The cost is that a tap on the button before React renders
  does nothing. Because the shell's menu can't be opened, `index.jsx` only hands over focus on the
  menu button, and the shell test for an open menu became one for a focused, closed one.
  Date/Author: 2026-12-04, Claude.
- Decision: the menu closes when the location changes, by remembering the location `key` it was
  opened at rather than resetting it in an effect. Escape closes it too and puts focus on the
  button.
  Rationale: a new `key` comes with every navigation, including following the current page's own
  link, which a path comparison would miss.
  Date/Author: 2026-12-04, Claude.
- Decision: the phone header's logo is `firefox-logo.svg` drawn at 31.03 by 32px, rather than a
  second copy of Figma's 32px logo.
  Rationale: Figma's file is the same drawing at a smaller scale, and as a background the one SVG
  renders the same at either size.
  Date/Author: 2026-12-04, Claude.
- Decision: each item in the open menu is as tall as its 16px icon, with 40px between items, as in
  Figma, and the panel keeps the frame's 200px of bottom padding without its "Get Firefox" button.
  Rationale: with the items as tall as their text, the current page's link, whose line is shorter,
  changed the spacing. The bottom padding keeps the links where the design puts them.
  Date/Author: 2026-12-04, Claude.
- Decision: the menu button's accessible name is "Menu", as visually hidden text inside the button.
  It stays "Menu" while the menu is open. The button's expanded state tells screen readers it is
  open.
  Rationale: the button shows only an icon. The requester chose the wording.
  Date/Author: 2026-12-03, requester.
- Decision: the open phone menu follows Figma's "Mobile Menu - Open" frame, without its
  "Get Firefox" button.
  Rationale: the button would be new content, and the site's own content is the authority. The
  requester can add it later as a separate change.
  Date/Author: 2026-12-03, Claude.
- Decision: on a phone the page buttons sit at the column's edges, 16px from the window, not 32px
  as in the 393px frame.
  Rationale: the frame places the mobile `Pagination` component, which has its own 16px side
  padding for spanning the full 393px, inside the column's 16px padding. The desktop component
  has no padding and lines up with the column, and everything else on the phone frame is 16px
  from the edge.
  Date/Author: 2026-12-04, Claude.
- Decision: a chart asks for at most one x-axis tick per 50px of plotting width, up to the six it
  asked for before.
  Rationale: a fixed six put year labels on top of each other in a narrow chart. 50px fits a
  37px year label with room between. Desktop charts still get yearly labels, and a phone's
  User Activity chart gets every other year.
  Date/Author: 2026-12-04, Claude.

## Outcomes & Retrospective

Usage Behavior now matches the Figma "Coat of Paint" frames at 1440px and 393px, and every page has
the new frame. That frame is the header with the current page marked, the phone menu, the white
card, the footer with Firefox first, and the grey "Return to …" and "Proceed to …" buttons. Apart
from the decisions above, the remaining differences are: the region dropdown is as wide as its
longest option, the chart panels hold real charts that are taller than Figma's stand-ins, and
Chromium on macOS draws the type slightly heavier than Figma's renders do, especially white on the
footer's purple. The computed sizes and weights match.

Validation passed, with one failure that comes from the environment rather than the code: the
recorded `measure.spec.js` fails on a dev server that wasn't started with
`VITE_PLAUSIBLE_SCRIPT_URL` (see `Progress`).

Not done, and out of scope:

- Home keeps its purple `.contrasted` section bars, its Empowerment and Transparency columns and
  its sections table.
- Hardware keeps the `.contrasted` bars over its groups of metrics, and its summary keeps its
  centred date and its own headings.
- Contact and Not Found keep their small bold headings.

Each of these pages needs its own design and plan.

Other follow-ups:

- Give the region dropdown its own width once `field-sizing: content` is Baseline Widely available.
- Make the shell's menu button work before React renders, perhaps as a popover once that is
  Widely available, around mid-2027.
- The chart legend's buttons still use the browser's default focus outline, unlike the 2px blue
  outline elsewhere.
- `shell.spec.js`'s focus tests could hold back the built entry script as well as `src/index.jsx`,
  so that they also mean something against `vite preview`.

Lessons:

- Figma measures every space to the capitals of the text, including padding, so the first text
  inside a padded box needs its trim taken off like any other gap. Checking each box's position
  against `get_metadata` found what comparing screenshots by eye had missed.
- Chromium's full-page captures of very tall pages, such as Hardware at 9535px, repeat the top of
  the page further down. Check long pages a window at a time.

## Context and Orientation

The app is a client-side React 18 single-page app built with Vite. It has no data of its own: each
dashboard fetches JSON from `https://data.firefox.com/datasets/desktop/<dashboard>/…` at runtime.
`AGENTS.md` at the repository root describes it in full. What this plan relies on is below.

**The design.** The Figma file key is `5ebjB97defiRGZ7C5N0Hoi` ("[PUBLISHED] [CURRENT]
Firefox.com Design System"). The section is node `123659:36900`. Every frame in it is named
"Home", so use these node IDs. Usage Behavior is `123822:166365` at 1440px and `123845:175118` at
393px. Inside the desktop frame, the header is the `Nav` instance `123845:171733`, the intro is
`Page Intro` `123845:171365`, the three metrics are `Section Master` instances, the buttons are
`Pagination` `123845:171313`, and the footer is `Footer | FPDR` `123845:170169`. Figma's MCP
server returns the exact values for a node with `get_design_context`. The asset URLs it returns
expire after 7 days, so ask again if one has expired.

The same Figma page, "↳ Public Data Report 📈" (`123417:230760`), also holds the components those
frames are built from. Read the components rather than the instances when they differ. The section
"🎨 System | Nav & Footer" (`123844:168325`) has the `Nav` component set (`123845:171564`), with one
desktop variant per current page: Default `123845:171563`, User Activity `123845:171854`, Usage
Behavior `123845:171903`, Hardware `123845:171952` and Contact `123845:172001`, plus Mobile
`123845:171562`. It also has the `Footer | FPDR` set (`123845:170167`: Desktop `123845:170166`,
Mobile `123845:170165`) and the open phone menu, "Mobile Menu - Open" (`123845:169851`). That frame
is drawn inside a phone outline with a camera notch, which is device chrome and not part of the
design. "🎨 System | Individual Page Items" (`123845:170519`) has `Pagination` (`123845:173911`),
`Page Intro` (`123845:175059`, use the "White" style) and `Section Label`. "🎨 System | Organism"
(`123845:171451`) has `Section Master` (`123845:174060`), the metric block.

The design's tokens, by their Figma names:

    dark-purple    #210340   page background behind the card, footer
    light-purple   #7543e3   (not used on this page)
    soft-purple-1  #f1e7f8   phone menu button
    black-4        #15141a   headings, nav, intro, table text
    black-2        #23222b   metric descriptions
    black-1        #42414d   button and region-dropdown text
    grey-1         #f9f9fb   dropdown and button fill, chart panel
    grey-2         #efeff1   table stripes, button border
    grey-3         #e8e8e8   dropdown border, heading rule

Its type styles. "Headline condensed" means Mozilla Headline at `font-stretch: 75%`, which is the
same variable font file the site already loads (its `@font-face` declares `font-stretch: 75%
125%`). Figma gives letter spacing in percent of the font size, so -0.5% is `-.005em`.

    title-md (desktop)   Headline condensed 600, 48px / .95, letter-spacing -.005em   page title
    title-md (phone)     Headline condensed 600, 32px / 1                              page title
    title-sm (desktop)   Headline condensed 600, 32px / 1      header title, metric headings
    title-sm (phone)     Headline condensed 600, 24px / 1.1    header title
    title-xxxs           Headline 600 (normal width), 16px / 1.1   current nav link, table header
    body-md              Mozilla Text 400, 18px / 1.3          "Date:" label, phone "Region:" label
    body-sm              Mozilla Text 400, 16px / 1.4          body text, nav links, table cells
    body-xs              Mozilla Text 400, 14px / 1.4          desktop region value, footer licence
    button-sm            Mozilla Text 600, 18px / 1            buttons, date value, phone region value

Metric headings stay 32px on a phone.

**What the page looks like now, against the design.** The header sits in a 1170px column with a
grey rule under it, and has no logo and no current-page style. The design's header is full width,
white, with 12px by 16px padding and no rule. The page title is 32px white text on a dark purple
box (the `.contrasted` class in `Application.styl`). Metric headings are 18px bold dark purple with
a dark purple 2px rule (`.striped`, `StripedHeader.styl`). Body text is 17.6px, weight 200, black,
with 28px lines and 10px paragraph margins. Metrics are 50px apart. The region and date dropdowns
are unstyled `<select>`s, the date one centred. The table has bold headers, a `#cfcfcf` rule, 8px
cell padding and `#efefef` stripes. The forward button is a centred purple pill
(`NextButton.styl`). The footer (`Footer.styl`, 291 lines) has a "Firefox" logo, small purple
headings and its legal links on their own row.

In the design, the content column is 934px wide and centred. The intro (title and description on
the left, region dropdown at the bottom right) is 80px above the first metric. Metrics are 64px
apart, and the buttons are 80px below the last one. Inside a metric there are 24px between the
heading block, the description, any date dropdown and the chart or table. Between a heading and its
rule there are 16px. Paragraphs are 16px apart. The white card under the header and content has
148px bottom corners (48px on a phone) and 80px of padding above and below its content.

**Stylus.** The styles are Stylus files in `src/components/views/styl/`, one per component, plus
`Application.styl` for global rules and `includes/lib.styl` for shared variables (breakpoints
`$base-tablet` at 550px and `$base-desktop` at 1200px, link colours, the design's colour tokens,
the font stacks and the column paddings) and mixins (one per type style, plus `trim()` and
`figma-gap()`, which convert Figma's gaps between lines of text to margins). The `stylus` CLI compiles them to `src/components/views/css/`, which is gitignored. Run
`npm run build:css` before Vitest on a fresh clone, or the CSS imports fail. Never edit `css/`.
stylint enforces the brackets-and-semicolons dialect, single quotes, `.5` rather than `0.5`, `0`
rather than `0px`, and no `*` selector. Its `valid: true` rule rejects any property missing from
the `customProperties` list in `.stylintrc`. Stylus also has a built-in `max()` function, so CSS's
`max()` has to be passed through with `unquote('max(…)')`.

**Fonts.** `Application.styl` declares the Mozilla fonts, plus fallback faces made of local Arial
scaled with `size-adjust`, so text doesn't reflow when the webfonts arrive.
`tests/playwright/specs/fixtures/font-fallback.spec.js` fails if the page shifts by 0.01 or more
when they do. The scales were measured for normal-width text. Condensed text is about a quarter
narrower, so condensed headings need their own fallback face. How the existing values were measured
is in `docs/execplans/2026-11-18-first-load-performance.md`, under Surprises & Discoveries: compare
the DOM width of the same line in the webfont and in Arial.

**The shell.** `scripts/indexHtmlPlugin.mjs` is a Vite plugin whose `shellHtml()` writes a copy of
the header into `index.html`, so the header paints before any JavaScript runs. React replaces it on
its first render. `src/components/views/Header.jsx` and `shellHtml()` must stay in step.
`tests/playwright/specs/fixtures/shell.spec.js` fails if the two headers' boxes differ, and
`src/tests/jest/indexHtmlPlugin.test.jsx` checks the markup's outline.
`tests/playwright/specs/jsDisabled.spec.js` checks the header's links with JavaScript turned off.

**The container/view split.** `src/components/containers/` holds the stateful components that fetch
and shape data, and `src/components/views/` the presentational ones they render. Keep new state out
of `views/`.

**The buttons.** `src/config.json` has a `nextButtons` array of `{ from, to, text }`.
`src/components/decorators/withNextButton.jsx` wraps a page and, if the current path is a `from`,
renders `views/NextButton.jsx` after it: `<div class="next-button"><a>text<span class="next-button-icon"></span></a></div>`.
`src/components/views/Main.jsx` applies it to Home, the dashboards and Not Found. While a dashboard
loads, `Spinner.styl` hides a `.next-button` that directly follows the dashboard's spinner, so the
button doesn't jump down the page.

**The charts.** `views/MetricOverview.jsx` renders each metric: a `StripedHeader`, the description,
and a `.metric-and-legend` wrapper holding a `ChartContainer` (line charts) or a date dropdown and
`DataTableContainer` (tables). Until a metric's data arrives, `views/MetricOverviewPlaceholder.jsx`
holds its place with a `.metric-and-legend > .spinner` sized like the chart.
`tests/playwright/specs/fixtures/placeholders.spec.js` checks that the placeholder, the spinner and
the drawn chart take exactly the same box, at 375px and 1280px.

**Tests.** Vitest runs `src/tests/jest/*.test.jsx`. Playwright runs `tests/playwright/specs/` twice:
on recorded data in `tests/playwright/fixtures/` (CI's required "End-to-end tests"), and on live
data (not required, and it breaks when the weekly data changes). Element IDs such as
`#main-header`, `#main-navigation`, `#dashboard`, `#dashboard-title`, `#region-selector` and
`#date-selector`, and the classes `.next-button`, `.c-footer-heading`, `.c-footer-section`,
`.c-footer-list`, `.c-footer-links-social`, `.c-footer-terms` and `.c-footer-primary-logo`, are
Playwright selectors. Renaming one breaks a spec.

**Deploys.** Every push to `main` deploys to stage. Production only changes when a person publishes
a GitHub release. Between this plan and the other pages' plans, stage will show the new frame
around the old Home, Hardware and Contact layouts. Don't cut a release in that state without the
team agreeing to it.

## Plan of Work

Each milestone is one or more commits, and leaves every test suite passing. Check each milestone's
visible result at 1440px and 393px against the Figma frames, plus 768px for the fluid range. Each
milestone updates the documentation its own changes make stale, as described in it.

### Milestone 1: tokens, type, and the white page card

At the end of this milestone every page uses the new body type and sits on a white card with
rounded bottom corners over dark purple, in a 934px column.

1. In `src/components/views/styl/includes/lib.styl`, add the colour tokens above as Stylus
   variables named after Figma (`$black-4`, `$grey-1`, and so on). `$dark-purple` already exists.
2. If stylint rejects a property in this or a later milestone, add it to `customProperties` in
   `.stylintrc` (`appearance` is a likely one).
3. In `Application.styl`, set `body` to Mozilla Text 400, 16px / 1.4, colour `$black-2`. Replace
   the global `p, span` rule (28px lines, 10px margins, 1.1rem from 550px) with 16px / 1.4 and
   16px between paragraphs. Leave `span` out of it: a global margin on every `span` is why
   `Chart.styl` and `NextButton.styl` reset it. Remove those resets if nothing needs them now.
4. Add a condensed Headline fallback face, measured as described in `Context and Orientation`, and
   a `$font-family-headline-condensed` stack that uses it. `font-fallback.spec.js` must pass.
5. Make `#application` and `.app-shell` dark purple, with no top padding. Make `main` full width,
   white, with 48px bottom corners (148px from `$base-desktop`), 80px vertical padding, and side
   padding of `unquote('max(16px, calc((100% - 934px) / 2))')` so its content is a centred column
   of at most 934px. The header and footer backgrounds become full width too, and they stop
   sharing the `#main-header, main, footer > div` width rule. Their content gets the same kind of
   side padding, `unquote('max(16px, calc((100% - 1408px) / 2))')`, so it sits in a centred box at
   most 1440px wide with 16px inside each edge.
6. Add `mainContentWidth()` to `src/lib/utils.js`. It returns the width of `#application > main`
   without its side padding (`offsetWidth` minus the computed left and right padding), or `null`
   if there is no `main`.
7. In `ChartContainer.jsx`, change `getChartSize()` to use `mainContentWidth()` in place of
   `this.parentNode.offsetWidth`.
8. In `SummaryMetric.jsx`, do the same where it sizes the Hardware summary bar, keeping its 450px
   cap. Change `.summary-metric-placeholder-bar` in `SummaryMetric.styl` to match: 450px wide, but
   no wider than the content column rather than `95vw`. `max-width: 100%` does that if every parent
   between it and `main` is as wide as the column. Check that with DevTools at 375px, and if a
   parent is narrower, cap it with the same padding expression `main` uses instead.
9. Add `trim($font-size, $line-height)` and `figma-gap($gap, $above, $below)` to
   `includes/lib.styl` (see the Decision Log), and use them for the paragraph margins.

Proof: `footer.spec.js`'s footer-at-the-bottom tests, `shell.spec.js`, `placeholders.spec.js`
(both the chart and the summary metric tests, at 375px and 1280px), `resize.spec.js`,
`summary-bars.spec.js` and `font-fallback.spec.js` pass. A chart on
<http://localhost:3000/dashboard/usage-behavior>, and a summary bar on
<http://localhost:3000/dashboard/hardware> at 375px, are no wider than the text column. Add a
Vitest test for `mainContentWidth()` that sets `main`'s padding and checks the result. Docs: update
the description of `lib.styl` in `AGENTS.md` ("nearly empty") and `CONTRIBUTING.md`, the list of
named exports from `lib/utils.js` in `AGENTS.md`, `MetricOverview.styl`'s comment that the chart is
"as wide as main", and `SummaryMetric.styl`'s comment that `main` "is 95vw wide".

### Milestone 2: the header, at desktop widths

At the end of this milestone the header matches the `Nav` instance at 1440px, and the current
page's link is semibold.

1. Get the Firefox logo SVG from the `Logo/Default` layer of the `Nav` instance and save it as
   `src/components/views/img/header/firefox-logo.svg`. Show it as a background image on a
   `::before` of the `h1`'s link, in `Header.styl`, sized as in the design (about 40 by 42px on
   desktop). It is decorative, because the link's text already names the site. Don't add an
   `<img>`: the shell can't carry its URL into a production build (see Surprises).
2. In `Header.jsx`, set `aria-current="page"` on the link to the current path, from
   `useLocation()` (see the Decision Log for why not `NavLink`). Style `[aria-current='page']` as
   title-xxxs.
3. The semibold current link is wider than the others, and the shell can't mark it (see
   Surprises), so the links would move when React renders. Reserve each link's semibold width: give
   each link a `data-label` with its text, and a hidden, zero-height `::after` with
   `content: attr(data-label)` in the semibold style. Do the same in `shellHtml()`.
4. Restyle `Header.styl`: a full-width white background, 12px vertical padding, the side padding
   from Milestone 1 (content at most 1440px wide), no rule, title in title-sm with 16px between
   logo and text, links in body-sm `$black-4` 32px apart.
5. Update `shellHtml()` with the logo and `data-label`s, and `indexHtmlPlugin.test.jsx` if its
   pattern no longer matches.
6. Measure the narrowest width where the title and four links still fit on one line, and record
   it in the Decision Log as the header's menu breakpoint. Below it, the links wrap under the title
   as they do now until Milestone 6.

Proof: `shell.spec.js` and `jsDisabled.spec.js` pass. Add a Playwright test, in
`tests/playwright/specs/menu.spec.js`, that each dashboard's own link has `aria-current="page"` and
the others don't. Add a test to `jsDisabled.spec.js` that opens `/dashboard/usage-behavior`, finds
no image response with a status of 400 or more, and finds a `url(` in the logo's computed
`background-image`. On the dev server that test passes either way, so also run it against the
production build, as "Check the production shell" in `Concrete Steps` describes, and record the
result in `Progress`. Docs: none expected. Check `docs/architecture/frontend.md`'s description of the
header.

### Milestone 3: the footer, with Firefox first

At the end of this milestone the footer matches the `Footer | FPDR` component set (`123845:170167`)
in layout and type, with the site's own links, logo and social icons,
and the Firefox section before the Mozilla section at every width.

1. In `src/components/views/Footer.jsx`, move the Firefox `section.c-footer-section`, with its
   social links, before the Mozilla one. Change nothing else in the markup.
2. Restyle `Footer.styl` to the design: a full-width dark purple background, content at most
   1440px wide (Milestone 1's side padding), 80px top padding, 24px bottom (32px on a phone), 48px
   between rows (64px on a phone). The logo is at the left and the two link columns at the right,
   with 16px between them. In the desktop component the first column is 221px wide and the second
   339px; with Firefox first, use 339px for the Firefox column, whose links are longer, and 221px
   for Mozilla. Headings are title-sm white, links body-sm white 24px apart, social icons 18px with
   16px gaps, then a rule. The bottom row has the licence in body-xs at the left and the legal
   links in body-sm 40px apart at the right. On a phone, everything stacks, as in the Mobile
   variant.
3. If a layout needs a wrapper, add one without renaming the `.c-footer-*` classes the specs use.

Proof: update `tests/playwright/specs/footer.spec.js` for the new order, and only that: headings
are `['Firefox', 'Mozilla']`, the Firefox links are `.c-footer-section:nth-child(1)` and the Mozilla
links `nth-child(2)`, and the social links list Firefox's four before Mozilla's five. Every link
and address it checks stays the same. Docs: none expected.

### Milestone 4: the dashboard intro, metrics, chart panel, dropdowns and table

At the end of this milestone Usage Behavior's content matches the design between the header and
the buttons. User Activity and Hardware pick up the same styles.

1. In `Dashboard.jsx`, remove the `contrasted` class from `#dashboard-title`. Style it as title-md
   `$black-4`. Lay out `.dashboard-header` as in `Page Intro`: title, then the description
   (body-sm `$black-4`, at most 578px wide) 24px below it, and the region dropdown at the bottom
   right. On a phone the region row goes full width, 40px below. Check whether the existing
   `position: sticky` on `.dashboard-header` still works with the larger title, and record what was
   decided.
2. Set the spacing in `Dashboard.styl` and `MetricOverview.styl`: 80px from the intro to the first
   metric, 64px between metrics, left-aligned metric content.
3. Restyle the metric heading inside `#dashboard` only, so Home's `.striped` headings are left for
   their own plan: title-sm `$black-4`, 16px padding below, a 2px `$grey-3` rule, 24px to the
   description. Reset the inner `span`'s size, line height and margin. Descriptions are body-sm
   `$black-2`, 16px apart.
4. Turn `.metric-and-legend` into the chart panel for line charts and for the placeholder:
   `$grey-1`, 24px corners, with padding. `MetricOverview.jsx` adds a class when `props.type` is
   `'line'`, and `MetricOverviewPlaceholder.jsx` always adds it. In `ChartContainer.getChartSize()`,
   subtract the panel's horizontal padding, read with `getComputedStyle` from the first panel in
   `main`, so the chart fits inside it. The placeholder's spinner must keep the chart's size.
5. Restyle the dropdowns in `LabelledSelector.styl`: `appearance: none`, `$grey-1`, a 1px
   `$grey-3` border, fully rounded, and a chevron background image from the Figma
   `chevron-down-20` icon saved to `src/components/views/img/icons/chevron-down-20.svg`. The
   desktop region dropdown is the small size (body-xs `$black-1`, 8px by 12px padding, 12px
   chevron). The date dropdown, and the region dropdown on a phone, are the large size (button-sm,
   39px tall, 8px by 24px padding, 20px chevron). Labels are body-md (body-sm for the desktop
   region label). The existing `label::after` colon stays. Give the select a visible
   `:focus-visible` outline.
6. In `CustomizableDate.styl`, left-align a metric's date dropdown (`.customizable-date.metric`),
   24px above the table. Leave the summary metrics' centred dropdown alone.
7. Restyle `DataTable.styl`: header cells title-xxxs `$black-4`, a 1px black rule, 16px cell
   padding, body-sm `$black-4` cells, `$grey-2` on even rows, rank column 91px (38px on a phone),
   value column 91px and right-aligned. Keep the add-on name truncation.

Proof: `placeholders.spec.js`, `resize.spec.js`, `regionSelector.spec.js`, `dates.spec.js`, the
`dashboards/` specs and `fixtures/usage-behavior.spec.js` pass. The Vitest test
`MetricOverviewContainer.test.jsx` still finds `h4.striped` in the placeholder. Docs: update the
"Not BEM" paragraph of `AGENTS.md` and `CONTRIBUTING.md` if `.contrasted` stops being used on
dashboards, and `MetricOverview.styl`'s comments about the spinner's size.

### Milestone 5: the "Return to …" and "Proceed to …" buttons

At the end of this milestone each page with a previous page has a back link at the left, and
each page with a next page has a forward link at the right, as grey pills. On a phone only the
arrows show.

1. Add `previousButtons` to `src/config.json`, the mirror of `nextButtons`:

        { "from": "/dashboard/user-activity", "to": "/", "text": "Return to Home" },
        { "from": "/dashboard/usage-behavior", "to": "/dashboard/user-activity", "text": "Return to User Activity" },
        { "from": "/dashboard/hardware", "to": "/dashboard/usage-behavior", "text": "Return to Usage Behavior" }

2. Rename `decorators/withNextButton.jsx` to `withPageButtons.jsx` and `views/NextButton.jsx` to
   `PageButtons.jsx`, and update `Main.jsx`. `withPageButtons` finds the current path in both
   arrays and renders `PageButtons` when either matches.
3. `PageButtons` renders `<div class="page-buttons">` holding an optional
   `<div class="previous-button">` and an optional `<div class="next-button">`, each with one
   `Link` whose text is the configured text. The arrow is a masked `span` with `aria-hidden`,
   using the Figma `back-24` and `forward-24` icons saved to `src/components/views/img/icons/`.
   Delete `forward-16.svg` if nothing else uses it.
4. Restyle (rename `NextButton.styl` to `PageButtons.styl`): the row is flex with space between,
   80px below the content, and the forward link stays at the right when there is no back link. Each
   pill is `$grey-1` with a 1px `$grey-2` border, fully rounded, 39px tall, 8px by 24px padding,
   12px gap, button-sm `$black-1`, and 20px icons. Add a hover colour and a `:focus-visible`
   outline. Below `$base-tablet`, hide the text visually with the `.visually-hidden` rules, so it
   stays the link's accessible name.
5. Move the rule in `Spinner.styl` that hides the button while a dashboard loads from `.next-button`
   to `.page-buttons`.

Proof: extend `tests/playwright/specs/fixtures/next-buttons.spec.js` with a walk back through
`previousButtons` from Hardware to Home, and update its spinner test's locator to
`main > .spinner + .page-buttons`. Rename `src/tests/jest/withNextButton.test.jsx` to
`withPageButtons.test.jsx` and cover both arrays. Both must fail with the back links removed from
the config. Docs: `AGENTS.md` (the `config.json` table says "Two arrays", the project tree, the
named-export list if it changes, the decorators line), `CONTRIBUTING.md` and
`docs/architecture/frontend.md` (which describe `nextButtons` and `withNextButton`).

### Milestone 6: the phone menu

At the end of this milestone, below the header breakpoint from Milestone 2, the header matches
the Mobile `Nav` variant (`123845:171562`): the logo, a 24px title and a 32px menu button. The
button opens the four links as in "Mobile Menu - Open" (`123845:169851`) and closes them again.
This is a prototype first: if the approach doesn't hold up, record why in the Decision Log and try
the alternative.

The open menu, from that frame: the header stays as it is, except that the button's icon becomes
`cross-24`. Below the header, a white panel fills the rest of the window. It starts with 16px of
padding, then a 1px `$grey-3` rule inset 16px from each side, then 32px of space. The four links
are centred on the page, horizontally and vertically, 40px apart. Each is body-sm `$black-4` with a
16px icon 8px before its text: `activity-72` for User Activity, `cursor-arrow-24` for Usage
Behavior, `local-network-16` for Hardware and `notifications-16` for Contact. The icons are purple
(`#ae89ff`, part of each SVG), decorative, and appear only in the open menu, not in the desktop
navigation. Leave out the frame's "Get Firefox" button (see Decision Log).

1. Check on webstatus.dev that the Popover API (`popover`, `popovertarget` and `:popover-open`) is
   Baseline Widely available. It became Newly available in April 2024, so it should have been
   Widely available since about October 2026. If it is, use it: a
   `<button popovertarget="main-navigation">` and `popover` on `#main-navigation`. That works in
   the shell and with JavaScript turned off, because it is plain HTML. The browser gives the button
   its expanded state.
2. At and above the breakpoint, override the popover's hidden state so the navigation always shows
   in the header, and hide the button and the link icons.
3. Below it, style the button as in the Mobile `Nav` (32px, `$soft-purple-1`, 8px corners, a 24px
   icon 4px from its right edge). Its text, "Menu", is visually hidden. Swap the `app-menu-24` icon
   for `cross-24` while the menu is open, with a selector such as
   `#main-header:has(#main-navigation:popover-open)`. Style the open navigation as described above,
   positioned below the header rather than at the popover's default place in the middle of the
   window.
4. Save the six icons (`app-menu-24`, `cross-24` and the four link icons) from Figma to
   `src/components/views/img/icons/`. Show them from `Header.styl` as background images, on the
   button and on a `::before` of each link, never as `<img>` (see the Decision Log). Give each
   navigation `li` a class named after its page, `nav-<dashboard key>` and `nav-contact`, so each
   link can have its own icon. A new dashboard then needs an icon too: say so in `AGENTS.md`'s note
   on adding a dashboard.
5. In `Header.jsx`, close the popover when the route changes, with `useLocation()` and an effect
   that calls `hidePopover()`.
6. Mirror the markup in `shellHtml()`.
7. Carry the menu through React's first render in `src/index.jsx`. Before rendering, note whether
   the shell's `#main-navigation` matches `:popover-open`, and whether focus is on the shell's menu
   button or on one of its links (by `href`). After rendering, if the menu was open, call
   `showPopover()` on React's `#main-navigation` first, so that its links can take focus, then focus
   the same link or the menu button. Update the comment there, which says only links are handed
   over.
8. If the Popover API is not Widely available, fall back to a `<button aria-expanded>` that React
   controls, with the navigation showing below the title when JavaScript is off, and record the
   layout shift that causes.

Proof: new Playwright tests at 375px: the links are hidden, the button opens them, a link
navigates and the menu closes. At 1280px the links show and the button doesn't. A no-JavaScript
test in `jsDisabled.spec.js` opens the menu at 375px, and the image test from Milestone 2 runs with
the menu open too, so it covers the menu icons. Run it against the production build again. In
`shell.spec.js`, which already holds back the scripts to test the shell, add two tests at 375px:
open the shell's menu and focus one of its links, then let the scripts run and expect React's menu
open with the same link focused; and focus the shell's menu button, then expect React's menu button
focused, with the menu in the same state. Both must fail with step 7 reverted. `shell.spec.js` and `font-fallback.spec.js`
pass at 375px and 412px. Docs: `AGENTS.md` and `docs/architecture/frontend.md` if they describe the
header.

### Milestone 7: check against Figma, full validation, and the retrospective

1. Screenshot <http://localhost:3000/dashboard/usage-behavior> at 1440×900 and 393×852, full page,
   and compare with `get_screenshot` of `123822:166365` and `123845:175118`. Fix differences that
   aren't the decided ones (text, chart heights, footer order). Look at 768px and 1024px for the
   fluid range.
2. Look over Home, User Activity, Hardware, Contact and Not Found at 1440px and 393px, and fix
   anything this work broke. Restyling their own layouts is out of scope.
3. Run the full validation below and record the results in `Progress`.
4. Write `Outcomes & Retrospective`, listing the other pages' work as follow-ups.

## Concrete Steps

Run everything from the repository root, `/Users/shobson/Sites/ensemble` on the author's machine.

    git switch WT-2003--usage-behavior-redesign
    npm install
    npx playwright install chromium
    npm start            # compiles Stylus, watches it, and serves http://localhost:3000

Open <http://localhost:3000/dashboard/usage-behavior>. Stylus changes recompile on save. The dev
server links `Application.css` and `Header.css` from the head for the shell, and hot reload doesn't
update those links, so reload the page after changing them.

Before each commit:

    npm run lint                       # ESLint and stylint; expect no errors and no stylint warnings
    npm run test:jest                  # expect every file to pass
    npm run test:playwright:recorded   # expect every spec to pass

Check the production shell. The dev server serves `src/` as it is, so it can't show a path that
only breaks in a build. After Milestones 2 and 6, build, serve the build, and run the no-JavaScript
specs against it. `PLAYWRIGHT_BASE_URL` makes Playwright use that server instead of starting the
dev server. Use a deep link, as the deployed site does: `vite preview` answers every path with
`index.html`, much as the deploy copies `index.html` to each route.

    npm run build
    npx vite preview --port 4173 --strictPort     # serves build/; leave it running
    PLAYWRIGHT_BASE_URL=http://localhost:4173 npx playwright test --project chromium-no-js

Expect every test to pass, including the image test. Stop the preview server with Ctrl-C in its
terminal.

Commit messages are short and imperative, and end with the ticket: "Restyle the page frame
(WT-2003)". No `Co-Authored-By` lines for any model.

## Validation and Acceptance

The work is done when all of these hold:

1. `npm run lint` reports no errors and no stylint warnings.
2. `npm run test:jest` passes every file, including the renamed `withPageButtons.test.jsx`.
3. `npm run test:playwright:recorded` passes every spec, including the new back-link walk, the
   `aria-current` test and the phone menu tests.
4. `npm run test:playwright:live` passes, or fails only because the weekly data changed. Say which.
5. `npm run build` succeeds.
6. At 1440px, <http://localhost:3000/dashboard/usage-behavior> matches Figma frame
   `123822:166365` in colours, type, spacing and layout, apart from the decisions above. At 393px it
   matches `123845:175118` the same way.
7. On a phone-sized window, the menu button opens the four links, and following a link closes
   the menu. With JavaScript off, the links show under the title and the button doesn't. A menu
   button or link focused before the scripts finish keeps its focus when React takes over.
8. On the production build served by `vite preview`, with JavaScript off, a deep link such as
   <http://localhost:4173/dashboard/usage-behavior> shows the header logo. With JavaScript on, the
   open menu at phone width shows every menu icon.
9. On <http://localhost:3000/dashboard/hardware> at 375px, each summary bar fits inside the text
   column, and its placeholder takes the same box.
10. At 2560px wide, the header's logo and links and the footer's content sit in a centred column
   1440px wide, while their backgrounds still run edge to edge.
11. Tabbing through the page reaches the logo link, each nav link (or the menu button), the region
   dropdown, each chart's legend, the date dropdown and both page buttons, each with a visible focus
   outline.

## Idempotence and Recovery

Everything here is a source edit, so any step can be repeated or reverted with git. Downloading a
Figma asset again overwrites the same file. If an asset URL has expired, call `get_design_context`
for the node again to get a new one. If `npm start` shows unstyled pages, the compiled CSS is
missing: run `npm run build:css`. After switching branches, run `npm install` before trusting a test
result.

## Artifacts and Notes

The design's spacing scale, as Figma variables: 4, 8, 12, 16, 24, 32, 40, 48, 64, 80 and 148px,
plus 200px for fully rounded corners.

The design measures 39px for its pills with 18px button text. In Figma that comes from 8px of
padding, a 1px border, and the text's box trimmed to its capitals. Without trimming, the padding
gives a different height, so set the pills' height to 39px and centre their content instead.

## Interfaces and Dependencies

No new npm dependencies.

`src/config.json` gains:

    "previousButtons": [ { "from": "<path>", "to": "<path>", "text": "<link text>" } ]

`src/components/decorators/withPageButtons.jsx` default-exports
`WrappedComponent => props => …`, as `withNextButton` does now.

`src/components/views/PageButtons.jsx` default-exports a function component taking
`{ previous, next }`, each either `undefined` or `{ to, text }`, and renders:

    <div class="page-buttons">
        <div class="previous-button"><a href="…"><span class="page-button-icon" aria-hidden="true"></span><span class="page-button-text">Return to …</span></a></div>
        <div class="next-button"><a href="…"><span class="page-button-text">Proceed to …</span><span class="page-button-icon" aria-hidden="true"></span></a></div>
    </div>

`src/components/views/Header.jsx` uses `Link` and `useLocation` from `react-router` (version 7,
imported from `react-router`, not `react-router-dom`), and sets `aria-current="page"` itself.

`src/lib/utils.js` gains a named export, `mainContentWidth()`, returning a number of pixels or
`null`. `ChartContainer.getChartSize()` and `SummaryMetric`'s sizing both call it.

New images, all from the Figma file, saved as SVG under `src/components/views/`:
`img/header/firefox-logo.svg`, and in `img/icons/`, `back-24.svg`, `forward-24.svg`,
`chevron-down-20.svg`, `app-menu-24.svg`, `cross-24.svg`, `activity-72.svg`, `cursor-arrow-24.svg`,
`local-network-16.svg` and `notifications-16.svg`. Every one is used from a Stylus `url()`, as a
background image or a mask, and none from an `<img>`, so Vite fingerprints them in the build and
the shell gets them through the stylesheet. Check each one renders at its design size before using
it.

## Revisions

2026-12-03: the requester settled the two open pieces of wording ("Return to Home" and "Menu"),
chose Firefox before Mozilla in the footer at every width, and asked for the header's and
footer's content to stop at 1440px wide. The open phone menu now follows Figma's
"Mobile Menu - Open" frame, found in the "System | Nav & Footer" section, instead of an
undesigned panel. Milestones 3, 5 and 6 changed to match, and Milestones 5 and 6 are no longer
blocked.

2026-12-03: a review of the plan found three things it would have broken, all confirmed in the
code (see Surprises). Milestone 1 now sizes Hardware's summary bars from the same content width as
the charts, through a shared `mainContentWidth()`. The header's images are now CSS backgrounds,
because paths written into the shell don't survive a production build. Milestones 2 and 6 now test
the shell on a production build with JavaScript off. Milestone 6 now carries an open menu and its
focus through React's first render.

2026-12-03: trimming text with `text-box` turned out to move the page when the fonts swap, so the
requester chose margins converted from Figma's gaps instead. Milestone 1 now adds `trim()` and
`figma-gap()` instead of a `text-box` exception, and the pills get a fixed 39px height.

2026-12-04: Validation items 7 and 8 now describe what Milestone 6 built. The shell's menu button
stays closed until React renders (see Decision Log), so item 7 checks that focus on it is kept
rather than that an open menu stays open. With JavaScript off there is no menu to open, so item
8's icon check runs with JavaScript on. Milestone 7 added three fixes it found (see Surprises).

2026-12-08: after the plan was finished, the requester asked for the region dropdown to stick to
the top of the window again, with the title beside it and without the description (see the
Decision Log).

2026-12-09: the designer's feedback extended the sticky header to phones in tall enough windows,
and darkened the page buttons on hover (see the Decision Log).

2026-12-11: a Codex review of the branch found that the phone menu opened again on Back and let
focus move under it, and that Hardware's summary bars lost their focus ring in forced colours.
All three are fixed (see the Decision Log here and in the Hardware plan). A test made flaky by the
phone sticky header is fixed too (see Surprises).

2026-12-11: a Copilot review then found six more faults, all fixed (see the Decision Log here and
in the Hardware plan). Focus was lost after following the current page's link twice. Charts
overflowed in a 320px window. The page buttons' arrows, and the summary bars' segments and pointer,
disappeared in forced colours. And the summary bars kept a stale selection and moved their Tab
stop on hover.

2026-12-11: a second Copilot review found three more faults, all fixed (see the Decision Log). A
dashboard without a description moved when its header stuck. And in forced colours the phone menu
button's icons and the dropdowns' chevrons disappeared in a dark theme. Checking those fixes found
the sticky header was white in Chromium and see-through in Firefox in forced colours, fixed too.
