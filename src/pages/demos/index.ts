import type { DemoEntry } from "./types"

import squircle from "./squircle"
import progressiveBlur from "./progressive-blur"
import colorThief from "./color-thief"
import motionPrimitives from "./motion-primitives"
import motion from "./motion"
import gsap from "./gsap"
import router from "./router"
import zustand from "./zustand"
import sonner from "./sonner"
import select from "./select"
import combobox from "./combobox"
import toggleGroup from "./toggle-group"
import tabs from "./tabs"
import recharts from "./recharts"
import visx from "./visx"
import skeleton from "./skeleton"
import pretext from "./pretext"
import htmlInCanvas from "./html-in-canvas"
import shaders from "./shaders"
import vgpu from "./vgpu"
import colorEditor from "./color-editor"
import agentation from "./agentation"
import perfHud from "./perf-hud"
import canvasToolbar from "./canvas-toolbar"
import numberFlow from "./number-flow"
import numberPop from "./number-pop"
import torph from "./torph"
import slotText from "./slot-text"
import atropos from "./atropos"
import blossomCarousel from "./blossom-carousel"
import dndKit from "./dnd-kit"
import gradientBorder from "./gradient-border"
import morphicons from "./morphicons"
import liquidGlass from "./liquid-glass"
import kugiri from "./kugiri"

export type DemoGroup = {
  /** Anchor id, used in the URL hash (`/demos#motion`). */
  id: string
  label: string
  /** Libraries with a live demo on this page. */
  demos: DemoEntry[]
  /** Libraries in this category without a demo here: foundations, or ones with their own page. */
  others?: DemoEntry[]
}

/**
 * Single source of truth for the Demos page. Adding a library to the template
 * means adding its entry to the right group here: the side navigation and the
 * demo list both render from this. Order = render order.
 */
export const DEMO_GROUPS: DemoGroup[] = [
  { id: "surface", label: "Shape and surface", demos: [squircle, gradientBorder, progressiveBlur, liquidGlass] },
  { id: "color", label: "Color", demos: [colorThief, colorEditor] },
  {
    id: "motion",
    label: "Motion",
    demos: [motion, gsap, motionPrimitives, morphicons, atropos],
  },
  {
    id: "inputs",
    label: "Inputs and controls",
    demos: [select, combobox, toggleGroup, tabs, dndKit, blossomCarousel],
    others: [
      { lib: "dialkit", role: "tuning panel, every control on its own page", href: "/inputs" },
      { lib: "shadcn/ui", role: "component source" },
      { lib: "Base UI", role: "headless primitives" },
    ],
  },
  { id: "charts", label: "Data and charts", demos: [recharts, visx] },
  { id: "text", label: "Text", demos: [kugiri, slotText, torph, numberFlow, numberPop, pretext, skeleton] },
  {
    id: "rendering",
    label: "Rendering",
    demos: [shaders, vgpu, htmlInCanvas, canvasToolbar],
    others: [
      { lib: "three", role: "3D / WebGL" },
      { lib: "react-three-fiber", role: "React renderer for three" },
      { lib: "drei", role: "r3f helpers" },
      { lib: "react-three-postprocessing", role: "post effects" },
      { lib: "use-shader-fx", role: "shader effect hooks" },
    ],
  },
  {
    id: "app",
    label: "App plumbing",
    demos: [router, zustand, sonner],
    others: [
      { lib: "next-themes", role: "light and dark mode" },
      { lib: "react-use-measure", role: "element size hook" },
    ],
  },
  { id: "dev", label: "Dev tools", demos: [agentation, perfHud] },
  {
    id: "foundation",
    label: "Foundation",
    demos: [],
    others: [
      { lib: "Vite 8", role: "bundler and dev server" },
      { lib: "React 19", role: "UI" },
      { lib: "TypeScript 7", role: "types" },
      { lib: "Tailwind v4", role: "styling" },
    ],
  },
]

/** Every entry with a live demo, flattened in render order. */
export const DEMOS: DemoEntry[] = DEMO_GROUPS.flatMap((g) => g.demos)

/** Stable anchor id for a demo, from its library name. */
export function demoId(entry: DemoEntry): string {
  return entry.lib
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
}

export type { DemoEntry }
