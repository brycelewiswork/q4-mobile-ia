import { formatHex, oklch, parse } from "culori"
import bakedTiers from "virtual:shadow-tokens"

/**
 * The shadow system. Elevation comes in seven tiers (`2xs` … `2xl`), each a
 * stack of layers in Shadow Lab's model (shadowlab.mocarski.design): offset,
 * blur, spread, color and opacity per layer, painted like `box-shadow`.
 *
 * Source of truth: the `--shadow-*` lines in `src/index.css`. They feed
 * Tailwind's `shadow-*` utilities and, through `virtual:shadow-tokens`, every
 * component's `shadow` prop. /shadows tunes them live; Copy CSS bakes them back.
 */

export const SHADOW_TIERS = ["2xs", "xs", "sm", "md", "lg", "xl", "2xl"] as const
export type ShadowTier = (typeof SHADOW_TIERS)[number]

export type ShadowLayer = {
  /** Stable key for editors; not part of the CSS. */
  id?: string
  x: number
  y: number
  blur: number
  spread: number
  /** Opaque color, `#rrggbb`. */
  color: string
  /** 0–100. */
  opacity: number
}

export type ShadowScale = Record<ShadowTier, ShadowLayer[]>

/** Shadow Lab's own limits. */
export const MAX_SHADOW_LAYERS = 8
export const LAYER_RANGES = {
  x: { label: "X offset", min: -100, max: 100 },
  y: { label: "Y offset", min: -100, max: 100 },
  blur: { label: "Blur", min: 0, max: 100 },
  spread: { label: "Spread", min: -100, max: 100 },
  opacity: { label: "Opacity", min: 0, max: 100 },
} as const satisfies Record<string, { label: string; min: number; max: number }>

let nextId = 0
const layer = (l: Partial<ShadowLayer>): ShadowLayer => ({
  x: 0,
  y: 0,
  blur: 0,
  spread: 0,
  color: "#000000",
  opacity: 0,
  ...l,
  id: l.id ?? `layer-${nextId++}`,
})

/** A new layer, as Shadow Lab adds one. */
export const newLayer = (): ShadowLayer => layer({ blur: 4, opacity: 4 })

/** A copy of some layers with fresh ids, e.g. a preset applied to a tier. */
export const cloneLayers = (layers: ShadowLayer[]): ShadowLayer[] => layers.map((l) => layer({ ...l, id: undefined }))

/** Shadow Lab's presets, verbatim. */
export const SHADOW_PRESETS: { name: string; layers: ShadowLayer[] }[] = [
  {
    name: "Subtle",
    layers: [
      layer({ spread: 1, opacity: 6 }),
      layer({ y: 1, blur: 2, spread: -1, opacity: 6 }),
      layer({ y: 2, blur: 4, opacity: 4 }),
    ],
  },
  {
    name: "Subtle strong",
    layers: [layer({ blur: 4, opacity: 4 }), layer({ y: 4, blur: 8, opacity: 6 }), layer({ spread: 1, opacity: 5 })],
  },
  { name: "Card", layers: [layer({ spread: 1, opacity: 4 }), layer({ y: 2, blur: 8, opacity: 6 })] },
  { name: "Soft lift", layers: [layer({ y: 1, blur: 3, opacity: 8 }), layer({ y: 4, blur: 12, opacity: 5 })] },
  {
    name: "Subtle border",
    layers: [layer({ y: 8, blur: 20, spread: -4, opacity: 8 }), layer({ y: 20, blur: 40, spread: -10, opacity: 6 })],
  },
]

// ── Parse / format ────────────────────────────────────────────────────────────

const COLOR_RE = /(?:oklch|oklab|rgba?|hsla?|lab|lch|color)\([^)]*\)|#[0-9a-f]{3,8}\b/i

/** Split on commas that aren't inside parentheses. */
function splitTopLevel(css: string): string[] {
  const out: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < css.length; i++) {
    if (css[i] === "(") depth++
    else if (css[i] === ")") depth--
    else if (css[i] === "," && depth === 0) {
      out.push(css.slice(start, i))
      start = i + 1
    }
  }
  out.push(css.slice(start))
  return out.map((s) => s.trim()).filter(Boolean)
}

/** `box-shadow` CSS → layers. Inset layers and unparseable parts are skipped. */
export function parseBoxShadow(css: string): ShadowLayer[] {
  if (!css || css.trim() === "none") return []
  return splitTopLevel(css).flatMap((part) => {
    if (/\binset\b/.test(part)) return []
    const colorStr = part.match(COLOR_RE)?.[0] ?? "#000000"
    const nums = part
      .replace(colorStr, " ")
      .trim()
      .split(/\s+/)
      .map((t) => parseFloat(t))
      .filter((n) => !Number.isNaN(n))
    if (nums.length < 2) return []
    const c = parse(colorStr)
    return [
      layer({
        x: nums[0],
        y: nums[1],
        blur: nums[2] ?? 0,
        spread: nums[3] ?? 0,
        color: c ? formatHex(c) : "#000000",
        opacity: Math.round((c?.alpha ?? 1) * 100),
      }),
    ]
  })
}

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)))

/** `#rrggbb` + opacity → `oklch(L C H / N%)`, the form index.css uses. */
export function layerColor(l: Pick<ShadowLayer, "color" | "opacity">): string {
  const c = oklch(parse(l.color) ?? { mode: "rgb", r: 0, g: 0, b: 0 })
  const h = c.h == null || Number.isNaN(c.h) ? 0 : c.h
  return `oklch(${trim(c.l, 3)} ${trim(c.c, 3)} ${trim(h, 1)} / ${trim(l.opacity, 1)}%)`
}

/** Layers → a `box-shadow` value. */
export function toBoxShadow(layers: ShadowLayer[]): string {
  if (!layers.length) return "none"
  return layers
    .map((l) => {
      const parts = [l.x, l.y, l.blur, l.spread].map((n) => (n === 0 ? "0" : `${n}px`))
      if (l.spread === 0) parts.pop()
      return `${parts.join(" ")} ${layerColor(l)}`
    })
    .join(", ")
}

/** The `--shadow-*` lines to paste into the `@theme inline` block of index.css. */
export function exportShadowCss(scale: ShadowScale): string {
  return SHADOW_TIERS.map((t) => `--shadow-${t}: ${toBoxShadow(scale[t])};`).join("\n")
}

// ── Baked scale and per-sketch overrides ─────────────────────────────────────

/** The tiers as baked into index.css. */
export const BAKED_SHADOWS: ShadowScale = Object.fromEntries(
  SHADOW_TIERS.map((t) => [t, parseBoxShadow(bakedTiers[t] ?? "")]),
) as ShadowScale

const STORAGE_KEY = "pb:shadows"

export function loadShadows(): ShadowScale {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return structuredClone(BAKED_SHADOWS)
    const saved = JSON.parse(raw) as Partial<ShadowScale>
    return Object.fromEntries(
      SHADOW_TIERS.map((t) => [t, Array.isArray(saved[t]) ? saved[t].map(layer) : BAKED_SHADOWS[t]]),
    ) as ShadowScale
  } catch {
    return structuredClone(BAKED_SHADOWS)
  }
}

export function saveShadows(scale: ShadowScale): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(scale))
  } catch {
    /* storage unavailable: the tuning stays live for this session */
  }
}

export function clearShadows(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
