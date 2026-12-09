import * as React from "react"
import { cn } from "@/lib/utils"
import { ShadowPlate } from "@/components/shadow-plate"
import { SHADOW_TIERS, type ShadowLayer, type ShadowScale, type ShadowTier } from "@/lib/shadows"
import { useShadowStore } from "@/store/useShadowStore"
import {
  generateClipPath,
  getLayoutSize,
  observeResize,
  type CurveType,
  type SmoothCornerOptions,
} from "@lisse/core"

export type { CurveType }

// ---------------------------------------------------------------------------
// Engine: Lisse (https://corne.rs, `@lisse/core`)
//
// Lisse generates the Figma/iOS corner-smoothing path and owns the shared,
// rAF-batched ResizeObserver. We deliberately use its *core* primitives rather
// than `@lisse/react`'s `<SmoothCorners>` / `useSmoothCorners`, because those:
//   - overwrite `data-slot` (→ "smooth-corners") and `data-state` on the
//     element, which breaks shadcn's `data-slot="card" | "button" | …` hooks;
//   - "auto-effects" strip CSS `border` / `box-shadow` on mount and redraw
//     them as SVG — that would eat our `inset-ring-*` borders and freeze
//     hover/focus ring changes (extraction only runs once).
// So the masking conventions stay exactly as they were: clip-path on the
// element, `inset-ring-*` + matching `rounded-*` for outlines, and the
// parent-filter pattern below for shadows.
// ---------------------------------------------------------------------------

/** Our stable, engine-agnostic option shape (unchanged from the old wrapper). */
export type SquircleOptions = {
  cornerRadius: number
  topLeftCornerRadius?: number
  topRightCornerRadius?: number
  bottomRightCornerRadius?: number
  bottomLeftCornerRadius?: number
  cornerSmoothing?: number
  preserveSmoothing?: boolean
  /**
   * Corner curve family (Lisse). Default `"squircle"`, the Figma/iOS curve
   * that `cornerSmoothing` tunes. `"arc"` is a plain circular corner,
   * `"superellipse"` matches CSS `corner-shape: squircle`, and `"clothoid"`
   * is a curvature-continuous Euler spiral.
   */
  curve?: CurveType
}

const DEFAULT_SMOOTHING = 0.6

function toLisseOptions(o: SquircleOptions): SmoothCornerOptions {
  const smoothing = o.cornerSmoothing ?? DEFAULT_SMOOTHING
  const preserveSmoothing = o.preserveSmoothing ?? true
  const corner = (radius: number | undefined) => ({
    radius: radius ?? o.cornerRadius,
    smoothing,
    preserveSmoothing,
    ...(o.curve ? { curve: o.curve } : {}),
  })
  const perCorner =
    o.topLeftCornerRadius !== undefined ||
    o.topRightCornerRadius !== undefined ||
    o.bottomRightCornerRadius !== undefined ||
    o.bottomLeftCornerRadius !== undefined
  if (!perCorner) return corner(o.cornerRadius)
  return {
    topLeft: corner(o.topLeftCornerRadius),
    topRight: corner(o.topRightCornerRadius),
    bottomRight: corner(o.bottomRightCornerRadius),
    bottomLeft: corner(o.bottomLeftCornerRadius),
  }
}

/**
 * Clip `el` to a squircle and keep it in sync with its size. Returns a cleanup
 * that unsubscribes and restores the element's previous inline clip-path.
 */
export function applySquircle(el: HTMLElement, options: SquircleOptions): () => void {
  const lisse = toLisseOptions(options)
  const prevClipPath = el.style.clipPath
  let lastW = -1
  let lastH = -1
  const render = (size?: { width: number; height: number }) => {
    const { width, height } = size ?? getLayoutSize(el)
    if (width <= 0 || height <= 0) return
    if (width === lastW && height === lastH) return
    lastW = width
    lastH = height
    el.style.clipPath = generateClipPath(width, height, lisse)
  }
  // Clip synchronously so the first paint is already squircled (Lisse's
  // initial dispatch is rAF-batched), then let the shared observer track size.
  render()
  const unobserve = observeResize(el, render)
  return () => {
    unobserve()
    el.style.clipPath = prevClipPath
  }
}

/** Stable key for the option fields, so effects re-run only on real changes. */
function optionsKey(o: SquircleOptions): string {
  return [
    o.cornerRadius,
    o.topLeftCornerRadius,
    o.topRightCornerRadius,
    o.bottomRightCornerRadius,
    o.bottomLeftCornerRadius,
    o.cornerSmoothing,
    o.preserveSmoothing,
    o.curve,
  ].join("|")
}

// ---------------------------------------------------------------------------
// Parametric shadow system
//
// Elevation tiers live in `@/lib/shadows` (Shadow Lab's layer model, baked in
// index.css, tuned on /shadows) and paint through <ShadowPlate>: real
// box-shadow semantics, spread included, traced to the squircle outline.
//
// `buildShadow()` below is the older parametric builder: stacked
// `drop-shadow()` filters from an elevation and a light angle. A string it
// returns still works as a `shadow` value (painted as a filter on the
// wrapper), but it has no spread.
// ---------------------------------------------------------------------------

export type ShadowOptions = {
  /** Elevation on a 0.5–5 scale. Higher = bigger, softer shadow. */
  elevation?: number
  /** Light source angle in degrees. 0 = top (shadow falls down),
   *  90 = left (shadow falls right), 180 = bottom (shadow falls up). */
  direction?: number
  /** CSS color for shadow tint. Default: black at varying opacity. */
  color?: string
  /** Number of stacked layers (default 4). More = smoother falloff. */
  layers?: number
}

export function buildShadow(opts: ShadowOptions = {}): string {
  const {
    elevation = 2.5,
    direction = 0,
    color,
    layers = 4,
  } = opts

  const rad = (direction * Math.PI) / 180
  const sinA = Math.sin(rad)
  const cosA = Math.cos(rad)

  // Opacity now scales with elevation so low tiers are subtle (matching
  // Tailwind's 5% at 2xs) and high tiers are heavier (matching 2xl's 25%).
  // Multi-layer stacking compounds visually, so per-layer opacity stays
  // lower than a single-layer box-shadow would need.
  const baseOpacity = 0.02 + (elevation / 5) * 0.08

  const parts: string[] = []
  for (let i = 0; i < layers; i++) {
    const progress = (i + 1) / layers
    const p2 = progress * progress

    const ox = Math.round(sinA * elevation * p2 * 6 * 10) / 10
    const oy = Math.round(cosA * elevation * p2 * 6 * 10) / 10
    const blur = Math.round(elevation * p2 * 12 * 10) / 10
    const layerFalloff = 0.3 + 0.7 * (layers - i) / layers
    const opacity = Math.round(baseOpacity * layerFalloff * 1000) / 1000

    if (color) {
      parts.push(`drop-shadow(${ox}px ${oy}px ${blur}px ${color})`)
    } else {
      parts.push(`drop-shadow(${ox}px ${oy}px ${blur}px rgba(0, 0, 0, ${opacity}))`)
    }
  }
  return parts.join(" ")
}

/** The elevation tiers a `shadow` prop accepts by name (see `@/lib/shadows`). */
export type SquircleShadowKey = ShadowTier

// ---------------------------------------------------------------------------
// Gradient borders (gradient-border-plugin)
//
// The plugin paints a masked `::before` ring inside the element's box, rounded
// by `border-radius: inherit` — so, like `inset-ring`, it survives the squircle
// clip and needs the matching `rounded-*` class. Components expose it as a
// `gradientBorder` prop, the same shape as `shadow`.
// ---------------------------------------------------------------------------

/**
 * What `gradientBorder={true}` draws: the plugin's own default (black at 15%
 * fading to transparent, top to bottom), with white at 15% in dark mode so it
 * still reads on dark surfaces.
 */
const DEFAULT_GRADIENT_BORDER = "gradient-border dark:gradient-border-from-white-15"

/**
 * `true` for the plugin's default, or the plugin's own classes, e.g.
 * `"gradient-border-2 gradient-border-to-r gradient-border-from-blue-400 gradient-border-to-teal-400"`.
 */
export type GradientBorderProp = boolean | string

// The plugin sets `position: relative` on the element; these keep a positioned
// component (a fixed dialog, an absolute popup) where it was.
const KEEP_POSITION: Record<string, string> = { fixed: "!fixed", absolute: "!absolute", sticky: "!sticky" }

/**
 * `className` with a gradient border added. Drops the component's `inset-ring`
 * outline so the two don't stack (focus rings are untouched).
 */
export function withGradientBorder(className: string, value: GradientBorderProp | undefined): string {
  if (!value) return className
  let border: string = value === true ? DEFAULT_GRADIENT_BORDER : value
  if (!/(^|\s)gradient-border(-[1-4])?(\s|$)/.test(border)) border = `gradient-border ${border}`
  const position = className.match(/(?:^|\s)(fixed|absolute|sticky)(?:\s|$)/)?.[1]
  return cn(className, "inset-ring-0", border, position && KEEP_POSITION[position])
}

export const SQUIRCLE_RADIUS = {
  sm: 6,
  md: 8,
  lg: 10,
  xl: 14,
  "2xl": 18,
  "3xl": 22,
  "4xl": 26,
} as const

export type SquircleRadiusKey = keyof typeof SQUIRCLE_RADIUS

type SquircleShadowProp = boolean | SquircleShadowKey | ShadowLayer[] | string

type SquircleProps = SquircleOptions & {
  as?: React.ElementType
  children?: React.ReactNode
  className?: string
  /**
   * Elevation. `true` uses `md`; a tier name (`"2xs"` … `"2xl"`) or your own
   * `ShadowLayer[]` paints box-shadow layers behind the squircle, traced to
   * its outline. Any other string is a CSS `filter` (e.g. `buildShadow()`).
   *
   * When set, the element is wrapped (`position: relative; isolation:
   * isolate`) so the shadow can sit behind it, outside the clip.
   */
  shadow?: SquircleShadowProp
  /** Class applied to the outer shadow wrapper (only used when `shadow`). */
  shadowClassName?: string
  /** Gradient border: `true` for the plugin's default, or plugin classes. */
  gradientBorder?: GradientBorderProp
  // Allow any additional HTML/data attributes through.
  [key: string]: unknown
}

type ResolvedShadow = { layers: ShadowLayer[] } | { filter: string } | undefined

function resolveShadow(shadow: SquircleShadowProp | undefined, scale: ShadowScale): ResolvedShadow {
  if (!shadow) return undefined
  if (shadow === true) return { layers: scale.md }
  if (Array.isArray(shadow)) return { layers: shadow }
  if (typeof shadow === "string" && (SHADOW_TIERS as readonly string[]).includes(shadow)) {
    return { layers: scale[shadow as ShadowTier] }
  }
  return typeof shadow === "string" ? { filter: shadow } : undefined
}

/** The wrapper that lets a shadow sit behind a clipped element. */
function ShadowWrapper({
  resolved,
  target,
  className,
  style,
  as: As = "div",
  children,
  ...rest
}: {
  resolved: NonNullable<ResolvedShadow>
  target: HTMLElement | null
  className?: string
  style?: React.CSSProperties
  as?: React.ElementType
  children: React.ReactNode
} & Record<string, unknown>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Tag = As as any
  // `display` stays inline so it can't collapse to `contents` (a filter or a
  // positioned plate needs a box). Pass `shadowClassName` (e.g. "block w-full")
  // for width.
  if ("filter" in resolved) {
    return (
      <Tag data-squircle-shadow="" className={className} style={{ filter: resolved.filter, display: "inline-block", ...style }} {...rest}>
        {children}
      </Tag>
    )
  }
  return (
    <Tag
      data-squircle-shadow=""
      className={className}
      style={{ display: "inline-block", position: "relative", isolation: "isolate", ...style }}
      {...rest}
    >
      <ShadowPlate layers={resolved.layers} target={target} />
      {children}
    </Tag>
  )
}

export const Squircle = React.forwardRef<HTMLElement, SquircleProps>(
  function Squircle(props, ref) {
    const {
      as: As = "div",
      cornerRadius,
      topLeftCornerRadius,
      topRightCornerRadius,
      bottomRightCornerRadius,
      bottomLeftCornerRadius,
      cornerSmoothing = DEFAULT_SMOOTHING,
      preserveSmoothing,
      curve,
      shadow,
      shadowClassName,
      gradientBorder,
      ...rest
    } = props
    // The open index signature on SquircleProps widens destructured fields to
    // `unknown`; they're declared on SquircleOptions, so narrow them back.
    const options = {
      cornerRadius,
      topLeftCornerRadius,
      topRightCornerRadius,
      bottomRightCornerRadius,
      bottomLeftCornerRadius,
      cornerSmoothing,
      preserveSmoothing,
      curve,
    } as SquircleOptions
    const key = optionsKey(options)
    const optionsRef = React.useRef(options)
    optionsRef.current = options
    const forwardedRef = React.useRef(ref)
    forwardedRef.current = ref
    const scale = useShadowStore((st) => st.scale)
    const resolved = resolveShadow(shadow as SquircleShadowProp | undefined, scale)
    // The plate needs the element; only track it when there's a plate to draw.
    const [target, setTarget] = React.useState<HTMLElement | null>(null)
    const wantsTarget = React.useRef(false)
    wantsTarget.current = !!resolved && "layers" in resolved

    // Callback ref: re-applies when the element itself changes (e.g. `as`
    // swaps the tag) or when any corner option changes (`key`).
    const cleanupRef = React.useRef<(() => void) | null>(null)
    const refCallback = React.useCallback(
      (el: HTMLElement | null) => {
        cleanupRef.current?.()
        cleanupRef.current = el ? applySquircle(el, optionsRef.current) : null
        if (wantsTarget.current || !el) setTarget(el)
        const fwd = forwardedRef.current
        if (typeof fwd === "function") fwd(el)
        else if (fwd) fwd.current = el
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [key],
    )

    // `As` is polymorphic and receives arbitrary pass-through props.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Tag = As as any
    const className = withGradientBorder(
      (rest.className as string | undefined) ?? "",
      gradientBorder as GradientBorderProp | undefined,
    )
    const inner = <Tag ref={refCallback} {...rest} className={className || undefined} />
    if (!resolved) return inner
    return (
      <ShadowWrapper resolved={resolved} target={target} className={shadowClassName as string | undefined}>
        {inner}
      </ShadowWrapper>
    )
  },
)

export function useSquircle<T extends HTMLElement>(
  ref: React.RefObject<T | null>,
  options: SquircleOptions,
) {
  const key = optionsKey(options)
  const optionsRef = React.useRef(options)
  optionsRef.current = options
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    return applySquircle(el, optionsRef.current)
    // `options` is read through a ref; `key` captures its real inputs.
  }, [ref, key])
}

type ButtonSize =
  | "default"
  | "xs"
  | "sm"
  | "lg"
  | "icon"
  | "icon-xs"
  | "icon-sm"
  | "icon-lg"

export function radiusForButtonSize(size: ButtonSize | null | undefined): number {
  switch (size) {
    case "xs":
    case "sm":
    case "icon-xs":
    case "icon-sm":
      return SQUIRCLE_RADIUS.md
    default:
      return SQUIRCLE_RADIUS.lg
  }
}

/**
 * Standalone wrapper that adds an elevation shadow around any squircled
 * (or non-squircled) child. Use when you can't pass `shadow` directly to
 * `<Squircle>` — e.g. when the child is rendered by a third-party
 * component like base-ui's render prop.
 *
 * The wrapper is `inline-block` by default so it doesn't break inline
 * layouts (Button, Badge). Pass `block` via `className` for full-width
 * surfaces.
 */
export function SquircleShadow({
  shadow,
  className,
  style,
  children,
  as,
  ...rest
}: {
  shadow: SquircleShadowProp
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
  as?: React.ElementType
} & Record<string, unknown>) {
  const scale = useShadowStore((st) => st.scale)
  const resolved = resolveShadow(shadow, scale)
  // The plate traces the wrapped element: the wrapper's first element child.
  const [target, setTarget] = React.useState<HTMLElement | null>(null)
  const wrapperRef = React.useCallback((node: HTMLElement | null) => {
    const child = node ? [...node.children].find((c) => c.getAttribute("data-slot") !== "shadow-plate") : null
    setTarget(child instanceof HTMLElement ? child : null)
  }, [])
  if (!resolved) return <>{children}</>
  return (
    <ShadowWrapper resolved={resolved} target={target} className={className} style={style} as={as} ref={wrapperRef} {...rest}>
      {children}
    </ShadowWrapper>
  )
}

