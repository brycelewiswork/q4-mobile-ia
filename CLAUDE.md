# Sketch

@CLAUDE.base.md

The shared Project-Base rules are imported above from `CLAUDE.base.md`. That
file belongs to the base: `pnpm sync-base` keeps it current, so don't edit it
here. Everything below is this sketch's own and the sync never overwrites it
once you change it.

## This sketch

### Widgets and location data

One location switcher (the toolbar title menu) drives every screen. Location
records live in `src/data/locations.ts`; the selection is `useLocationStore`.
**Whenever a new widget is added, add its dummy data to EVERY location in
`locations.ts` and read it through `useLocation()`** — never hardcode widget
content — so switching locations visibly changes the widget.

### Employees and the Inbox

Employees get no Assistant at all. Their Inbox has the same layout, no chips, and only their own notifications
(trades, cover invites, open shifts, time off, schedule, tasks, shout outs, payday) plus their own requests.

Inbox content lives in `src/data/notifications.ts`, from Taylor's two sources in pioneerworks/design-playground:
real notification copy from `prototypes/2026-10-19-notification-settings-audit/src/data/copy.json` (each entry cites
its key), and the manager's agentic items from `prototypes/2026-11-13-notification-archive/src/data.ts`. Agentic
notes carry `agentic: true`. The **Assistant** switch beside the phone (`useAssistantStore`, on by default) is the
present/future toggle for managers: off drops agentic notes, the Assistant chip, the Ask field, Home's For You ideas
and the Assistant button. Don't invent notification types; add from those sources.

## Lessons

When something goes wrong in this sketch and gets fixed, add a one-line lesson
here so it doesn't happen again. If the lesson is about the shared system (a
token, a component, a convention) rather than this sketch, it belongs in
Project-Base's `_template/CLAUDE.base.md`, so every sketch gets it on the next
sync.

- When porting a screen from another sketch, keep its navigation: a page that
  was pushed on its own (the Schedule timeline, opened from Home's Shifts card)
  stays its own `FullPage`, not a view folded into an existing tab.
- Type is Plus Jakarta Sans everywhere on iOS: it's set once (`--font-sans` in
  `sketch.css`, `IOS_FONT` in `IosFrame.tsx`). Don't give a component its own
  font stack.
- People review this prototype with a mouse: a sideways row of cards uses
  `<Carousel>` (`components/ios/Carousel.tsx`, on Blossom Carousel), which
  click-and-drags as well as wheel/touch scrolls. Don't hand-roll an
  `overflow-x-auto` row.
- A scroller clips on both axes, so shadowed cards in it need room for the
  shadow (`Carousel`'s `shadowRoom`), given back with negative margins and kept
  click-through so it doesn't swallow taps above or below.
- Size `shadowRoom` from the shadow itself, not by eye: `LiquidGlass`'s is
  0 8px 32px, so it needs 24 above and 40 below (the defaults). Shrinking it
  to fit a tight row clipped the Inbox chips.
- Figma insets are measured from the screen edge, but `FullPage` content
  already has 16px sides: add the difference (28 → `px-3`), don't negate it.
  A `-mx-3` put the chat composer 4px from the edge instead of 28.
- Phone colors come from the `--ios-*` tokens in `sketch.css` (`text-(--ios-label)`,
  `bg-(--ios-card)`), which carry their own dark values. Never a new literal hex
  class or an inline `style` color: `ios-dark.css` only flips the literals it
  lists, so the Inbox, chat, A2UI cards and every `FullPage` stayed light in
  dark mode. Add a token (light and dark) when a new color is needed.
- The source of those tokens is Designbase's Figma "Color - Mobile" collection
  (iOS Light / iOS Dark modes), mirrored as `--db-*` in `designbase-mobile.css`.
  Pick by role (`--db-label-secondary`, `--db-bg-grouped-secondary`,
  `--db-fill-tertiary`, …), not by nearest hex. Designbase tints (green-50 etc.)
  don't darken in iOS Dark, so never use them as soft backgrounds.
- (shared) Tailwind v4 reads `shadow-(--var)` as a shadow color, so a full
  shadow in a variable does nothing; use `[box-shadow:var(--var)]`.
- A toggle's icon shows its state: the Earnings eye button swaps eye-off ↔
  eye through `MorphIcon` when the amount hides. Don't leave one static icon
  and rely on `aria-pressed` alone. (shared)
- Every data card ends with one short sentence under its main numbers that
  digests them: the takeaway the numbers don't show (where the rush is, what
  changes next), never a restatement of figures already on the card. Below a
  hairline divider, 14/20 medium in the secondary label color, built from the
  card's own data so it changes with it. (shared)
- On the schedule timeline, color means "on now or still to come": a shift
  that's over is grey whatever the role-color setting, focused or not, and
  every derived shade (breaks, blocks, markers) comes from the shift's own
  current color, never a fixed brand or role color.
- Every home section title uses `HomeSectionTitle` (`components/ios/list.tsx`,
  the Updates header: 19pt semibold, label token). Don't hand-roll a title or
  reach for the grey 17pt list `SectionHeader` on a home; that one is for
  grouped-list pages.
- The stage behind the device stays neutral grey (no brand tint) and always
  darker at the bottom than the top. A moving or random backdrop (the
  StageBackdrop mesh) can't promise that on its own: keep the bottom wash
  strong enough to win in the worst case, and measure top vs bottom after any
  change.
- A sideways row of cards uses the shared `@/components/ios/Carousel` (Blossom
  + scroll-snap), wrapped if needed (My Shift's `MyShiftCarousel`), never a new
  scroller. Cards in it must snap to the column.
- (shared) Blossom measures snap points with `getBoundingClientRect` but scrolls
  in layout px, so inside the scaled phone frame its drags landed between cards.
  `patches/@blossom-carousel__core.patch` divides out the scale; keep it when
  upgrading Blossom, and clear `node_modules/.vite` after changing a patch.
- `ios-dark.css` flips `text-black` and `bg-white` in dark mode. My Shift is
  always dark and draws black on its own white fills, so `.ios-force-dark` opts
  back out there; any other always-dark surface needs the same opt-out.
- Zustand selectors must return a stable object: `s.byLocation[id] ?? seed()`
  with a fresh seed each read looped React until it crashed. Cache the seed.
- (shared) `mix-blend-mode` on anything inside `<LiquidGlass>` switches off the
  glass's `backdrop-filter` (it goes clear) unless an `isolate` ancestor sits
  between them. ContextMenu looked fine mid-fade (opacity isolated the labels)
  and broke the moment it settled. Put `isolate` on the wrapper of blended
  labels. Check glass with the Browser pane visible: hidden, it shows stale frames.
- (shared) Don't shape a `backdrop-filter` element with `clip-path` on the scaled phone stage: after a repaint Chromium drops the clip and the glass becomes a square box. Shape it with `border-radius` or a CSS `mask-image` (an SVG data URL of the path). Fade glass by putting opacity on the glass element itself, never on a wrapper. Check after a fresh load *and* after a scroll: the two can paint differently.
- `feComposite operator="out"` with `SourceAlpha` drew a full box for TipPopover's shadow. To draw a shadow only outside the shape, blur the path inside a `<g>` whose `<mask>` is a white rect with the shape cut out in black.
- A card's title text sits 16pt from its top and left edges on every Home card. To give a card's content more room, pad that content, never the title row. A `leading-7` title inside `p-4` lands 4pt low, so cards using it take `pt-3`. Measure the title's text box against its card's, not the element's.
- A data card's headline (under the title, beside the mini chart) is the bare
  figure only: no label, no status pill, no key. Interpretation ("under target",
  "last week") belongs in the summary sentence; a labelled, pilled headline read
  as busy and oversized.
- A Home data card works from today's data, never a history a new customer
  wouldn't have yet (an 8-week chart was "too much to ask"). A rate over a
  stretch (labor %) is its totals divided (all labor ÷ all sales), never an
  average of the daily or weekly percents.
- Secondary text is one color everywhere: `text-(--db-label-secondary)`, Figma's
  `content/labels/label-secondary`. Not `--db-label-vibrant-secondary` or
  `-vibrant-quaternary` (solid grays that aren't in the designs). Tertiary stays
  `--db-label-tertiary`; placeholders and disabled text keep their own.
- The prototype loads clocked out at every location (`seedClock` and myshift's `seed`); clocking in is the user's move, never a seeded default.
- A section without card backgrounds (dividers only) insets its content 16px, to line up with the content inside cards, not with the cards' edges.
- Assistant ideas match who's looking: the multi-location home gets its own
  list (`MULTI_ASSISTANT_IDEAS`), where every idea names the stores it touches
  or works across all of them. Never show a single store's idea there unlabeled.
- A Home section that is a single card carries its title inside the card, at
  the top left (`CARD_TITLE`, as Task Manager, Manager Log and Events do), not
  as a `HomeSectionTitle` above it. The section title is for a group of cards.
- Never retune Designbase's existing color ramps (`--db-<hue>-<step>`). When something needs colors they don't have, add new scales beside them (as `viz-colors.css` did) and leave the originals as they are.
- Chart and data colors come from `src/viz-colors.css`, never a hex in a component: `--viz-series-N` (plus `-tint` / `-ink`) for anything with several series, assigned to the entity and never by rank (roles through `roleColor`/`roleTint`/`roleInk`, locations through `chartColor`), and `--viz-<widget>` for a single-series widget. Good / over / bad stay on the status tokens (`--ios-good`, `--ios-peach`, `--ios-bad`). Re-run the dataviz skill's validator after changing a slot.
- Text type comes from the `type-*` classes in `src/designbase-type.css` (Designbase Typography (Next), iOS mode, static weights). Don't hand-set font size, weight or tracking where a Next style fits. Apple sizes map by role: 34 Display Small, 28 Headline Medium, 22 Headline Small, 20 Title Large, 17 Body Large (semibold: Emphasized), 15 Body Medium (semibold: Title Small), 13 Body Small, 12 Label Medium, 11 Label Small. The classes sit in `@layer components`, so a `font-*` beside one still overrides its weight. Avatar initials, emoji and the status bar keep hand-set sizes.
- (shared) `sketch.css` is imported from `main.tsx`, outside Tailwind's entry, so `@utility` there never compiles. Write custom utilities as plain classes inside `@layer utilities { … }`.
- (shared) Before redesigning a chart, ask what question its reader brings and
  what answers it at a glance, not how to redraw the same fields. The location
  chart plotted raw sales and labor dollars; a manager actually asks "is this
  week on pace?" and "is labor in line for it?".
- (shared) For a redesign or anything open-ended, show the plan and wait for a
  go-ahead before editing files.
- (shared) Color has to say something on the screen it's on. An entity's identity
  hue (a location's color) only helps where several entities share a view; on a
  single location's page or card, color the metric instead (one `--viz-<metric>`
  everywhere, e.g. `--viz-sales`, `--viz-labor`). Don't go neutral gray: a gray
  bar reads as disabled.
- (shared) Match cuts: when the two ends of a matched piece aren't the same type (size, weight), cross-fade them while
  they fly together instead of swapping at the end; a scaled copy never lines up to the pixel and the swap reads as
  jitter. Everything unmatched in a container transform scales with the shape too, and nothing that holds a match
  target may be transformed while targets are measured.
- A page that grows out of a card (ExpandSurface) follows the location page's recipe:
  - pass the card's own look as `clone`, built from the same body component with its `data-match` attributes left off;
  - put the gradient in `backdrop`, never inside the scroller;
  - mark the top `data-stagger` and the sections below `data-stagger-children`;
  - give each flying piece's page version a line height in the card's proportion, so it scales into place exactly. My Shifts and LocationView both do this.
- A ContextMenu inside a FullPage needs `<OverlayRoot.Provider value={screen}>` around the page content. Without it the menu portals into Home's layer (z 20), under the page (z 30), and can't be seen.
  - Check menus with a real tap and a screenshot. A script `.click()` on the menu item passes even when the menu is invisible.
- Hairlines use `--db-divider-non-opaque` directly, never an alias like `--ios-divider`. Each surface sets that token (sketch.css): stronger on the gray page, lighter on white cards.
  - An alias is resolved once, on the screen, so it stays the gray value even inside a white card.
  - A new surface painted some other way (inline style) needs `data-surface="gray" | "card"`.
- Prototype-only controls (remix, add cards, toggles that show off states) go in `StageSideControls` beside the phone, never inside the phone UI. A reviewer's meta switch isn't part of the product.
- A list row gets a trailing button only for something done right there (Fix, Submit, Approve). Anything to look over (Review, View) has no button: tapping the row opens it.
- (shared) Glass on a white surface is invisible: its fills are white. Give it a soft shadow on a sibling span behind it, not a filter on a parent, which would blind the glass's backdrop.
- The side panel's Reset restores state in place and never navigates. Dismissed, done or toggled state goes in a store listed in `useResetStore`, or in a component through `useResetState`, never a plain `useState`.
- (shared) A layer slid offscreen with a transform still takes taps across its layout box. Make its wrapper `pointer-events-none` and only the visible part `pointer-events-auto`. Test a tap with a real click, never `el.focus()` from a script, which bypasses whatever is on top.
- Chat fields rest on the safe area (`bottom: var(--safe-bottom)`), level with the tab bar. Send shows only once the field is focused or has text. Tapping a field raises the keyboard under that same field; it never swaps to another page's field.
- (shared) Liquid Glass surfaces are built from the Figma component's own layer stack, read through `use_figma` (each layer's fills, opacity, blend mode, and every effect: GLASS params, inner and drop shadows), and reproduced layer for layer with the blends mapped (linear burn → `mix-blend-multiply`, linear dodge → `mix-blend-plus-lighter`). Never reach for a `mode` preset and nudge it toward a screenshot.
- (shared) A CSS blend can't see a `backdrop-filter`'s output, whether it sits inside the glass or beside it: it blends with an empty group, so Figma's luminosity, linear dodge, lighten and darken fills drew as flat gray. Run flat-color fills as exact color math in an SVG filter chained after the refraction (`backdrop-filter: … url(#fills)`). Draw a linear burn by gray g as black at alpha 1 − g. Check the math against pixels sampled from the Figma render.
- App glass goes through `IosGlass` (`size` small/medium/large/clear, from Figma set 59223:6878), not `<LiquidGlass mode>`. Glass sitting in the page (Home cards, action pills) takes `lift="rest"`. Medium's floating 0 8 48 at 25% shadow is for menus and popovers, and under in-page cards it reads as a gray halo.
- Toolbar status dots (inbox unread, clocked-in) all go through `ToolbarBadge` in `Home.tsx`: one 8pt dot, no outline ring. Change the badge there, not at each icon, so they never drift apart.
- Charts sit on the page, not in a card, with a labeled y-axis and recessive gridlines. The one-line summary (the peak, or the hovered value) goes under the graph, never between the title and the bars. Bars take a 4pt top radius, not pills. The y-axis sits on the right; gridlines stay faint (divider at half strength).
- Data card figures: only the digits carry the figure's color and size. $, k/M, %, and units go secondary at 0.75em through `<Figure>` in DataCard.tsx; DataCard wraps string/number row values itself, headlines wrap theirs by hand.
- A data card's corner chart is its subpage's hero chart in small. When the page's hero changes, change the card's chart in the same edit.
- No sparkle icons, and no generic stand-ins either: an icon says what its own content is about (a hire gets a person-plus, a pay change gets money, a cleaning cheer a spray bottle). Pick per item, not one icon for a whole category.
- Purple (brand) means tappable. A label that isn't a link gets gray or another hue (the For You eyebrows use peach-700, 5.2:1 on their card), never purple.
- People are drawn with `<Avatar>` (the hashed gradient) everywhere, My Shift and Messages included. No stock photos (`/phone/mate-*.jpg`); only the signed-in person keeps `/phone/avatar.jpg`.
- Dates come from `DEMO_TODAY` (Wednesday, Oct 14), never `new Date()`: the real date made the clock-in heading read "Friday" on a real Friday while Home said Wednesday.
- Cash Out is a real Homebase product: name it "Cash Out" everywhere (buttons, rows), never "Get Cash". A product someone already reaches from a button gets no "Get more" upsell card.
- Change only what was asked. When a change leaves something without its place (removing a title that held a button), keep that thing where it was and ask before moving it: Clear went to the bottom of the Inbox stack unasked.
- A Home heading is about the business, never a count of things to review or tasks left. The title is a true, short headline and sets the product's tone: forward-looking and slightly optimistic, about what has gone well or is coming up (sales ahead, a new hire starting, payroll ready), never what's behind or going wrong ("Sales are a little behind", "Overtime is creeping up"). Nothing routine ("Everyone showed up on time") and nothing we can't know (a slow afternoon ahead). The subtitle adds detail to the title. The words are placeholder, so keep them plain.
- In a Home header subtitle, primary (black) text means tappable, the same rule as purple. A `strong` part that isn't a link renders in the subtitle's own gray: the employee's "off at 2 pm" read as a link it wasn't.
- Contrast: design for the look first, the way iOS does (white on 500-level fills is fine, like systemBlue at 4:1). Don't darken a color just to clear 4.5:1. Where a pair falls short, add the stronger version behind `contrast-more:` (iOS Increase Contrast) instead: the increased-contrast mode is where accessibility gets met.
- The employee persona works at one location. Their own shifts (Shifts card, My Shifts) scope to that location, so no location colors or legend; those appear only for someone who works at several.
- Half sheets open at the default half height (459pt), the same every time; don't size one to its content. A sheet's title sits level with its close button, at title-large, not a big headline below it.
- "Today" data follows the clock: the date comes from `DEMO_TODAY`, but the time of day comes from `useNowHours`. Sales for today stop at the current hour and the hours after it are projected (`salesPeriod(loc, "day", now)`), never a whole day shown as already done.
