import { useId, type CSSProperties, type ReactNode } from "react"
import { useTheme } from "next-themes"
import useMeasure from "react-use-measure"
import { useLiquidGlass } from "@/components/ui/liquid-glass"
import { cn } from "@/lib/utils"

/**
 * Designbase "iOS Liquid Glass" (Figma component set 59223:6878), built from each variant's own layer
 * stack, read through use_figma. Light and dark values are the "Native Light / Dark" modes of the
 * bound `iOS system/glass/*` variables.
 *
 *   small  → 59223:6879 (size=small, active=true): buttons, chips, bars
 *   medium → 59223:6890 (size=medium): menus, popovers, cards
 *   large  → 59223:6898 (size=large): the same stack as medium
 *   clear  → 59223:6906 (size=clear)
 *
 * How the Figma blends land in CSS:
 * - Fills. In Figma they blend with the backdrop (luminosity, linear dodge, lighten, darken) under
 *   a glass layer that refracts them. A CSS blend can't see a backdrop-filter's output, from inside
 *   or beside it, so each fill runs as exact color math in an SVG filter chained after the
 *   refraction. Every fill is a flat color, so applying it after the bend gives the same result.
 * - Linear burn by a gray g on a shadow is multiply, and that equals black at alpha 1 − g, so those
 *   shadows draw as black at that alpha.
 * - Linear dodge on the #282828 inner shadows draws as white at the same alpha. That is
 *   approximate: it's off by at most about 0.04 on light glass.
 * - GLASS dispersion and splay have no equivalent and are left out.
 */
export type GlassSize = "small" | "medium" | "large" | "clear"
type Tone = "light" | "dark"

// ── Fills, as color ops on the refracted backdrop (0–1 sRGB, bottom layer first) ───────────────
type Op =
  | { k: "normal" | "dodge" | "luminosity" | "lighten" | "darken" | "burn"; c: number[]; a: number }

const g = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const a8 = (hex: string) => parseInt(hex.slice(7, 9), 16) / 255

const FILLS: Record<"small" | "medium" | "clear", Record<Tone, Op[]>> = {
  small: {
    light: [
      { k: "normal", c: g("#000000"), a: a8("#00000040") }, // fill 4 · fill-4
      { k: "normal", c: g("#ffffff"), a: a8("#ffffff40") }, // fill 3 · fill-3
      { k: "dodge", c: g("#444444"), a: a8("#44444499") }, // fill 2 · fill-2, linear dodge
      { k: "luminosity", c: g("#f8f8f8"), a: a8("#f8f8f833") }, // fill 1 · fill-1, luminosity
    ],
    // fill 4, 3 and 2 are clear in dark.
    dark: [{ k: "luminosity", c: g("#999999"), a: a8("#9999992b") }],
  },
  medium: {
    light: [
      // fill-dark-2 and fill-dark-1 are clear in light.
      { k: "lighten", c: g("#ffffff"), a: a8("#ffffffb2") }, // fill-lighten, lighten
      { k: "darken", c: g("#bfbfbf"), a: a8("#bfbfbf1a") }, // fill-light-1, darken
    ],
    dark: [
      { k: "luminosity", c: g("#1a1a1a"), a: a8("#1a1a1ab2") }, // fill-dark-2
      { k: "luminosity", c: g("#1a1a1a"), a: a8("#1a1a1ae5") }, // fill-dark-1
      { k: "lighten", c: g("#1a1a1a"), a: 1 }, // fill-lighten
      // fill-light-1 is clear in dark.
    ],
  },
  clear: {
    // Not bound to variables: the same in both modes.
    light: [
      { k: "dodge", c: g("#101010"), a: 1 },
      { k: "luminosity", c: g("#ffffff"), a: a8("#ffffff0a") },
    ],
    dark: [
      { k: "dodge", c: g("#101010"), a: 1 },
      { k: "luminosity", c: g("#ffffff"), a: a8("#ffffff0a") },
    ],
  },
}

const LUM = [0.3, 0.59, 0.11] // the CSS / W3C compositing luminosity weights

/** One op on one gray level, the same math as its SVG primitive, clamped like a blend. */
function grayOp({ k, c, a }: Op, x: number, ch: number) {
  const lc = LUM[0] * c[0] + LUM[1] * c[1] + LUM[2] * c[2]
  const y =
    k === "lighten" ? (1 - a) * x + a * Math.max(x, c[ch])
    : k === "darken" ? (1 - a) * x + a * Math.min(x, c[ch])
    : k === "luminosity" ? x + a * (lc - x)
    : k === "dodge" ? x + a * c[ch]
    : k === "burn" ? x + c[ch] - 1
    : (1 - a) * x + a * c[ch]
  return Math.min(1, Math.max(0, y))
}

/**
 * The fills as one flat color, for browsers that drop the SVG filter in backdrop-filter (Safari and every iOS
 * browser: WebKit reads only -webkit-backdrop-filter, which is the blur, so the glass came out clear). Runs the
 * ops on a black and a white backdrop and fits a straight line, x → (1 − α)·x + α·color: exact for normal, dodge,
 * burn and luminosity on gray, close for lighten and darken.
 */
function flatFill(ops: Op[]) {
  const run = (x: number, ch: number) => ops.reduce((v, op) => grayOp(op, v, ch), x)
  const lo = [0, 1, 2].map((ch) => run(0, ch))
  const hi = [0, 1, 2].map((ch) => run(1, ch))
  const alpha = Math.min(1, Math.max(0, 1 - (hi[0] - lo[0] + hi[1] - lo[1] + hi[2] - lo[2]) / 3))
  if (alpha < 0.01) return "transparent"
  const rgb = lo.map((v) => Math.round(Math.min(1, v / alpha) * 255))
  return `rgb(${rgb.join(" ")} / ${alpha.toFixed(3)})`
}

/** Chromium runs SVG filters inside backdrop-filter; WebKit (Safari, and every browser on iOS) and Firefox don't. */
const svgBackdrop = typeof navigator !== "undefined" && /chrome|chromium|edg/i.test(navigator.userAgent) && !/firefox/i.test(navigator.userAgent)

/** One op → one SVG filter primitive. Each primitive's output is clamped to 0–1, like a blend. */
function primitive(op: Op, key: number) {
  const { k, c, a } = op
  const f = (n: number) => n.toFixed(4)
  if (k === "lighten" || k === "darken") {
    // (1 − a)·x + a·max/min(x, c), sampled as a piecewise-linear table per channel.
    const table = (ch: number) =>
      Array.from({ length: 65 }, (_, i) => {
        const x = i / 64
        return f((1 - a) * x + a * (k === "lighten" ? Math.max(x, c[ch]) : Math.min(x, c[ch])))
      }).join(" ")
    return (
      <feComponentTransfer key={key}>
        <feFuncR type="table" tableValues={table(0)} />
        <feFuncG type="table" tableValues={table(1)} />
        <feFuncB type="table" tableValues={table(2)} />
      </feComponentTransfer>
    )
  }
  let rows: number[][]
  if (k === "luminosity") {
    // x + a·(Lum(c) − Lum(x)), for each channel.
    const lc = LUM[0] * c[0] + LUM[1] * c[1] + LUM[2] * c[2]
    rows = [0, 1, 2].map((ch) => [0, 1, 2].map((j) => (j === ch ? 1 : 0) - a * LUM[j]).concat(0, a * lc))
  } else {
    // normal: (1 − a)·x + a·c · dodge: x + a·c · burn (a = 1): x + c − 1
    const slope = k === "normal" ? 1 - a : 1
    rows = [0, 1, 2].map((ch) => [0, 1, 2].map((j) => (j === ch ? slope : 0)).concat(0, k === "burn" ? c[ch] - 1 : a * c[ch]))
  }
  const values = [...rows, [0, 0, 0, 1, 0]].flat().map(f).join(" ")
  return <feColorMatrix key={key} type="matrix" values={values} />
}

// ── Shadows, outside the glass: the "shadows" frame (and small's "active" frame) ──────────────
// Linear burn by gray g → black at 1 − g: #dbdbdb .141, #b3b3b3 .298, #e8e8e8 .09, #a6a6a6 .349.
const OUTER: Record<GlassSize, string[]> = {
  small: [
    // shadow-4: 0 8 15, #00000005 / dark #0000000a.
    "shadow-[0_8px_15px_0_#00000005] dark:shadow-[0_8px_15px_0_#0000000a]",
    // shadow-1-2: ±1.25, −0.75 spread, #dbdbdb / dark #b3b3b3. "active" shadow-3: 0.5 ring, #e8e8e8 / dark #a6a6a6.
    "shadow-[-1.25px_0_0_-0.75px_rgb(0_0_0/.141),1.25px_0_0_-0.75px_rgb(0_0_0/.141),0_0_0_0.5px_rgb(0_0_0/.09)] dark:shadow-[-1.25px_0_0_-0.75px_rgb(0_0_0/.298),1.25px_0_0_-0.75px_rgb(0_0_0/.298),0_0_0_0.5px_rgb(0_0_0/.349)]",
  ],
  medium: [
    // shadow-4: 0 8 48, #00000040 / dark #00000073.
    "shadow-[0_8px_48px_0_#00000040] dark:shadow-[0_8px_48px_0_#00000073]",
    // shadow-3 ring 0.5 and shadow-1-2 edges ±1.25 / −0.75, #dbdbdb / dark #a6a6a6.
    "shadow-[0_0_0_0.5px_rgb(0_0_0/.141),-1.25px_0_0_-0.75px_rgb(0_0_0/.141),1.25px_0_0_-0.75px_rgb(0_0_0/.141)] dark:shadow-[0_0_0_0.5px_rgb(0_0_0/.349),-1.25px_0_0_-0.75px_rgb(0_0_0/.349),1.25px_0_0_-0.75px_rgb(0_0_0/.349)]",
  ],
  large: [],
  clear: [
    // 0 8 15 #000 2% and a #ccc 0.5 ring (normal), then ±1.25 #dbdbdb edges (linear burn). Not bound.
    "shadow-[0_8px_15px_0_#00000005,0_0_0_0.5px_#cccccc]",
    "shadow-[-1.25px_0_0_-0.75px_rgb(0_0_0/.141),1.25px_0_0_-0.75px_rgb(0_0_0/.141)]",
  ],
}
OUTER.large = OUTER.medium

// ── The glass effect layer's inner shadows ──────────────────────────────────────────────────────
// #e6e6e6 0 40 30 −40, linear burn → black .098. Off on medium and large.
const BURN = "shadow-[inset_0_40px_30px_-40px_rgb(0_0_0/.098)]"
// glass-effect-inner-shadow 0 ±40 10 −40, #282828 / dark #1a1a1a, linear dodge → white at .157 / .102.
const DODGE =
  "shadow-[inset_0_-40px_10px_-40px_rgb(255_255_255/.157),inset_0_40px_10px_-40px_rgb(255_255_255/.157)] dark:shadow-[inset_0_-40px_10px_-40px_rgb(255_255_255/.102),inset_0_40px_10px_-40px_rgb(255_255_255/.102)]"
const INNER: Record<GlassSize, string[]> = { small: [BURN, DODGE], medium: [DODGE], large: [DODGE], clear: [BURN, DODGE] }

// GLASS effect: frost radius → backdrop blur px; light intensity → rim. Refraction 0.7, depth 30 and
// light angle 0° are the same on every variant.
const GLASS: Record<GlassSize, { blur: number; light: number }> = {
  small: { blur: 6, light: 0.25 },
  medium: { blur: 16, light: 0.25 },
  large: { blur: 16, light: 0.25 },
  clear: { blur: 6, light: 0.4 },
}
const DEPTH = 30
const NO_FILLS = { base: "", highlight: "", glass: "", shadow: "" }
// iOS system/glass/small/white-backing, under the prominent variant's tint.
const BACKING: Record<Tone, string> = { light: "#ffffff", dark: "#4f4f4f" }
// action/brand/default, the variable on Figma's "tint" layer.
const BRAND: Record<Tone, string> = { light: "#8f55e5", dark: "#a473f6" }

export function IosGlass({
  size = "small",
  radius: uniform = 999,
  corners,
  accent,
  solid,
  lift = "float",
  className,
  style,
  children,
}: {
  size?: GlassSize
  /** A flat fill over the glass's own, 0–1 (white in light, a dark gray in dark): a more opaque glass, for cards that need to read as a surface. */
  solid?: number
  /**
   * "float" is the variant's own Figma drop shadow (medium/large: 0 8 48 at 25%, made for menus and
   * popovers over content). "rest" swaps in small's shadow-4 (0 8 15 at 2%) for glass sitting in the
   * page itself, like Home's cards and action pills, where the floating shadow reads as a gray halo.
   */
  lift?: "float" | "rest"
  radius?: number
  /**
   * Different top and bottom corners (a bottom sheet: 34 top, 58 bottom, following the screen's corners). The rim and
   * clip follow both; corner smoothing drops to a plain rounded rect, which is what the sheet's own surface uses.
   */
  corners?: { top: number; bottom: number }
  /** Figma's prominent variant: white backing, then this tint (linear burn). Small only, as in Figma. #8f55e5 follows the theme. */
  accent?: string
  className?: string
  style?: CSSProperties
  children?: ReactNode
}) {
  const { resolvedTheme } = useTheme()
  const tone: Tone = resolvedTheme === "dark" ? "dark" : "light"
  const [measure, bounds] = useMeasure({ offsetSize: true })
  const half = Math.min(bounds.width, bounds.height) / 2
  // The refraction field takes one radius: with per-corner radii it uses the smaller, so the bend never runs past an edge.
  const radius = corners ? Math.min(corners.top, corners.bottom) : uniform
  const rounding = corners ? `${corners.top}px ${corners.top}px ${corners.bottom}px ${corners.bottom}px` : radius
  const glass = useLiquidGlass({
    radius,
    fills: NO_FILLS,
    blur: GLASS[size].blur,
    frost: 0,
    // Refraction 0.7 → 35px peak bend; depth 30px of bevel, as a fraction of the half-extent.
    strength: 35,
    bevel: half > 0 ? Math.min(1, DEPTH / half) : 1,
    thickness: DEPTH,
    depth: 0,
    lightStrength: GLASS[size].light,
    specularAngle: 0,
    specularGlow: 0,
    edgeWidth: 1.5,
    // Medium, large and clear frames have 0.6 corner smoothing; small is a pill.
    cornerSmoothing: size === "small" || corners ? 0 : 0.6,
  })

  const tint = accent && size === "small" ? (accent.toLowerCase() === BRAND.light ? BRAND[tone] : accent) : undefined
  // With an accent, small becomes Figma's prominent variant (59223:6912): its fills are off, and a
  // white backing (white-backing: #fff / dark #4f4f4f, layer opacity 94%) sits under the tint.
  // Dark draws the tint normal: burned into #4f4f4f, #a473f6 comes out near-black navy. That's
  // unconfirmed against Figma's own dark render; GlassButton makes the same call.
  const base: Op[] = tint
    ? [{ k: "normal", c: g(BACKING[tone]), a: 0.94 }, tone === "dark" ? { k: "normal", c: g(tint), a: 1 } : { k: "burn", c: g(tint), a: 1 }]
    : FILLS[size === "large" ? "medium" : size][tone]
  const ops: Op[] = solid ? [...base, { k: "normal", c: g(tone === "dark" ? "#2c2c2e" : "#ffffff"), a: solid }] : base
  const fillId = `ios-glass-${useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const layer = "pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
  return (
    <div ref={measure} data-glass={size} className={cn("relative isolate", className)} style={{ borderRadius: rounding, ...style }}>
      {(lift === "rest" ? [OUTER.small[0], ...OUTER[size].slice(1)] : OUTER[size]).map((cls, i) => (
        <span key={`o${i}`} aria-hidden className={cn(layer, cls)} />
      ))}
      <div
        ref={glass.ref}
        aria-hidden
        className={layer}
        style={{
          ...glass.style,
          borderRadius: rounding,
          backdropFilter: `${glass.style.backdropFilter} url(#${fillId})`,
          // Where the filter can't run, the same fills as one flat color over the plain blur.
          ...(svgBackdrop ? null : { backgroundColor: flatFill(ops) }),
        }}
      >
        <svg aria-hidden width="0" height="0" className="absolute">
          <filter id={fillId} colorInterpolationFilters="sRGB">
            {ops.map(primitive)}
          </filter>
        </svg>
        {glass.svg}
      </div>
      {INNER[size].map((cls, i) => (
        <span key={`i${i}`} aria-hidden className={cn(layer, cls)} style={{ clipPath: glass.style.clipPath }} />
      ))}
      {children}
    </div>
  )
}
