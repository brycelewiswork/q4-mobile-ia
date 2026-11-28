import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { BrowserRouter, HashRouter } from "react-router-dom"
import { ThemeProvider } from "next-themes"
import { MotionConfig } from "motion/react"
import { Toaster } from "@/components/ui/sonner"
import { DialRoot } from "@/components/dialkit"
import { Agentation } from "agentation"
import { PerfHud } from "@/components/ui/perf-hud"
import App from "./App"
import { initFluidSystem } from "@/lib/fluid"
import { initColorSystem } from "@/lib/colors"
import { SKETCH_CONFIG } from "./sketch.config"
import "./index.css"
import "@/components/dialkit/theme.css"
// Sketch-owned overrides load last, so they win over the base tokens.
import "./sketch.css"

// Base-owned (updated by `pnpm sync-base`). Sketch routes live in
// src/sketch-routes.tsx, sketch styles in src/sketch.css, and the dev-overlay
// switches in src/sketch.config.ts.

// Clean URLs at the site root; hash URLs when served from a sub-path with no
// server rewrite, so deep links and refreshes still work.
const Router = import.meta.env.BASE_URL === "/" ? BrowserRouter : HashRouter

initFluidSystem()
initColorSystem()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* disableTransitionOnChange: the swap would otherwise fire every color/background
        transition at once and smear the page instead of snapping. */}
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {/* reducedMotion="user": every declarative <motion.*> drops transform and layout
          animation when the OS asks for reduced motion. It does not reach imperative
          animate() calls, opacity/color/background loops, CSS keyframes or timers —
          those components check useReducedMotion() themselves, and index.css carries
          the CSS half. */}
      <MotionConfig reducedMotion="user">
        <Router>
          <App />
          <Toaster position="top-right" />
          <DialRoot position="top-right" />
          {import.meta.env.DEV && SKETCH_CONFIG.agentation && <Agentation endpoint="http://localhost:4747" />}
          {import.meta.env.DEV && SKETCH_CONFIG.perfHud && <PerfHud />}
        </Router>
      </MotionConfig>
    </ThemeProvider>
  </StrictMode>,
)
