import { PageShell, PageHeader } from "@/components/PageLayout"

const REPO = "https://github.com/brycelewiswork/Project-Base/commit/"

type Change = { text: string; commit?: string }
type Chapter = { dates: string; title: string; story: string; changes: Change[] }

/**
 * The story of Project-Base, newest first, reconstructed from its git history.
 * When a round of work lands, add a chapter at the top (or extend the current
 * one): a short story of why, then the changes that carried it.
 */
const CHAPTERS: Chapter[] = [
  {
    dates: "November 28",
    title: "From template to living system",
    story:
      "Until now every sketch was a one-way copy: once spawned, it never heard from the template again, so fixes and new libraries only reached sketches made afterwards. This round made the base something sketches can follow. Files are now either base-owned or sketch-owned, and a sync brings upgrades into any sketch without touching what it made its own. The squircle engine moved to Lisse, the rules were rewritten at a third of the length, and thirteen of the fourteen existing sketches were brought onto the new model. By the end of the round, a correction made in any session becomes a rule every sketch receives.",
    changes: [
      { text: "Squircles now run on Lisse (corne.rs); every component kept its API", commit: "d5406ba" },
      {
        text: "pnpm sync-base, with sketch-owned companions for the mixed files (sketch-routes, sketch.css, vite.sketch.ts, a short CLAUDE.md over shared CLAUDE.base.md)",
        commit: "8996a52",
      },
      { text: "Randomize next to Reset in every dialkit panel", commit: "8996a52" },
      { text: "Rules rewrite, with new ones for restraint, tap targets, height animation and writing lessons down", commit: "8996a52" },
      { text: "/demos gets a category rail, and every library a category", commit: "4abc1ff" },
      { text: "Sync leaves open work alone and commits only its own files", commit: "5748715" },
      { text: "sketch.config.ts for the dev-overlay switches", commit: "4a18624" },
      { text: "Gradient borders on every component, with the library's own adjuster on /demos" },
      { text: "The core Slider gains multi-handle reporting, per-handle labels, a selectable handle and custom tracks" },
      {
        text: "Lessons capture themselves: a reminder on every message, an update check at session start, a guard on the shared rules, and --promote for fixes made in sketches",
      },
      { text: "Morphicons: icons that change on state now morph, through a core MorphIcon" },
      { text: "A core AngleDial for continuous directions" },
      { text: "This changelog" },
      { text: "@samasante/liquid-glass beside our LiquidGlass on /demos: a second glass that refracts in Safari and Firefox. Both pills drag over the photo, with sliders for every effect" },
      {
        text: "A shadow system after Shadow Lab: /shadows tunes the seven elevation tiers as layered shadows, and a plate behind each squircle paints them with spread, traced to its outline",
      },
      { text: "kugiri for line, word and character reveals, through a useSplitText hook" },
      {
        text: "A pass against Motion's performance tier list: glow-effect spins on the compositor, decorative loops pause off screen, and the shadow plate no longer measures on every style write",
      },
      { text: "NumberPop, the first transition rebuilt from transitions.dev: changed digits lift away and pop in with an overshoot" },
      { text: "Inter replaces DM Sans as the system font: working tabular figures, so tabular-nums finally holds digits still (Satoshi was tried first and dropped for its numerals)" },
      { text: "Lessons calm down: design feedback isn't a lesson, and shared lessons queue in the sketch as (shared) lines until you ask to send them back, instead of a Project-Base edit each time", commit: "b6896c2" },
      { text: "/references: links to study and rebuild from, kept apart from libraries to install. A searchable, sortable table with tag chips and dates, tagged automatically as links come in", commit: "fb8573c" },
      { text: "A core Input, for one line of text with an optional leading icon", commit: "fb8573c" },
      { text: "fglibs on /references; slot-text's docs link now goes to textmotion.dev", commit: "20d02cb" },
      { text: "Every text animation lives under Text on /demos: kugiri, slot-text, Torph, NumberFlow and NumberPop", commit: "20d02cb" },
    ],
  },
  {
    dates: "October 3–4",
    title: "A quality pass, and a GPU",
    story:
      "A round about finish rather than features. Thirty-three dependencies moved forward, reduced motion became something the whole template honors, and every squircled control learned to show keyboard focus — which the clip had been quietly erasing. A full interface review followed, and fixes for what a rendered pass found. WebGPU arrived through vgpu, with a headless check so a shader can be validated before anyone looks at a black canvas. Six interaction libraries rounded it out.",
    changes: [
      { text: "vgpu: WebGPU/WGSL with a headless validation gate", commit: "03c6a3f" },
      { text: "33 dependency updates; motion 14; Claude default moves to Sonnet 5.5", commit: "aab19ab" },
      { text: "Reduced motion honored across the template", commit: "9cd5ab7" },
      { text: "Keyboard-visible nav and squircled controls", commit: "97b5844" },
      { text: "dialkit usable from the keyboard and a screen reader", commit: "4a58644" },
      { text: "Interface review: contrast, names, copy, phone layout", commit: "ba91639" },
      { text: "Fixed control type sizes and a text-micro token", commit: "2c7f841" },
      { text: "NumberFlow, Torph, slot-text, Atropos, Blossom Carousel and dnd kit", commit: "a263cf6" },
    ],
  },
  {
    dates: "July 21 – August 7",
    title: "A real token system",
    story:
      "Type and space stopped being numbers in components and became a fluid, tunable system: Utopia-style clamp scales with role-based tokens, and a type studio to set them per sketch. Color got the same treatment — an OKLCH engine that reproduces the shape of Apple's accent ramps, and a studio that exports them to CSS, Figma and design tokens. The dialkit gallery turned into an Inputs & Controls page that sets shipping inputs beside tuning controls.",
    changes: [
      { text: "Utopia-style fluid type and space tokens", commit: "9308e39" },
      { text: "The Type page becomes a type-system studio", commit: "5ad5052" },
      { text: "OKLCH ramp engine matching the Apple accent scales", commit: "9f1b933" },
      { text: "Ramp Studio on /colors, with CSS, Figma and token export", commit: "95d54b9" },
      { text: "Inputs & Controls replaces the dialkit gallery", commit: "1638866" },
    ],
  },
  {
    dates: "July 2–14",
    title: "Owning the tools",
    story:
      "dialkit was forked into the template so it could grow: eight new control types, a color overhaul and undo. The toolchain was pared down to TypeScript 7's native compiler and oxlint. The repo became ready for someone else to clone, with an agent-driven setup that installs what's missing. And a fresh sketch began launching clean, its nav hidden until it asks for one.",
    changes: [
      { text: "dialkit forked and extended: 8 control types, color overhaul, undo", commit: "da0e4ec" },
      { text: "TypeScript 7 as the only compiler; ESLint swapped for oxlint", commit: "b6841a8" },
      { text: "Public-ready, with agent-driven setup from a fresh machine", commit: "78af3d5" },
      { text: "The built-in nav becomes opt-in on the sketch surface", commit: "64298eb" },
    ],
  },
  {
    dates: "June",
    title: "Something to spawn from",
    story:
      "The scaffold turned into a template you make sketches from. pnpm shared one copy of every library across them, a spawn script arrived for the Mac, and each sketch learned to keep a preview image so a folder of them stays legible. Sketches could call Claude through a dev proxy that keeps the key off the client. Liquid glass came over from a mobile branch.",
    changes: [
      { text: "Liquid Glass component", commit: "07640e5" },
      { text: "Routes code-split with React.lazy", commit: "92fa1fa" },
      { text: "pnpm for shared, deduplicated installs across sketches", commit: "32b61a8" },
      { text: "Claude API scaffolding through a same-origin proxy", commit: "e0be4da" },
      { text: "new-project.sh for macOS and Linux", commit: "cae3bbf" },
    ],
  },
  {
    dates: "May 20–31",
    title: "A scaffold with a point of view",
    story:
      "It started as a Vite and React scaffold with opinions: Apple-style squircles on every surface, a demos page as the inventory of everything installed, shadows that survive the clip, and motion pulled into tokens. Within days it had a typography page on DM Sans, Tabler icons, Pretext for measuring text without reflow, system pages for color, icons and shaders, and a dev server you could open on a phone.",
    changes: [
      { text: "Initial scaffold", commit: "e6305fd" },
      { text: "Apple-style squircles and the /demos registry", commit: "5b31458" },
      { text: "Shadows that follow the squircle (the parent-filter pattern)", commit: "d70a30d" },
      { text: "All 32 motion-primitives components", commit: "24ed28a" },
      { text: "Unified motion tokens", commit: "2460b33" },
      { text: "Typography page and DM Sans", commit: "92d5e74" },
      { text: "Pretext, HTML in Canvas and the Accordion", commit: "11d1d73" },
      { text: "The dev server exposed over LAN for phones", commit: "1ecd70b" },
    ],
  },
]

export function Changelog() {
  return (
    <PageShell>
      <PageHeader
        title="Changelog"
        description="How Project-Base got here, newest first. Each chapter is a round of work; the links go to the commits."
      />
      <ol className="flex flex-col">
        {CHAPTERS.map((c, i) => (
          <li
            key={c.title}
            className="grid gap-stack-2xs border-stroke-faint py-stack-l first:pt-0 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-gutter-m [&:not(:first-child)]:border-t"
          >
            <p className="font-mono text-caption text-label-secondary sm:pt-1">{c.dates}</p>
            <div className="flex flex-col gap-stack-xs">
              <h2 className="text-h5 text-label">{c.title}</h2>
              <p className="max-w-prose text-body text-label-secondary">{c.story}</p>
              <ul className="flex flex-col gap-stack-3xs">
                {c.changes.map((ch) => (
                  <li key={ch.text} className="flex items-baseline gap-inline-xs text-body text-label">
                    <span aria-hidden className="text-label-tertiary">–</span>
                    <span className="min-w-0">
                      {ch.text}
                      {ch.commit ? (
                        <>
                          {" "}
                          <a
                            href={`${REPO}${ch.commit}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-caption text-label-secondary underline decoration-stroke-strong underline-offset-4 hover:text-label"
                          >
                            {ch.commit}
                          </a>
                        </>
                      ) : i === 0 ? (
                        <span className="text-caption text-label-secondary"> (this round)</span>
                      ) : null}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>
    </PageShell>
  )
}
