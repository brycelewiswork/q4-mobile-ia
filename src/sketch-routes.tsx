// ---------------------------------------------------------------------------
// Sketch-owned. `pnpm sync-base` never overwrites this file, so it's where a
// sketch registers its own pages and decides whether the nav shows on them.
// The system pages (/colors, /demos, …) are added after these in
// `src/routes.tsx`.
// ---------------------------------------------------------------------------
import { IconHome } from "@tabler/icons-react"
import { Home } from "@/pages/Home"
import type { RouteEntry } from "@/routes"

// Home stays eager so the landing route paints instantly. Lazy-load any heavy
// page you add: `lazy(() => import("@/pages/Studio").then((m) => ({ default: m.Studio })))`.
export const SKETCH_ROUTES: RouteEntry[] = [
  { path: "/", label: "Home", icon: IconHome, Component: Home },
]

/**
 * Show the built-in navigation (the grey dot on the right edge) on the sketch
 * surface: Home and any route above.
 *
 * Project-Base ships this `true` so its own landing page keeps the nav for
 * browsing the design system. `new-project` flips it to `false` in every
 * spawned sketch, so a fresh sketch launches clean. Set it back to `true` if
 * this sketch navigates between its own pages.
 *
 * The nav always shows on the system pages either way, and dialkit stays
 * hidden until a sketch registers a panel with `useDialKit`.
 */
export const SHOW_SKETCH_NAV = false
