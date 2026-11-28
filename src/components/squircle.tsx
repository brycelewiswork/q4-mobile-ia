import * as React from "react"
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
// Builds stacked `drop-shadow()` filters with progressively larger offsets,
// wider blurs, and decreasing opacities — mimicking a real penumbra. Applied
// via `filter:` on a wrapper so the shadow follows the squircled child's
// silhouette (Chrome can't paint drop-shadow outside a clip-path on the same
// element).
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

// Preset tiers aligned with Tailwind v4's shadow scale (2xs → 2xl).
export const SQUIRCLE_SHADOW = {
  "2xs": buildShadow({ elevation: 0.5 }),
  xs:    buildShadow({ elevation: 1 }),
  sm:    buildShadow({ elevation: 1.5 }),
  md:    buildShadow({ elevation: 2.5 }),
  lg:    buildShadow({ elevation: 3.5 }),
  xl:    buildShadow({ elevation: 4.5 }),
  "2xl": buildShadow({ elevation: 5 }),
} as const

export type SquircleShadowKey = keyof typeof SQUIRCLE_SHADOW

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

type SquircleShadowProp = boolean | SquircleShadowKey | string

type SquircleProps = SquircleOptions & {
  as?: React.ElementType
  children?: React.ReactNode
  className?: string
  /**
   * Elevation. `true` uses `md`. Pass a key for a preset, or any custom
   * `filter` value (e.g. `"drop-shadow(0 4px 8px ...)"`).
   *
   * When set, the wrapper component switches from a single clip-path'd
   * element to a parent (filter) + child (clip-path) pair, since the two
   * don't visibly coexist on the same element.
   */
  shadow?: SquircleShadowProp
  /** Class applied to the outer shadow wrapper (only used when `shadow`). */
  shadowClassName?: string
  // Allow any additional HTML/data attributes through.
  [key: string]: unknown
}

function resolveShadow(shadow: SquircleShadowProp | undefined): string | undefined {
  if (!shadow) return undefined
  if (shadow === true) return SQUIRCLE_SHADOW.md
  if (typeof shadow === "string" && shadow in SQUIRCLE_SHADOW) {
    return SQUIRCLE_SHADOW[shadow as SquircleShadowKey]
  }
  return shadow as string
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

    // Callback ref: re-applies when the element itself changes (e.g. `as`
    // swaps the tag) or when any corner option changes (`key`).
    const cleanupRef = React.useRef<(() => void) | null>(null)
    const refCallback = React.useCallback(
      (el: HTMLElement | null) => {
        cleanupRef.current?.()
        cleanupRef.current = el ? applySquircle(el, optionsRef.current) : null
        const fwd = forwardedRef.current
        if (typeof fwd === "function") fwd(el)
        else if (fwd) fwd.current = el
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
      [key],
    )

    const filterValue = resolveShadow(shadow as SquircleShadowProp | undefined)
    // `As` is polymorphic and receives arbitrary pass-through props.
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const Tag = As as any
    const inner = <Tag ref={refCallback} {...rest} />
    if (!filterValue) return inner
    // `filter` doesn't apply to `display: contents` elements, so the wrapper
    // has to take up box. Default to `inline-block` so it doesn't force
    // block layout around inline use; pass `shadowClassName` (e.g. "block w-full")
    // to override for block-level surfaces like Card.
    return (
      <div
        data-squircle-shadow=""
        className={shadowClassName as string | undefined}
        style={{ filter: filterValue, display: "inline-block" }}
      >
        {inner}
      </div>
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
  as: As = "div",
  ...rest
}: {
  shadow: boolean | SquircleShadowKey | string
  className?: string
  style?: React.CSSProperties
  children: React.ReactNode
  as?: React.ElementType
} & Record<string, unknown>) {
  const filterValue = resolveShadow(shadow)
  if (!filterValue) return <>{children}</>
  // `As` is a polymorphic element type; rendered with arbitrary pass-through
  // props (`...rest`, data attributes) its props collapse to `never`. Cast
  // through `any`, mirroring the `Tag` cast in `<Squircle>`.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const Tag = As as any
  return (
    <Tag
      data-squircle-shadow=""
      className={className}
      style={{ filter: filterValue, display: "inline-block", ...style }}
      {...rest}
    >
      {children}
    </Tag>
  )
}

