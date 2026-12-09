/**
 * Sites and articles to study, not to install or copy from. Shown on
 * /references; CLAUDE.base.md points agents here.
 *
 * When the user shares a new reference, add it here without being asked.
 * Open the link and read it first, so the description and tags come from
 * what's actually there, not from the name. Then tag it (reuse existing tags before inventing one; Capital Case, short),
 * pick its kind, set `added` to today, and fill `usedIn` once something in
 * the system is built from it.
 */
export type ReferenceKind = "Site" | "Tool" | "Article" | "Library"

export type Reference = {
  name: string
  url: string
  kind: ReferenceKind
  /** What to study it for. */
  for: string
  tags: string[]
  /** ISO date it was added. */
  added: string
  /** What in the system was built from it. A leading "/" links to that page. */
  usedIn?: string[]
  /** A caveat, such as a licence that bars copying. */
  note?: string
}

export const REFERENCES: Reference[] = [
  {
    name: "fglibs",
    url: "https://fglibs.com/",
    kind: "Site",
    for: "Finding an animation or UI-effect library by describing how an interaction should feel",
    tags: ["Motion", "Effects", "Directory"],
    added: "2026-12-06",
    note: "A curated directory of libraries, components and skills; also connects over MCP",
  },
  {
    name: "Beautiful UI",
    url: "https://www.beautifului.dev/",
    kind: "Library",
    for: "Component patterns for AI agent interfaces: thinking states, streaming text, approval cards, tool chips, prompt bars",
    tags: ["Components", "AI interfaces"],
    added: "2026-12-04",
    note: "Says copy-paste and MIT; the licence page itself wasn't checked",
  },
  {
    name: "libraries.dev",
    url: "https://libraries.dev/",
    kind: "Library",
    for: "Animated effects for AI products: border beam, thinking orbs, gooey, voice rings, liquid metal",
    tags: ["Motion", "Effects", "AI interfaces"],
    added: "2026-12-04",
    note: "Core libraries are MIT on npm; a paid Pro plan adds a customization studio",
  },
  {
    name: "Board UI",
    url: "https://www.boardui.com/components",
    kind: "Library",
    for: "Components, blocks, charts and dashboard templates translated from Figma to React and Tailwind",
    tags: ["Components", "Charts", "Dashboards"],
    added: "2026-12-04",
    note: "Many items are Pro (paid); no licence stated",
  },
  {
    name: "transitions.dev",
    url: "https://transitions.dev/",
    kind: "Site",
    for: "UI transitions to watch and rebuild",
    tags: ["Motion", "Transitions"],
    added: "2026-11-30",
    usedIn: ["NumberPop", "/demos"],
    note: "Licence bars redistribution: watch and rebuild, never paste its CSS or timings",
  },
  {
    name: "Shadow Lab",
    url: "https://shadowlab.mocarski.design/",
    kind: "Tool",
    for: "Layered shadows: offset, blur, spread, opacity and color per layer",
    tags: ["Shadows", "Elevation"],
    added: "2026-11-28",
    usedIn: ["/shadows"],
  },
  {
    name: "Motion: web animation performance tier list",
    url: "https://motion.dev/magazine/web-animation-performance-tier-list",
    kind: "Article",
    for: "Which properties animate cheaply, and which repaint",
    tags: ["Motion", "Performance"],
    added: "2026-11-30",
    usedIn: ["Performance rules"],
  },
  {
    name: "kube.io: liquid glass in CSS and SVG",
    url: "https://kube.io/blog/liquid-glass-css-svg/",
    kind: "Article",
    for: "How refraction is built with an SVG displacement map",
    tags: ["Liquid glass", "SVG"],
    added: "2026-05-31",
    usedIn: ["/demos"],
  },
]
