# Project-Base rules

This sketch was spawned from [Project-Base](../Project-Base/), a scaffold for
high-fidelity React sketches. These are the shared rules every sketch follows.
For the design intent behind them (personality, references, anti-patterns), read
[DESIGN.md](DESIGN.md).

This file belongs to the base. `pnpm sync-base` keeps it current, so don't edit
it in a sketch: put sketch notes and lessons in the sketch's own `CLAUDE.md`.

## How a sketch is put together

A sketch is a full, self-contained copy of the template. It builds and runs on
its own, and `pnpm sync-base` brings in template upgrades on request (see
[Syncing with the base](#syncing-with-the-base)). That only works if base files
stay untouched, so every file is one of two kinds:

- **Sketch files** — yours to change. The sync never overwrites them once edited.
  - `src/pages/Home.tsx` and any page you add
  - `src/sketch-routes.tsx` — your routes, and `SHOW_SKETCH_NAV`
  - `src/sketch.css` — token overrides (`:root { --font-sans: … }`), extra CSS imports, global styles
  - `src/sketch.config.ts` — switches for the dev overlays (agentation, Perf HUD)
  - `vite.sketch.ts` — extra Vite plugins and config
  - `CLAUDE.md`, `README.md`, and any file the template doesn't have
- **Base files** — everything else (`routes.tsx`, `main.tsx`, `index.css`,
  `vite.config.ts`, `components/ui/*`, `lib/*`, the system pages, …). Change one
  only when the change is about the system itself and the user asked for it. A
  sketch that edits a base file stops receiving that file's upgrades.

If a sketch needs something a base file doesn't allow, add it through the sketch
files above. If that's impossible, the fix belongs in Project-Base, so say so.

## Working rules

### Use the system; don't fork it

- **Build with the core components.** Before writing any control or surface,
  check `src/components/ui/` (and `/inputs`). If the closest component can't do
  what's needed, extend that component with an opt-in prop that leaves existing
  uses unchanged, then use it. Never hand-build a parallel slider, toggle,
  picker or card: each one-off drifts from the system and misses its fixes.
  That includes previews and examples: show the real Button, not a pill styled
  to look like one.
- **When nothing in the core set fits, add a core component**
  (`src/components/ui/`, shown on `/inputs`), not a one-off in a page. Don't
  swap the interaction a reference uses for a different one just because the
  system has something nearby; if you think another control is better, say so
  and ask.
- **Don't invent design choices.** Presets, palettes, names and defaults come
  from the design system's tokens or the library's own defaults. If a choice
  isn't covered, ask, or label it a placeholder; don't present a guess as the
  system's.
- **Mirroring a reference means its behavior, checked.** Find out what the
  reference actually does before copying it (a demo can show an effect its
  copied code doesn't produce), and say where ours differs.

### Build only what was asked

- Build the thing requested and nothing around it: no extra views, dashboards,
  charts, settings or "while I was here" features.
- Every element earns its place. Fewer elements beat more. No decorative icons.
  Plain badges over colorful ones.
- Interface copy is minimal and written for the person using it. Cut captions
  that restate a label, hints nobody needs, and notes that read like the
  builder talking to themselves. Don't set interface text in all caps.
- Default layout is a single centered column. No sidebars, split panels or
  tab-heavy layouts unless asked.

### Interaction

- **Mobile first.** Everything works at 375px wide. Tap targets are at least
  44×44px (pad the hit area if the visual is smaller). No horizontal scroll;
  code blocks wrap.
- **Nothing is hover-only.** Every hover affordance has a visible touch or
  keyboard equivalent.
- **Nothing pops in.** A row, section or panel the user adds or removes animates
  its height open and closed, so the page never jumps. Use deceleration curves
  from `@/lib/motion` (no bouncy overshoot for layout). Then confirm the
  animation actually runs by checking computed styles or the rendered frames:
  utility classes silently do nothing when their CSS isn't loaded.
- **Tunable values go in a dialkit panel**, not scattered inputs. Panels come
  with Reset, Randomize, presets and undo for free.
- **Reduced motion** is mostly handled at the root; see
  [what it misses](#reduced-motion-know-what-the-root-misses).

### When something goes wrong

A lesson is a mistake that would happen again: a rule about how to build that
the user had to correct. Design direction for this sketch ("make it bigger",
"try blue", "cut that line") is iteration, not a lesson; just do it.

- Write a lesson in one line in the sketch's `CLAUDE.md` under **Lessons**, in
  the same turn, without asking. Mention it in a few words; don't make a
  moment of it.
- A lesson about the shared system (a token, a component, a convention) gets a
  `(shared)` tag on that line and stays in the sketch. Don't edit Project-Base,
  or ask to, in the middle of sketch work.
- When the user asks to send lessons back, move every `(shared)` line into
  Project-Base's `_template/CLAUDE.base.md` in one go, then drop the tag from
  the sketch's copy (or the line, once it's in the base).

### Building from a reference

For a video, GIF, screen recording or screenshot sequence, motion lives between
frames. Before coding, write a short study in your plan: the key frames (start,
peak, end), what moves and what stays anchored, the timing feel, and which
`SPRING.*`/`EASE.*` token each behavior maps to. For a Figma URL, read the file
through the Figma MCP, never off a screenshot.

**transitions.dev** is a reference, not a library to import: its licence bars
redistributing the transitions, and this template is public. Watch the demo,
write the study, and rebuild it with our components and motion tokens. Never
paste its CSS or timing values in. NumberPop (`@/components/ui/number-pop`) is
the first one rebuilt this way.

**Study a reference property by property.** Sample opacity, movement and blur
separately over time; a reference rarely runs them on one curve. In a swap the
outgoing element usually holds its opacity while it moves and fades only at the
end, as the incoming one fades in. Fading both on a shared curve leaves two
half-transparent elements stacked mid-swap.

## Dev server

Sketches are phone prototypes, loaded over local Wi-Fi. `pnpm dev` already
exposes a `Network:` URL (`server.host: true`).

When starting it:
1. Give the **`Network:` URL** for the phone, never `localhost`.
2. Mention once that the phone must be on the same Wi-Fi.
3. If the phone can't connect, suspect the OS firewall blocking inbound Node
   (on Windows: "Allow on Private networks"). Don't suggest turning the firewall off.

Running several sketches at once: give each a fixed port with `PORT=5174 pnpm dev`
or `PORT=5174` in `.env.local`, so phone bookmarks stay stable. Keep the port
env-driven; don't hardcode one in `vite.config.ts`.

**Preview image.** Each sketch keeps one hero screenshot at its root named
`_preview.png` — how the owner tells sketches apart in the folder. Refresh it when
a meaningful chunk of work is done and the signature view looks presentable,
at phone width (≈390×844) unless the sketch is desktop-first. One file,
overwritten; never a loading or half-built state.

## Verifying changes

Size the check by blast radius, not line count. When unsure, go one tier up.

| Tier | When | Run |
|---|---|---|
| 0 | Copy, comments, docs | `pnpm typecheck` if typed code changed |
| 1 | One component's look | `pnpm typecheck` + look at that view in the browser |
| 2 | New component, page, store, default or dependency | `pnpm typecheck && pnpm lint` + browser check; a new library also gets its `/demos` section |
| 3 | Renderer, canvas, shader, animation loop, heavy motion | Tier 2 + exercise the heaviest control while watching the Perf HUD's `worst` frame |
| 4 | Base files, dependencies, broad refactors, finishing a sketch | `pnpm check:vendored && pnpm typecheck && pnpm lint && pnpm build`, browser pass of the signature view, refresh `_preview.png` |

Never claim a visual or interaction change works from the code alone. To
confirm a control works, read the value it drives on the same element before
and after moving it; a change in how something looks can come from elsewhere.

## Syncing with the base

`pnpm sync-base` pulls the newest template from GitHub (or `--from ../Project-Base`)
and, file by file, takes the new base version only where the sketch hasn't
changed the file since it last synced. Edited files, sketch-added dependencies
and pinned versions are left alone and listed. It then installs, lints and
builds, and commits only the files it touched as one "Sync base to …" commit;
uncommitted work elsewhere in the sketch stays as it was. Use `--dry-run` to
preview.

- `.base-lock.json` records the last-synced base; never edit it.
- If the post-sync build fails, the report names the base files this sketch
  changed. Move those changes into sketch files, restore the base version, and
  sync again.
- A sketch from before the sync existed adopts it once:
  `node ../Project-Base/_template/scripts/sync-base.mjs --adopt`.
- **At session start** a hook runs `pnpm sync-base --check` and says when
  Project-Base has updates. Offer to sync before substantial work.
- **A fix to a base file made in a sketch** (say, extending a core component)
  goes back with `pnpm sync-base --promote <file>`, which copies it into
  Project-Base for the user to commit and push. Every sketch then gets it on
  its next sync.
- A sketch's `CLAUDE.base.md` can't be edited (a hook refuses): shared lessons go
  in Project-Base's copy.

## Stack and conventions

Vite 8, React 19, TypeScript 7 (strict), Tailwind v4 (config in `src/index.css`
under `@theme`; no `tailwind.config.js`), shadcn/ui on Base UI, React Router 7,
Zustand (stores in `src/store/`), motion (`motion/react`), GSAP, Sonner, pnpm.
Path alias `@/` → `src/`. Icons are Tabler (`@tabler/icons-react`); swap any
`lucide-react` import a shadcn add brings in.

`/demos` is the inventory: every installed library has a working section there,
registered in `src/pages/demos/index.ts` and built with `<DemoSection>`, added
in the same change as the `pnpm add`. Before adding a library that isn't
installed, check [the reach-for table](#not-installed-reach-for-these-first).

### Tokens: color, type, space

- **Color** comes from semantic tokens (`bg-surface`, `text-label`,
  `text-label-secondary`, `border-stroke-faint`, …), never raw values. `/colors`
  lists them all and maps the old shadcn names.
- **Type and space are fluid** (Utopia `clamp()`, engine in `src/lib/fluid.ts`).
  Use the role utilities: `p-inset-*` (padding), `gap-stack-*`/`space-y-stack-*`
  (vertical), `space-x-inline-*` (horizontal), `gap-gutter-*` (2D), and
  `text-display/heading/title/body/caption`. Don't hardcode `clamp()` or px scales.
  Raw `p-4`/`gap-2` are fine for one-off fixed values.
- **Fluid space pairs** (`py-[var(--space-s-m)]`) climb from one step on mobile
  to the next on desktop. Use them for structural whitespace (section gaps, page
  padding, grid gutters); keep single steps for component-internal spacing.
- **Control labels are fixed, not fluid**: `text-control` (14px), `-sm` (13px),
  `-xs` (12px) on buttons, selects, tabs, toggles and badges. `text-micro`
  (11px) for dense tooling labels instead of `text-[10px]`.
- **`cn()` must know every custom type utility.** tailwind-merge treats an
  unknown `text-*` as a color and drops it beside a real color. Register any new
  type utility in `src/lib/utils.ts`.
- **Write Tailwind classes out in full.** Tailwind only generates classes it
  finds literally in the source, so a class assembled at runtime
  (`` `bg-${color}` ``) silently does nothing. Theme colors are also inlined
  rather than emitted as variables, so `var(--color-…)` can be undefined at
  runtime. Map each option to its full class string instead.
- **`tabular-nums` only works if the font has tabular figures.** Inter does;
  DM Sans, an earlier default, didn't, and the setting silently did nothing.
  Before switching fonts, measure the digits with `tabular-nums` on, and show
  the user the numerals themselves: working figures can still look wrong (Satoshi's
  read as monospaced, so it was dropped). Where
  digits change in place, still give each a fixed width (`w-[1ch]
  text-center`, as NumberPop does), so a font swapped in on /typography can't
  bring the layout shift back.
- The scale is tuned per sketch on `/foundations` (shared base values),
  `/typography` and `/spacing`, then baked with **Copy CSS**. Fonts: Inter
  Variable (bundled, OFL) and DM Mono by default (`font-mono`, never a
  hardcoded mono stack); any Google font can be swapped in on `/typography`.
  Check a font's licence before bundling it: this repo is public, and many free
  fonts (Fontshare's closed-source ones, for example) forbid committing their files.

### Motion

Use the tokens in `src/lib/motion.ts` (`SPRING.*`, `SPRING_FAST.*`, `EASE.*`,
`GSAP_EASE.*`, `DURATION.*`), never inline `{ stiffness, damping }`.

#### Performance

- **Compositor first.** Loop and move with `transform` and `opacity`. To
  spin or slide a gradient, draw it once and move the layer; animating
  `background`, `background-position` or `color` repaints every frame.
- **Motion hands a full `transform` to the compositor** but runs independent
  `x`/`y`/`rotate` on the main thread. For a long or heavy loop, animate the
  whole `transform` string; `el.getAnimations()` shows whether it's on the
  compositor.
- **Decorative loops run only on screen:** gate them on `useInView`. To stop a
  Motion loop, animate to an explicit rest value with `{ duration: 0 }`;
  setting `animate` to `undefined` leaves it running.
- **Never measure layout in a MutationObserver on `style`.** Motion writes
  `style` every frame, so it becomes a forced layout per frame. Compare a
  cheap string, or let a ResizeObserver report size.

#### Reduced motion: know what the root misses

`<MotionConfig reducedMotion="user">` strips transform and layout animation from
declarative `<motion.*>`, and a `prefers-reduced-motion` block in `index.css`
stops CSS keyframes and transitions (with a 0.01ms duration, so
`animationend`/`transitionend` still fire). These four check the preference
themselves:

- Imperative `animate()` / `useAnimate`: `useReducedMotion()` and don't start ([infinite-slider](src/components/ui/infinite-slider.tsx))
- Non-transform loops (opacity, color, background position): render still ([text-shimmer](src/components/ui/text-shimmer.tsx))
- Timers that swap content: don't start them ([text-loop](src/components/ui/text-loop.tsx))
- GSAP: wrap in `gsap.matchMedia()` with a reduced branch ([demos/gsap.tsx](src/pages/demos/gsap.tsx))

### Squircles

Every component's root renders through `<Squircle as=… cornerRadius=…>` or
`useSquircle(ref, …)` from `@/components/squircle` (Lisse's path engine, 0.6
smoothing by default; `curve` picks the corner family). `SQUIRCLE_RADIUS` mirrors
the `--radius-*` tokens (`sm 6, md 8, lg 10, xl 14, 2xl 18, 3xl 22, 4xl 26`);
pills use `999`. Keep the matching `rounded-*` class too.

The squircle is a `clip-path` on the element, which removes anything painted
outside it:

- **Outlines:** `inset-ring-1`, never `border` or outset `ring-*`, and always
  with the matching `rounded-*` class. Without it the inset ring traces a square
  box and leaves artifacts at the corners. Color from `stroke` tokens.
- **Focus rings:** `focus-visible:inset-ring-2 focus-visible:inset-ring-ring`.
  An outset ring or outline disappears entirely. When the clip is on a parent,
  use `has-focus-visible:inset-ring-2` on the parent. Where an inset ring can't
  reach 3:1, put an offset `outline` on a non-clipped element instead.
- **Shadows** can't sit on the clipped element. Pass `shadow` to
  `<Squircle>`/`<Card>`: `true` (= `md`), a tier `2xs`…`2xl`, or your own
  `ShadowLayer[]`. A plate behind the element paints real box-shadow layers,
  spread included, traced to the squircle (`@/components/shadow-plate`). Use
  `<SquircleShadow>` when you can't pass the prop. A new component that needs
  elevation exposes a `shadow` prop the same way. A `buildShadow()` string
  still works but is a `drop-shadow` filter with no spread.
- **Shadow tiers** live in the `--shadow-*` lines of `index.css`, the one
  source for the `shadow` prop, `<LiquidGlass>` and Tailwind's `shadow-*`
  utilities. Tune them on `/shadows` (Shadow Lab's layer model and presets);
  Save keeps the tuning for the sketch, Copy CSS bakes it into `index.css`.
  Tailwind's `shadow-*` utilities only change once it's baked: Tailwind writes
  the values into each utility rather than reading a variable.
- **Gradient borders:** pass `gradientBorder` to any component: `true` for
  `gradient-border-plugin`'s own default, or the plugin's classes
  (`gradient-border-to-tl gradient-border-from-white-100 …`; the adjuster on
  `/demos` builds the string). `withGradientBorder(className, value)` does the
  same for your own element. The ring is a masked `::before` inside the box, so
  it survives the clip but needs the matching `rounded-*`, takes the element's
  `::before`, and replaces the `inset-ring` outline. A new component exposes the
  prop the same way.
- Don't animate `border-radius` on a squircled element.
- `backdrop-filter` can't see through a clipped or filtered parent: keep
  progressive blurs outside squircled elements.
- **Sonner is the one exception**: toasts keep native `border-radius` and
  `box-shadow`, because a per-toast shadow can't work with the clip. Don't
  squircle toasts.
- Don't use `@lisse/react`'s `<SmoothCorners>` for components: it overwrites
  `data-slot`/`data-state` and strips borders and shadows. Use it only with
  `autoEffects={false}` for a decorative surface that needs an SVG border
  (dashed, dotted, gradient).

### Adding a shadcn component

`pnpm dlx shadcn@latest add <name>`, then before using it: swap colors to our
tokens, squircle the root, swap Tabler icons in, replace hardcoded durations and
eases with motion tokens, add a `shadow` prop if it needs elevation, and add a
`/demos` section if it's genuinely new. Restyling a newly added component is
expected and doesn't count as editing a base file.

### Libraries with gotchas

- **dialkit** (forked into `src/components/dialkit`, import from
  `@/components/dialkit`): `useDialKit("Panel", { … })` generates the panel. Control
  types and when to use each: DESIGN.md → **The control catalog** and **Designing
  control panels**. Adding a control type = a store seam, a `case` in
  `components/Panel.tsx`, and a component built from `controlStyles.ts`. It's a
  floating panel at ≥768px and a bottom sheet below. Tune live, then bake values
  into motion tokens or `index.css`. A choice among a fixed set of colors is shown
  as swatches, never as a text dropdown of color names: give the `select`'s options
  a `color`.
- **Pretext** (`@chenglou/pretext`, hooks in `src/lib/pretext.ts`): measures text
  without reflow. Use it for text-driven heights (masonry, virtual lists),
  hugging bubbles (`<TightText>`), and springing to a predicted height
  (`<Accordion>`). Not for single lines or anything `line-clamp`/`text-wrap` solves.
  Pass a real font shorthand, never `system-ui`; sample font and line height
  with `pretextStyleFromElement()` instead of hardcoding.
- **vgpu** (WebGPU): the same WGSL runs in the browser and headless Node. Shaders
  live in `.wgsl` files; a `.wgsl` import is a `ShaderSource` object, not a
  string. There are no global uniforms: every binding is `set()` by name, and an
  unset one throws `VGPU-R1-BINDING-NEVER-SET`. Tear down with `loop.stop()` and
  `gpu.dispose()`, or strict mode leaks a device per remount. **`pnpm build`
  does not validate WGSL**: a broken shader builds clean and renders black.
  Run `pnpm check:shaders` after touching any `.wgsl`.
- **Liquid glass** (`<LiquidGlass>`): `backdrop-filter` refracts nothing while
  any ancestor has `opacity < 1` (or `filter`, `clip-path`, `mask`), then snaps
  in when the fade ends. Animate glass with `transform` only; to fade it, fade
  its children, not the glass; to hand off, cross-fade the other element and
  flip the glass with `visibility`. `material` only takes effect alongside `mode`;
  without `mode` it's silently ignored and the glass falls back to raw defaults.
- **`<Glass>`** (`@samasante/liquid-glass`) is the second glass. Use it over
  video or canvas (`src`/`draw`), for lenses that follow the cursor, or when
  refraction must work in Safari and Firefox. It bends only what it wraps or is
  handed via `refract`, never the live page behind it, so glass over live UI
  stays `<LiquidGlass>`. `size` alone just sizes a Chromium-only
  `backdrop-filter` box; the cross-browser in-place lens needs `size` and
  `center` together.
- **Icons that change on state morph.** When an icon swaps (copy → check,
  play ↔ pause, menu ↔ x, eye ↔ eye-off), render `<MorphIcon>` from
  `@/components/ui/morph-icon` with data from `ICON_NODES` (`@/lib/icon-nodes`);
  add a missing icon there, wrapping Tabler's `*Filled` icons in `filled()` (their
  data has no fill, so they'd morph as outlines). morphicons reads icon
  geometry, not React components. The wrapper already honors reduced motion and uses our spring.
  Static icons stay plain Tabler components.
- **kugiri** (text split for reveals): use `useSplitText(ref, options, onSplit)`
  from `@/lib/split-text`, never `splitText` on a React element directly. It
  rewrites the DOM React rendered, so the target's text must be static and the
  element keyed on anything that changes it. The hook splits after fonts load,
  re-splits on width changes and reverts on unmount; `onSplit` runs once, for the
  reveal. Animating units with `el.animate()` is imperative: gate it on
  `useReducedMotion()`.
- **Numbers that change:** NumberFlow when a value counts or rolls; NumberPop
  when a stat jumps to a new value and only the changed digits should pop.
- **slot-text** has no reduced-motion handling: gate it on `useReducedMotion()`.
  NumberFlow and Torph (`respectReducedMotion`) handle it themselves.
- **agentation** (dev-only, `Ctrl+Shift+F`): the user drops annotations on
  elements, and its MCP tools hand them to you. On "start the watch loop", call
  `agentation_watch_annotations` repeatedly; for each one acknowledge, fix, and
  `agentation_resolve` with a one-line summary, using `agentation_reply` for
  questions. Desktop only.
- **Perf HUD** (dev-only, bottom-left, `Alt+P`): `worst` is the frame to watch;
  one 60ms frame is a visible hitch even when average fps looks fine.
- **HTML in Canvas** (experimental, Chromium flag): read
  [docs/html-in-canvas.md](../../Project-Base/docs/html-in-canvas.md) first.
  Never call `drawElementImage` every frame on a page with layout activity; it
  crashes the renderer. Draw on hover or on events, and always feature-detect.

## Claude API

`@anthropic-ai/sdk` is wired up through a same-origin dev proxy
(`/api/anthropic` in `vite.config.ts`). The key lives in `.env.local`, is read
server-side only, and never gets a `VITE_` prefix. The proxy exists only under
`pnpm dev`.

```tsx
import { anthropic, CLAUDE_MODEL, streamText } from "@/lib/anthropic"
for await (const chunk of streamText("…")) setText((t) => t + chunk)
```

`CLAUDE_MODEL` is `claude-sonnet-5-5`, chosen for cost; pass
`model: "claude-opus-5-5"` per call when a sketch needs the reasoning. Stream
long outputs. `pnpm test:anthropic` checks the key.

## Rendering and performance

Pick the renderer from the output; the choice holds only while the Perf HUD stays
green at the heaviest real inputs.

| Layer | Use |
|---|---|
| Text, labels, accessible markup | DOM |
| Vectors, icons, drag handles, hit targets | SVG (visx for custom shapes) |
| Medium raster, export composites | Canvas 2D |
| Dense pixels, shaders, image processing, particles | WebGL/WebGPU: paper-shaders / use-shader-fx for preset effects, r3f + drei for scenes, vgpu when the output is the shader |

- Mix layers by meaning: a shader background doesn't justify rasterizing text.
  Editing handles are DOM/SVG overlays, excluded from exports.
- Heavy per-pixel work: evaluate WebGL/WebGPU before settling on Canvas 2D.
- Create contexts, programs, textures and big buffers once. On a control change,
  update uniforms or stable buffers, not the scene. Cache decoded media. Coalesce
  preview work to `requestAnimationFrame`, but update *during* a drag, not on
  release. Cancel stale renders on cleanup.
- **Don't fake fast by lowering quality.** No silent downsampling, lower render
  scale or toy test inputs. Fix the path, or expose the trade-off as a visible
  control. Test with realistic heavy inputs (1080p+ media, long text, max density).

## Not installed: reach for these first

Check this table before suggesting any library that isn't installed, and add a
row when you recommend one that isn't here. Installing one means adding its
`/demos` section in the same change.

| Need | Reach for |
|---|---|
| Liquid glass, hand-tuned | CSS + SVG `feDisplacementMap` per [kube.io](https://kube.io/blog/liquid-glass-css-svg/) |
| Liquid glass, drop-in | [`liquidglass`](https://github.com/ybouane/liquidglass) |
| Node / flow editors | [`@xyflow/react`](https://reactflow.dev/) |
| Resizable split panels | [`react-resizable-panels`](https://github.com/bvaughn/react-resizable-panels) |
| Automated perf budgets / e2e in CI | [`@playwright/test`](https://playwright.dev/) (not for throwaway sketches; the Perf HUD covers everyday tuning) |

## References: study, don't import

Sites and articles to learn from, not to install or copy from, live in
`src/lib/references.ts` and show on `/references`. Read one when it matches the
task, rebuild what it shows with our components and tokens, and say which one
you used. Respect each entry's note (transitions.dev's licence bars copying).
When the user shares a link like this, add an entry there without being asked.
Open the link and read it first, every time, so the description, kind and tags
come from what's on the page, not from its name; note any licence or paid tier
you find. Tag it yourself (reuse existing tags before inventing one; short, Capital
Case), pick its kind, set `added` to today, and fill `usedIn` once something is
built from it.

## System pages

`/colors` (tokens + Ramp Studio), `/foundations` (fluid base values), `/typography`,
`/spacing`, `/shadows` (elevation tiers), `/motion`, `/breakpoints`, `/grid`, `/clamp`, `/inputs` (shipping
inputs vs dialkit controls, with every control type wired), `/icons`, `/demos`,
`/references` (links to study, not install), `/changelog` (how Project-Base got here).
They always show the nav; a sketch's own pages show it only when
`SHOW_SKETCH_NAV` is `true` in `src/sketch-routes.tsx` (spawns set it `false`).
Dialkit stays hidden until a sketch calls `useDialKit`.

## Commands

```
pnpm dev              # dev server (phone-accessible)
pnpm build            # tsc -b && vite build
pnpm typecheck        # TypeScript 7, the source of truth for types
pnpm lint             # oxlint
pnpm check:vendored   # foundational-file inventory (Tier 4)
pnpm check:shaders    # validate every .wgsl on a real WebGPU device
pnpm sync-base        # bring in Project-Base upgrades (see above)
pnpm test:anthropic   # check the Claude API key
```

Lint is oxlint, with rule prefixes `typescript/*` and `react/*`. Existing
`eslint-disable-next-line` comments still work.
