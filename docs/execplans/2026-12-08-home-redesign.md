# Redesign the home page from the Figma "Coat of Paint" designs (WT-2003)

This ExecPlan is a living document. The sections `Progress`, `Surprises & Discoveries`,
`Decision Log`, and `Outcomes & Retrospective` must be kept up to date as work proceeds. It is
maintained in accordance with `.claude/skills/execplans/references/PLANS.md`.

## Purpose / Big Picture

The home page (`/`) already has the new frame from the Usage Behavior work: the header, the white
page card, the footer and the "Proceed to User Activity" button. Its own content still looks like
2018. Each of its three sections, Purpose, Content and Methodology, opens with a full-width dark
purple bar. Empowerment and Transparency sit under thin striped headings. The three dashboards are
listed as small bold links in bordered grey boxes.

After this work the page matches Mozilla's redesign at 1440px and 393px. The sections open with the
same 32px heading and grey rule as every dashboard's metrics. Empowerment and Transparency are two
grey cards, each with a globe icon. The three dashboards are three grey cards. Each has a title,
a sentence and an arrow, and a click anywhere on a card opens its dashboard. On a phone, every card
takes the full width, one below another. Methodology is plain text under its heading. The site's
own words don't change.

To see it, run the dev server and open <http://localhost:3000/> at 1440px and at 393px. Compare it
with the Figma frames named in `Context and Orientation`.

## Progress

- [x] (2026-12-08) Compared the home frames with the page and the code, recorded the requester's
      decisions (keep the globe, this branch) and drafted this plan.
- [x] (2026-12-08) Milestone 1: the section headings, the intro and Methodology, and the shared
      heading style. The new `home.spec.js` test failed without the changes (no bottom border on
      the headings) and passes with them. Measured at 1440px and 393px: the intro's capitals 80px
      below the top of `main`, 64px from its last baseline to Purpose's capitals, 16px from each
      heading's baseline to the bottom of its rule, 24px from each rule to the capitals below it,
      and 80px from Methodology's last baseline to the page buttons. Against a worktree of
      `b18a065`, User Activity, Usage Behavior, Hardware, Contact and Not Found are pixel-identical
      at 1440px and 393px. `npm run lint` and `npm run test:jest` pass, and `npm run
      test:playwright:recorded` passes 158 tests, failing only `measure.spec.js` on the reused
      server.
- [x] (2026-12-08) Milestone 2: the Purpose and Content cards. The four new `home.spec.js` tests
      fail without the changes and pass with them. Measured at 1440px: Purpose cards 459 × 222.79
      (Figma 459 × 222), with the title's capitals 80px below the card's top and the last baseline
      32px above its bottom; Content cards 300.66 × 184.4 (Figma 300.67 × 184), the tallest one's
      arrow box starting 0px from its last baseline. At 393px every card is one below another, with
      each arrow 23.99px below its sentence. At 768px the Content cards are 234.66px wide, and
      "Hardware Across the Web" wraps onto two lines, so that card sets the row's height. Nothing
      scrolls sideways at 393px, 550px, 768px or 1440px. `npm run lint` and `npm run test:jest` pass
      (169 tests), and `npm run test:playwright:recorded` passes 162, failing only `measure.spec.js`
      on the reused server.
- [x] (2026-12-08) Milestone 3: checked against Figma and validated. Measured against
      `get_metadata`, at 1440px every section is within 1.5px of the frame: the intro ends at 33.44
      (Figma 33), Purpose runs from 97.44 to 417.33 (97 to 416) and Content from 481.33 to 762.83
      (480 to 761). Methodology is 223.5px tall where Figma's is 221, because Figma's is one
      placeholder paragraph; its heading, rule and first line are where Figma has them. At 393px
      the intro, the headings and the first cards line up, and the cards are shorter than the phone
      frame's (see Surprises). Between 375px and 2560px nothing overflows the column or scrolls
      sideways, the cards are one column up to 767px and in rows from 768px, and the headings are
      in the order Validation 9 gives. Against `b18a065`, User Activity, Usage Behavior, Hardware,
      Contact and Not Found are pixel-identical at 1440px and 393px. `npm run lint` and
      `npm run build` pass, `npm run test:jest` passes 169 tests, `npm run test:playwright:recorded`
      against a server with `VITE_PLAUSIBLE_SCRIPT_URL` passes 159 and skips the four
      `footer.spec.js` tests (which pass on the default server), and `npm run
      test:playwright:live` passes 73. `home.spec.js` and `menu.spec.js` also pass against
      `vite preview` of the build.

## Surprises & Discoveries

- Observation: the phone frame's Content cards are unfinished. They have a globe icon and "Lorem
  ipsum" text, while the desktop frame's Content cards have the site's real text and no icon. The
  desktop frame's text matches `Home.jsx` word for word.
  Evidence: `get_design_context` on `123845:173643` (phone) and `123753:165321` (desktop).
- Observation: the design's arrow is the icon the page buttons already use.
  `src/components/views/img/icons/forward-24.svg` is byte for byte the `arrows & chevrons /
  forward-24` asset that `get_design_context` returns for the Content cards.
- Observation: today's markup puts an `h3` inside a `dt` (Empowerment and Transparency, through
  `StripedHeader`). HTML doesn't allow a heading inside a `dt`.
- Observation: `.contrasted` in `Application.styl` is used only by Home's three section headings
  now. The Hardware plan took it off the dashboard section labels.
  Evidence: `grep -rn contrasted src` lists only `Application.styl`, its compiled CSS and
  `Home.jsx`.

- Observation: the phone frame's cards are all 264px tall, which is 20px more than their padding,
  globe, title and five lines add up to. The desktop frame's cards are exactly as tall as their
  content (222px for Transparency's four lines).
  Evidence: `get_metadata` on `I123845:173645;123845:174198` gives two 264px cards whose `Upper`
  frame is 188px, inside 24px of padding above and 32px below; `get_design_context` gives the
  instance `size-full`, a fixed size from its slot.
- Observation: in a build, Vite inlines `globe-24.svg` as a `data:` URL, because it is under
  `assetsInlineLimit`, so no `globe-24` file appears in `build/assets/`. The inlined SVG keeps
  Figma's group id, `globe / globe-24`, which is what lets the globe test pass on the deployed site,
  where the deploy workflow's smoke test runs `home.spec.js`.
  Evidence: `grep -o "globe[^']\{0,20\}" build/assets/Home-*.css` prints `globe%20/%20globe-24`.

## Decision Log

- Decision: both Purpose cards keep the globe icon.
  Rationale: the requester chose to keep it, though Figma names it the Card component's default
  icon, with "placeholder" among its aliases.
  Date/Author: 2026-12-08, requester.
- Decision: this work stays on branch `WT-2003--usage-behavior-redesign`, with its own plan file,
  as the Hardware work did.
  Rationale: the requester chose to keep one branch.
  Date/Author: 2026-12-08, requester.
- Decision: the Content cards follow the desktop frame on every screen: the site's titles and
  sentences, and no icon.
  Rationale: the phone frame's Content cards are unfinished (see Surprises). The site's own text is
  the authority, as the Usage Behavior plan's first decision says.
  Date/Author: 2026-12-08, Claude.
- Decision: a whole Content card links to its dashboard. The link is the card's title, and a
  transparent `::after` on the link covers the card, so a click anywhere on the card follows it.
  The arrow is decoration. The focus ring goes round the whole card. The title underlines on hover,
  as other links on the site do.
  Rationale: the arrow box says the card can be clicked. One link per card, named by its title,
  gives one Tab stop and a short link name, where a link round the whole card would read out the
  title and the sentence. A second link on the arrow would repeat the first. The cost is that a
  card's sentence can't be selected with the mouse. Figma has no hover state for the cards.
  Date/Author: 2026-12-08, Claude.
- Decision: the cards are in one column below 768px. From 768px the Purpose cards are two in a row
  and the Content cards three, all the same height.
  Rationale: Figma has only the 1440px and 393px frames. At `$base-tablet` (550px) three cards in a
  row would each be 162px wide, which leaves 114px for text. At 768px each Content card is 234px
  wide, as narrow as they get without the text wrapping every few words. Both kinds of card switch
  at the same width so that the page changes once.
  Date/Author: 2026-12-08, Claude.
- Decision: in a Content card, the arrow is at the bottom right. One card below another, it is 24px
  below the sentence, as in the phone frame. In a row, the cards are as tall as the tallest, and its
  arrow box starts right at its sentence's last baseline, as in the desktop frame.
  Rationale: those are the two frames' layouts. The desktop frame's cards are 184px tall, which
  is 24px of padding, the title and three lines, the 40px arrow box and 32px of padding, with no gap.
  Date/Author: 2026-12-08, Claude.
- Decision: each group of cards is a `ul`, with an `li` per card, its title an `h3` and its
  sentence a `p`. The Content cards' titles become `h3` headings too.
  Rationale: a `dt` can't hold a heading. All five cards look alike and have a title, so all five
  titles are headings, which a screen reader can jump between.
  Date/Author: 2026-12-08, Claude.
- Decision: `.striped` itself becomes the new heading style, replacing both the old `.striped` rule
  and `#dashboard .striped` in `StripedHeader.styl`. `.contrasted` is deleted from
  `Application.styl`.
  Rationale: once Home's section headings use `StripedHeader`, every `.striped` is either on a
  dashboard or on Home, and all of them have the new style. Nothing else uses `.contrasted`.
  Date/Author: 2026-12-08, Claude.
- Decision: on a phone the cards are as tall as their content, not the phone frame's fixed 264px.
  Rationale: 264px is a fixed size on the instances, not their padding (see Surprises), and the
  desktop frame's cards hug their content. With a fixed height, a card with less text would have a
  gap at the bottom that the design's padding doesn't explain.
  Date/Author: 2026-12-08, Claude.
- Decision: Methodology's links keep the site's link style, blue and bold.
  Rationale: the design's Methodology text has no links. The site's does, and its links look the
  same everywhere else.
  Date/Author: 2026-12-08, Claude.
- Decision: a dashboard card turns `$soft-purple-1` (#f1e7f8) while it is hovered or has keyboard
  focus. Its title still underlines, so the change doesn't rely on colour alone.
  Rationale: the designer's feedback, which answers the follow-up below about a hover state.
  Date/Author: 2026-12-09, designer.

## Outcomes & Retrospective

The home page now matches the Figma frames at 1440px and 393px. Purpose, Content and Methodology
open with the dashboards' 32px heading and grey rule. Empowerment and Transparency are grey cards
with the globe. The three dashboards are grey cards, each with a title, a sentence and an arrow,
which open their dashboard from a click anywhere on the card and are one Tab stop each, with the
focus ring round the card. Below 768px every card takes the column's width. The headings now form
an outline (`h2` sections, `h3` cards), the `dt` holding a heading is gone, and `.contrasted` and
`.highlighted` are deleted. The other pages didn't change.

Apart from the decisions above (the globe kept, the Content cards following the desktop frame on
every screen, Methodology's links, and cards as tall as their content on a phone), the differences
from the frames are outside this plan: Figma shows a disabled "Proceed to XXXX" button on the left
of the page buttons, which the site leaves out on the first page, and its footer differs in places.
Both belong to the Usage Behavior plan's frame.

What worked: measuring every box against `get_metadata` with the `trim()` arithmetic. That showed
the 2.5px difference in Methodology came from placeholder text and the phone cards' extra 20px from
a fixed size, not from the CSS. What nearly went wrong: the globe test looked for the file's name,
which a build inlines away. It passes there only because the SVG keeps Figma's id, so it now says
so, and it was run against `vite preview`.

Follow-ups:

- Contact and Not Found still need their own designs and plans, as the Usage Behavior plan says.
- The design has no hover state for the cards. The title underlines, as links do across the site;
  a designer may want more. (Done 2026-12-09: see the Decision Log.)
## Context and Orientation

This plan follows two plans committed on this branch:
`docs/execplans/2026-12-03-usage-behavior-redesign.md`, the "Usage Behavior plan", and
`docs/execplans/2026-12-07-hardware-redesign.md`, the "Hardware plan". Both are done. It relies on
these parts of them:

- The colour tokens, type mixins and spacing helpers in
  `src/components/views/styl/includes/lib.styl`. The type mixins (`text-title-sm()`,
  `text-title-xs()`, `text-body-sm()` and others) are named after Figma's type styles.
  `trim($font-size, $line-height)` is how far a line box reaches above the capitals, or below the
  baseline, of its text. `figma-gap($gap, $above, $below)` turns a Figma gap into a CSS margin by
  taking off the `trim()` of the text on either side. Figma measures every gap between text
  layers from the baseline of one to the capitals of the next, because it trims every text layer
  with `text-box-trim`. That includes the space between a padded box's edge and its text. The site
  doesn't use `text-box-trim`, because the fallback fonts' capitals differ in height from the
  Mozilla fonts', and the page would move when the fonts arrived. Pass `0` for a side that isn't
  text.
- The dashboards' metric heading: `StripedHeader`'s 32px `text-title-sm` heading with a 2px
  `$grey-3` rule 16px below its baseline. The rule is `#dashboard .striped` in `StripedHeader.styl`.
- The rule that the site's own text is the authority.

**The page.** `src/components/views/Home.jsx` renders `article#introduction`, inside `main`, with
the page buttons below it. `views/Main.jsx` wraps it in `withPageButtons` and loads it lazily. It
fetches nothing. The article holds:

- `p.highlighted`, the one-sentence description, which is also the page's meta description;
- `section#purpose`: `h2.contrasted` "Purpose", a `span` ("The purpose of this report is
  twofold:") and `dl.explanations.split`, with a `div` per entry holding a `dt` (a `StripedHeader`
  `h3`, Empowerment or Transparency) and a `dd`;
- `section#content`: `h2.contrasted` "Content", a `span` and `dl.explanations.alt`, whose `dt`s are
  react-router `Link`s to the three dashboards;
- `section#methodology`: `h2.contrasted` "Methodology" and two paragraphs with links.

Its styles are `src/components/views/styl/Home.styl`. `npm run build:css` compiles every Stylus file
into the gitignored `src/components/views/css/`. Global rules in `Application.styl` apply too:
`main` has 80px of padding above its content, every `p` has 16px margins (Figma's space between
paragraphs), links are `$link-color` and bold, and `.contrasted` is the purple bar. `views/StripedHeader.jsx` renders
`<tag class="striped"><span>label</span></tag>`. The page has no heading that `Main.jsx` moves
focus to after a navigation (`[data-page-heading]`), so focus goes to `main`. This plan doesn't
change that.

**Tests that know the home page.** `tests/playwright/specs/home.spec.js` (the `<title>` and the
"Proceed" button), `links.spec.js` (its first test takes the first link in `main` as a sample body
link, and on Home that is today's "User Activity" link), `fixtures/navigation.spec.js` and
`fixtures/next-buttons.spec.js` (both wait for `#introduction`), and
`fixtures/font-fallback.spec.js` (Home at 375px, 412px and 1280px). The specs outside `fixtures/`
also run on live data, in `npm run test:playwright:live`.

**The design.** The Figma file key is `5ebjB97defiRGZ7C5N0Hoi`, in section "🚧 WIP | Coat of
Paint" (`123659:36900`). Every frame there is named "Home", so use the node IDs. The home page is
`123753:164533` at 1440px, with its content in `123753:165321`, and `123845:173639` at 393px, with
its content in `123845:173643`. Figma's MCP server returns a node's exact values with
`get_design_context`. Its asset URLs expire after 7 days, so ask again if one has.

The values this plan uses, the same at both widths unless they say otherwise:

- **The column.** The content is 934px wide at 1440px, from x=253, and 361px at 393px. It starts
  80px below the header, as on the dashboards.
- **The intro.** One paragraph in `text-body-sm`, `$black-2`, the full width. It is 64px above the
  first section's heading.
- **A section.** The heading is `text-title-sm`, `$black-4`, with the 2px rule 16px below its
  baseline, as on the dashboards. Its first paragraph is 24px below the rule, and the cards are
  24px below that paragraph. Sections are 64px apart. Methodology's two paragraphs are 16px apart,
  line box to line box, which is the global `p` margin.
- **A card.** `$grey-2` (`#efeff1`), 24px corners, 24px of padding at the top and sides and 32px at
  the bottom. The title is `text-title-xs`, `$black-4`. The sentence is `text-body-sm`, `$black-2`,
  16px below the title. Cards are 16px apart.
- **A Purpose card.** The globe, a 32px icon, at the top, and the title 24px below it. Figma's asset
  is `globe / globe-24`, with a 32×32 root.
- **A Content card.** The arrow at the bottom right: a 40px white square with 8px corners and the
  20px forward arrow in its middle. See the Decision Log for the gap above it.
- **The page buttons.** 80px below Methodology's last line.

## Plan of Work

### Milestone 1: the section headings, the intro and Methodology, and the shared heading style

At the end of this milestone, Purpose, Content and Methodology open with the dashboards' heading
and rule, and the intro and Methodology are spaced as in the design. The cards are still the old
lists. The dashboards look exactly as before.

1. In `StripedHeader.styl`, move the rules of `#dashboard .striped` onto `.striped` and delete
   both the old `.striped` rule and `#dashboard .striped`. Keep the comment about Figma's 16px
   between the baseline and the rule.
2. In `Home.jsx`, render each section's heading as `<StripedHeader tag="h2" label="…" />`, and each
   section's first sentence as a `p` instead of a `span`.
3. Delete `.contrasted` from `Application.styl`.
4. In `Home.styl`, delete the old `#introduction section`, `.highlighted` and `$section-spacing`
   rules, and add:
   - `#introduction > p:first-child`, the intro: `margin: figma-gap(0, 0, trim(16px, 1.4)) 0 0`,
     since `main`'s padding runs to its capitals.
   - `#introduction section`: margin 0. The first section, after the intro, gets
     `figma-gap(64px, trim(16px, 1.4), trim(32px, 1))` above it (`#introduction > p + section`).
     Each later section follows a row of cards, a box, so `#introduction section + section` gets
     `figma-gap(64px, 0, trim(32px, 1))`.
   - `#introduction .striped + p`: `figma-gap(24px, 0, trim(16px, 1.4))` above it.
   - `#methodology p:last-child`: `margin-bottom: figma-gap(0, trim(16px, 1.4))`, so that its
     negative margin and the page buttons' 80px collapse into the design's 80px from the baseline.
   - Drop the `highlighted` class from the intro paragraph in `Home.jsx`.
5. In `tests/playwright/specs/links.spec.js`, take the sample body link from `#methodology`, which
   is body text in the design, not from the first link in `main`, which becomes a card title in
   Milestone 2.
6. `AGENTS.md` and `CONTRIBUTING.md` list `.highlighted` among the site's class names, in the "Not
   BEM" paragraph. Take it out of both lists.

Proof: add to `home.spec.js` a test at 1280px that each section's heading is an `h2` with the
32px heading style (`font-size` 32px, a 2px solid `rgb(232, 232, 232)` bottom border) and no
purple background. It fails before this milestone. Measure at 1440px and 393px: the intro's
capitals 80px below the header, 64px from its last baseline to Purpose's capitals, 24px from each
rule to the capitals of the sentence below it, and 80px from Methodology's last baseline to the
page buttons. Compare User Activity, Usage Behavior and Hardware with a worktree of `b18a065` at
1440px and 393px: they must be pixel-identical, since the `.striped` rule only moved. Run
`npm run lint`, `npm run test:jest` and `npm run test:playwright:recorded`.

### Milestone 2: the Purpose and Content cards

At the end of this milestone, Empowerment and Transparency are grey cards with globes, and the three
dashboards are grey cards with arrows that open their dashboard when clicked anywhere. On a phone
the cards are in one column.

1. Save the globe, unchanged, to `src/components/views/img/icons/globe-24.svg`, the name Figma
   gives it. Download it into a new empty directory first, then copy it in. Its root has
   `width="32"` and `height="32"`.
2. In `Home.jsx`, replace each `dl` with `ul.cards`, and each entry with an `li` holding an `h3` and
   a `p`. Give the Purpose list the class `purpose-cards` and the Content list `dashboard-cards`.
   In the Content cards, the `h3` holds the `Link`. The words don't change.
3. In `Home.styl`, delete the old `.explanations` and `#content dl` rules and the media block for
   them, and style the cards with the values in `Context and Orientation` and the arithmetic in
   `Artifacts and Notes`:
   - `.cards`: no list style, margin `figma-gap(24px, trim(16px, 1.4))` above, padding 0, a grid
     of one column with a 16px gap.
   - `.cards li`: `$grey-2`, 24px corners, padding 24px 24px 32px, `display: flex`,
     `flex-direction: column`, `position: relative`.
   - `.cards h3`: `text-title-xs()`, `$black-4`, margin 0, and `figma-gap(0, 0, trim(24px, 1.1))`
     above it, since the padding runs to its capitals.
   - `.cards p`: margin `figma-gap(16px, trim(24px, 1.1), trim(16px, 1.4))` above and
     `figma-gap(0, trim(16px, 1.4))` below.
   - `.purpose-cards li::before`: the globe, 32px square, as a background, with the title
     `figma-gap(24px, 0, trim(24px, 1.1))` below it.
   - `.dashboard-cards li::after`: the arrow box, 40px square, white, 8px corners, with
     `forward-24.svg` as a 20px background in its middle, `align-self: flex-end` and
     `margin-top: auto`. One card below another, the sentence's bottom margin is
     `figma-gap(24px, trim(16px, 1.4))` instead, for the phone frame's 24px.
   - `.dashboard-cards a`: the title's colour and weight, not the link's. Its `::after` is
     `position: absolute`, `inset: 0`, with the card's 24px corners, so that the whole card is the
     link. On `:focus-visible`, the link's own outline goes and the `::after` gets the site's 2px
     `$link-color-hover` outline, 2px out.
   - From 768px, in a media query defined at the top of `Home.styl` with a comment on why it isn't
     `$base-tablet`: `.purpose-cards` has two equal columns and `.dashboard-cards` three.
4. Check that `#content` and `.explanations` aren't used anywhere else (`grep -rn` in `src` and
   `tests`), and that the old `$accent-color` and `$border-style` variables are gone.

Proof: add to `home.spec.js`:

- Each Content card's link is named after its dashboard and goes to it. Clicking the card's
  sentence, not its title, also goes to it.
- Tab moves from one Content card's link to the next, three stops in all, and a focused link's
  `::after` has a solid outline.
- At 1280px the two Purpose cards are side by side and the three Content cards are in one row of
  equal heights. At 375px every card is as wide as the column, one below another.
- The Purpose cards have the globe: each `li::before`'s `background-image` names `globe-24`.

They fail before this milestone and pass after. Measure the cards at 1440px against Figma: Purpose
cards 459px wide and 222px tall (Transparency's four lines set the height), Content cards 300.67px
wide and 184px tall, each within 1px. At 393px, measure the 24px gap above each arrow. Run `npm run lint`, `npm run test:jest` and
`npm run test:playwright:recorded`.

### Milestone 3: check against Figma, full validation, and the retrospective

1. Take screenshots of <http://localhost:3000/> at 1440×900 and 393×852. Compare them with
   `get_screenshot` of `123753:164533` and `123845:173639`, apart from the decided differences:
   Methodology's links, and the phone's Content cards. Check where the boxes are against
   `get_metadata`, not by eye. Look at 550px, 768px and 1024px too.
2. Compare User Activity, Usage Behavior, Hardware, Contact and Not Found with a worktree of
   `b18a065` at 1440px and 393px. They must be pixel-identical.
3. Run the full validation below and record the results in `Progress`.
4. Write `Outcomes & Retrospective`.

## Concrete Steps

Work in the repository root, `/Users/shobson/Sites/ensemble` on the author's machine. `npm start`
recompiles the Stylus as it changes. Otherwise, after editing Stylus, run:

    npm run build:css

To look at the page, start the dev server:

    npx vite --port 3000 --strictPort

If port 3000 is taken by a server you didn't start, use another port. Stop only a server you
started.

To check one spec while working:

    npx playwright test --project=chromium home.spec.js

Expected result: every test passes, ending with a line like

    9 passed (3.0s)

The Plausible spec, `fixtures/measure.spec.js`, fails on a dev server that wasn't started with
`VITE_PLAUSIBLE_SCRIPT_URL`. To run the whole recorded suite with it passing, start a server on
another port with that variable set and point Playwright at it:

    VITE_PLAUSIBLE_SCRIPT_URL=https://pa.firefox.com/js/pa-test.js npx vite --port 3019 --strictPort
    PLAYWRIGHT_BASE_URL=http://localhost:3019 npm run test:playwright:recorded

Four `footer.spec.js` tests skip whenever `PLAYWRIGHT_BASE_URL` is set. They run on the default
server.

To compare a page before and after, check out the earlier commit in a worktree, link its
`node_modules` to the repository's, compile its Stylus and serve it on another port:

    git worktree add --detach /tmp/home-base b18a065
    ln -s "$PWD/node_modules" /tmp/home-base/node_modules
    (cd /tmp/home-base && npm run build:css && npx vite --port 3018 --strictPort)
    node ~/Sites/compare/scripts/compare.js --a http://localhost:3018 --b http://localhost:3000 /dashboard/hardware --viewport 1440x900,393x852

Afterwards, stop that server, delete the `node_modules` link, and run
`git worktree remove --force /tmp/home-base`.

## Validation and Acceptance

The work is done when all of these hold:

1. `npm run lint` reports no errors and no stylint warnings.
2. `npm run test:jest` passes every file.
3. `npm run test:playwright:recorded` passes every spec against a server started with
   `VITE_PLAUSIBLE_SCRIPT_URL`, apart from the four skipped `footer.spec.js` tests, which pass on
   the default server.
4. `npm run test:playwright:live` passes, or fails only because the weekly data changed. Say which.
5. `npm run build` succeeds.
6. At 1440px, <http://localhost:3000/> matches Figma frame `123753:164533` in colours, type,
   spacing and layout, apart from the decisions above. At 393px it matches `123845:173639` in the
   same way.
7. Between 375px and 2560px the cards never overflow the column, and the page never scrolls
   sideways. Below 768px the cards are one column. From 768px the Purpose cards are two in a row
   and the Content cards three, each row of equal height.
8. A click anywhere on a Content card opens its dashboard. Each Content card is one Tab stop, with
   the focus ring round the whole card, and a screen reader names its link after the dashboard.
9. The headings are, in order: `h2` Purpose, `h3` Empowerment, `h3` Transparency, `h2` Content,
   `h3` User Activity, `h3` Usage Behavior, `h3` Hardware Across the Web, `h2` Methodology.
10. User Activity, Usage Behavior, Hardware, Contact and Not Found look as they did at `b18a065`,
    at 1440px and 393px.

## Idempotence and Recovery

Every step edits source files or reruns commands, and can be repeated. `npm run build:css` rewrites
the gitignored compiled CSS. Download Figma assets into a fresh `mktemp -d` directory, then copy
them into the project. Never run a tool from inside the download directory. Remove a comparison
worktree with `git worktree remove --force` only after deleting its `node_modules` link, so that the
repository's own `node_modules` is untouched.

## Artifacts and Notes

The spacing values above, worked out by `figma-gap()` with the `trim()` of each style.
`trim(16px, 1.4)` is 5.68, `trim(24px, 1.1)` is 4.92 and `trim(32px, 1)` is 4.96.

    main's padding to the intro's capitals     figma-gap(0, 0, trim(16px, 1.4))                 -5.68px
    intro to the first section's heading       figma-gap(64px, trim(16px, 1.4), trim(32px, 1))  53.36px
    rule to the section's first sentence       figma-gap(24px, 0, trim(16px, 1.4))              18.32px
    first sentence to the cards                figma-gap(24px, trim(16px, 1.4))                 18.32px
    cards to the next section's heading        figma-gap(64px, 0, trim(32px, 1))                59.04px
    card padding to a title's capitals         figma-gap(0, 0, trim(24px, 1.1))                 -4.92px
    globe to the title                         figma-gap(24px, 0, trim(24px, 1.1))              19.08px
    title to the sentence                      figma-gap(16px, trim(24px, 1.1), trim(16px, 1.4)) 5.4px
    sentence to the card's bottom padding      figma-gap(0, trim(16px, 1.4))                    -5.68px
    sentence to the arrow, one card per row    figma-gap(24px, trim(16px, 1.4))                 18.32px
    Methodology's last line to the buttons     80px less trim(16px, 1.4), by collapsing margins 74.32px

## Interfaces and Dependencies

`src/components/views/Home.jsx` keeps its `Helmet` block, its description and every word of its
text. It renders:

    article#introduction
      p                                   the description
      section#purpose
        h2.striped > span                 "Purpose", through StripedHeader
        p                                 "The purpose of this report is twofold:"
        ul.cards.purpose-cards
          li > h3 + p                     Empowerment, Transparency
      section#content
        h2.striped > span                 "Content"
        p                                 "The report is split into three sections:"
        ul.cards.dashboard-cards
          li > (h3 > Link) + p            User Activity, Usage Behavior, Hardware Across the Web
      section#methodology
        h2.striped > span                 "Methodology"
        p, p                              with their links, unchanged

The globe and the arrow are CSS backgrounds on `::before` and `::after`, so they aren't in the
accessibility tree. The new file is `src/components/views/img/icons/globe-24.svg`. Add no
dependency.
