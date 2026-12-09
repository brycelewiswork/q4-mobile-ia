import {
  IconBookmarks,
  IconShadow,
  IconBounceRight,
  IconTypography,
  IconPalette,
  IconSpacingVertical,
  IconLayoutGrid,
  IconIcons,
  IconAdjustmentsHorizontal,
  IconClick,
  IconSparkles,
  IconColorSwatch,
  IconTag,
  IconLayoutCards,
  IconBoxMultiple,
  IconDroplet,
  IconAdjustments,
  IconGridDots,
  IconRulerMeasure,
  IconStack2,
  IconHistory,
} from "@tabler/icons-react"
import { lazy } from "react"
import { SKETCH_ROUTES } from "@/sketch-routes"

// ---------------------------------------------------------------------------
// Base-owned. This file ships with Project-Base and is updated by
// `pnpm sync-base`, so don't add sketch routes here: put them in
// `src/sketch-routes.tsx`, which the sync never touches.
// ---------------------------------------------------------------------------

// Every system page is code-split into its own chunk and only fetched when its route is visited —
// this keeps the heaviest deps (three.js in Shaders, recharts/visx in Demos and
// Motion, the motion-primitives + liquid-glass gallery) out of the initial bundle.
const lazyPage = <T extends Record<string, React.ComponentType>>(
  loader: () => Promise<T>,
  name: keyof T,
) => lazy(() => loader().then((m) => ({ default: m[name] })))

const Demos = lazyPage(() => import("@/pages/Demos"), "Demos")
const Inputs = lazyPage(() => import("@/pages/Inputs"), "Inputs")
const Colors = lazyPage(() => import("@/pages/Colors"), "Colors")
const Typography = lazyPage(() => import("@/pages/Typography"), "Typography")
const Motion = lazyPage(() => import("@/pages/Motion"), "Motion")
const Spacing = lazyPage(() => import("@/pages/Spacing"), "Spacing")
const Breakpoints = lazyPage(() => import("@/pages/Breakpoints"), "Breakpoints")
const Foundations = lazyPage(() => import("@/pages/Foundations"), "Foundations")
const Grid = lazyPage(() => import("@/pages/Grid"), "Grid")
const Clamp = lazyPage(() => import("@/pages/Clamp"), "Clamp")
const Icons = lazyPage(() => import("@/pages/Icons"), "Icons")
const Changelog = lazyPage(() => import("@/pages/Changelog"), "Changelog")
const References = lazyPage(() => import("@/pages/References"), "References")
const Shadows = lazyPage(() => import("@/pages/Shadows"), "Shadows")
const SliderPage = lazyPage(() => import("@/pages/components/SliderPage"), "SliderPage")
const ButtonPage = lazyPage(() => import("@/pages/components/ButtonPage"), "ButtonPage")
const BadgePage = lazyPage(() => import("@/pages/components/BadgePage"), "BadgePage")
const CardPage = lazyPage(() => import("@/pages/components/CardPage"), "CardPage")
const AccordionPage = lazyPage(() => import("@/pages/components/AccordionPage"), "AccordionPage")
const ShadersPage = lazyPage(() => import("@/pages/components/ShadersPage"), "ShadersPage")
const LiquidGlassPage = lazyPage(() => import("@/pages/components/LiquidGlassPage"), "LiquidGlassPage")

export type RouteIcon = React.ComponentType<{ size?: number; stroke?: number }>

export type RouteEntry = {
  path: string
  label: string
  icon: RouteIcon
  /** Omit for top-level nav; "components" places it under the Components dropdown. */
  group?: "components"
  /**
   * `true` marks this as a design-system *reference* page shipped by the
   * template (Colors, Demos, Icons, the component gallery, …). The built-in nav
   * always shows on these so they stay browsable. Routes your *sketch* owns are
   * left unmarked — they're the "sketch surface", where the nav is hidden by
   * default (see {@link SHOW_SKETCH_NAV}). Home is unmarked because a spawned
   * sketch builds its prototype there.
   */
  system?: boolean
  Component: React.ComponentType | React.LazyExoticComponent<React.ComponentType>
}

/** The design-system reference pages the template ships. */
const SYSTEM_ROUTES: RouteEntry[] = [
  { path: "/demos",       label: "Demos",   icon: IconSparkles,        system: true, Component: Demos },
  { path: "/colors",      label: "Color",   icon: IconPalette,         system: true, Component: Colors },
  { path: "/foundations", label: "Foundations", icon: IconStack2,          system: true, Component: Foundations },
  { path: "/typography",  label: "Type",    icon: IconTypography,      system: true, Component: Typography },
  { path: "/motion",      label: "Motion",  icon: IconBounceRight,     system: true, Component: Motion },
  { path: "/spacing",     label: "Space",   icon: IconSpacingVertical, system: true, Component: Spacing },
  { path: "/shadows",     label: "Shadows", icon: IconShadow,          system: true, Component: Shadows },
  { path: "/breakpoints", label: "Layout",  icon: IconLayoutGrid,      system: true, Component: Breakpoints },
  { path: "/grid",        label: "Grid",    icon: IconGridDots,        system: true, Component: Grid },
  { path: "/clamp",       label: "Clamp",   icon: IconRulerMeasure,    system: true, Component: Clamp },
  { path: "/inputs",      label: "Inputs",  icon: IconAdjustments,     system: true, Component: Inputs },
  { path: "/icons",       label: "Icons",   icon: IconIcons,           system: true, Component: Icons },
  { path: "/references",  label: "References", icon: IconBookmarks,   system: true, Component: References },
  { path: "/changelog",   label: "Changelog", icon: IconHistory,       system: true, Component: Changelog },

  { path: "/components/badge",     label: "Badge",     icon: IconTag,                     group: "components", system: true, Component: BadgePage },
  { path: "/components/button",    label: "Button",    icon: IconClick,                   group: "components", system: true, Component: ButtonPage },
  { path: "/components/accordion", label: "Accordion", icon: IconBoxMultiple,             group: "components", system: true, Component: AccordionPage },
  { path: "/components/card",      label: "Card",      icon: IconLayoutCards,             group: "components", system: true, Component: CardPage },
  { path: "/components/slider",    label: "Slider",    icon: IconAdjustmentsHorizontal,   group: "components", system: true, Component: SliderPage },
  { path: "/components/shaders",   label: "Shaders",   icon: IconColorSwatch,             group: "components", system: true, Component: ShadersPage },
  { path: "/components/liquid-glass", label: "Liquid Glass", icon: IconDroplet,           group: "components", system: true, Component: LiquidGlassPage },
]

/** Sketch routes first (Home at "/"), then the system pages. */
export const ROUTES: RouteEntry[] = [...SKETCH_ROUTES, ...SYSTEM_ROUTES]

export const TOP_LEVEL_ROUTES = ROUTES.filter((r) => !r.group)
export const COMPONENT_ROUTES = ROUTES.filter((r) => r.group === "components")
export const COMPONENTS_BASE_PATH = "/components"

/** Whether the nav shows on the sketch surface. Set in `src/sketch-routes.tsx`. */
export { SHOW_SKETCH_NAV } from "@/sketch-routes"

const SYSTEM_PATHS = new Set(ROUTES.filter((r) => r.system).map((r) => r.path))

/** A design-system reference route the template ships (see `RouteEntry.system`). */
export function isSystemRoute(pathname: string): boolean {
  return SYSTEM_PATHS.has(pathname) || pathname.startsWith(COMPONENTS_BASE_PATH)
}
