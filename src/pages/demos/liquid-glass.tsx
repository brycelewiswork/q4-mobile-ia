import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from "react"
import { motion, useMotionValue, useMotionValueEvent, type MotionValue } from "motion/react"
import { Glass, glassValue, type GlassOptics } from "@samasante/liquid-glass"
import useMeasure from "react-use-measure"
import { DemoSection } from "@/components/DemoSection"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"
import { LiquidGlass } from "@/components/ui/liquid-glass"
import { GLASS_DEFAULTS, type GlassMaterial, type GlassTone } from "@/components/ui/glass-modes"
import { useTheme } from "next-themes"
import type { DemoEntry } from "./types"

const PHOTO = "/images/album-art/12_charli-xcx_brat.jpg"
const PILL_W = 176
const PILL_H = 56
const PILL_RADIUS = 28
const KEY_STEP = 8

// Same test our LiquidGlass uses to decide whether it can refract.
const isChromium =
  typeof navigator !== "undefined" &&
  /chrome|chromium|edg/i.test(navigator.userAgent) &&
  !/firefox/i.test(navigator.userAgent)

// ── Controls ──────────────────────────────────────────────────────────────────

type Control<K extends string> = { key: K; label: string; min: number; max: number; step: number }
type ControlGroup<K extends string> = { title: string; controls: Control<K>[] }

type OurKey = keyof Omit<GlassMaterial, "fills">

// Ranges mirror the Liquid Glass playground's dials (/components/liquid-glass).
const OUR_GROUPS: ControlGroup<OurKey>[] = [
  {
    title: "Refraction",
    controls: [
      { key: "strength", label: "Strength", min: 0, max: 150, step: 1 },
      { key: "blur", label: "Blur", min: 0, max: 40, step: 1 },
      { key: "frost", label: "Frost", min: 0, max: 1, step: 0.05 },
      { key: "bevel", label: "Bevel", min: 0.1, max: 1, step: 0.05 },
      { key: "thickness", label: "Thickness", min: 0, max: 200, step: 5 },
      { key: "depth", label: "Depth", min: 0, max: 0.5, step: 0.01 },
      { key: "cornerSmoothing", label: "Corner smoothing", min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    title: "Edge light",
    controls: [
      { key: "lightStrength", label: "Light", min: 0, max: 1, step: 0.02 },
      { key: "edgeWidth", label: "Edge width", min: 0.5, max: 24, step: 0.5 },
      { key: "specularAngle", label: "Light angle", min: 0, max: 360, step: 5 },
      { key: "specularGlow", label: "Glow", min: 0, max: 30, step: 0.5 },
      { key: "specularBacklight", label: "Backlight", min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    title: "Elevation",
    controls: [
      { key: "shadowOffsetX", label: "Shadow X", min: -40, max: 40, step: 1 },
      { key: "shadowOffsetY", label: "Shadow Y", min: -40, max: 40, step: 1 },
      { key: "shadowBlur", label: "Shadow blur", min: 0, max: 100, step: 1 },
      { key: "shadowSpread", label: "Shadow spread", min: -40, max: 40, step: 1 },
    ],
  },
]

type TheirKey =
  | "strength"
  | "depth"
  | "curvature"
  | "dispersion"
  | "bend"
  | "bendWidth"
  | "sheen"
  | "sheenWidth"
  | "specular"
  | "sheenAngle"
  | "glow"
  | "frost"
  | "brightness"

// Ranges mirror the playground on glass.samasante.com; defaults are the
// library's own (DEFAULT_LENS_PARAMS), which is what <Glass> uses with no optics.
const THEIR_DEFAULTS: Pick<GlassOptics, TheirKey> = {
  strength: 0.06,
  depth: 0.65,
  curvature: 0.6,
  dispersion: 0.5,
  bend: 0,
  bendWidth: 0.16,
  sheen: 0.3,
  sheenWidth: 3,
  specular: 1,
  sheenAngle: 45,
  glow: 0.12,
  frost: 0.5,
  brightness: 0.1,
}

const THEIR_GROUPS: ControlGroup<TheirKey>[] = [
  {
    title: "Refraction",
    controls: [
      { key: "strength", label: "Strength", min: 0, max: 0.3, step: 0.01 },
      { key: "depth", label: "Depth", min: 0, max: 1, step: 0.05 },
      { key: "curvature", label: "Curvature", min: 0, max: 1, step: 0.05 },
      { key: "dispersion", label: "Dispersion", min: 0, max: 2, step: 0.05 },
      { key: "bend", label: "Bend", min: 0, max: 1, step: 0.05 },
      { key: "bendWidth", label: "Bend width", min: 0.04, max: 0.3, step: 0.01 },
    ],
  },
  {
    title: "Light",
    controls: [
      { key: "sheen", label: "Sheen", min: 0, max: 2, step: 0.05 },
      { key: "sheenWidth", label: "Sheen width", min: 1, max: 10, step: 0.5 },
      { key: "specular", label: "Specular", min: 0, max: 2.5, step: 0.05 },
      { key: "sheenAngle", label: "Light angle", min: 0, max: 180, step: 5 },
      { key: "glow", label: "Glow", min: 0, max: 1, step: 0.05 },
    ],
  },
  {
    title: "Surface",
    controls: [
      { key: "frost", label: "Frost", min: 0, max: 12, step: 0.5 },
      { key: "brightness", label: "Brightness", min: 0, max: 0.7, step: 0.05 },
    ],
  },
]

const decimals = (step: number) => (step >= 1 ? 0 : String(step).split(".")[1]?.length ?? 0)

function Controls<K extends string>({
  groups,
  values,
  onChange,
  onReset,
}: {
  groups: ControlGroup<K>[]
  values: Record<K, number>
  onChange: (key: K, value: number) => void
  onReset: () => void
}) {
  return (
    <div className="space-y-stack-s">
      {groups.map((group) => (
        <div key={group.title} className="space-y-stack-3xs">
          <p className="text-control-sm text-label-secondary">{group.title}</p>
          {group.controls.map((c) => (
            <div key={c.key} className="grid grid-cols-[7.5rem_minmax(0,1fr)_2.5rem] items-center gap-inline-s">
              <span className="text-control-sm text-label">{c.label}</span>
              <Slider
                min={c.min}
                max={c.max}
                step={c.step}
                value={[values[c.key]]}
                onValueChange={(v) => onChange(c.key, v[0])}
                thumbLabels={[c.label]}
              />
              <span className="text-right font-mono text-xs text-label-secondary tabular-nums">
                {values[c.key].toFixed(decimals(c.step))}
              </span>
            </div>
          ))}
        </div>
      ))}
      <Button variant="outline" size="sm" onClick={onReset} className="relative after:absolute after:-inset-2">
        Reset
      </Button>
    </div>
  )
}

// ── Dragging ──────────────────────────────────────────────────────────────────

/** Arrow keys move the pill too, so dragging isn't pointer-only. */
function useKeyboardNudge(x: MotionValue<number>, y: MotionValue<number>, stage: { width: number; height: number }) {
  return (e: KeyboardEvent) => {
    const dx = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
    const dy = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
    if (!dx && !dy) return
    e.preventDefault()
    const step = e.shiftKey ? KEY_STEP * 4 : KEY_STEP
    const mx = Math.max(0, (stage.width - PILL_W) / 2)
    const my = Math.max(0, (stage.height - PILL_H) / 2)
    x.set(Math.max(-mx, Math.min(mx, x.get() + dx * step)))
    y.set(Math.max(-my, Math.min(my, y.get() + dy * step)))
  }
}

/** The draggable pill, centered in its stage. `children` is its face. */
function DragPill({
  stageRef,
  x,
  y,
  onKeyDown,
  children,
}: {
  stageRef: RefObject<HTMLDivElement | null>
  x: MotionValue<number>
  y: MotionValue<number>
  onKeyDown: (e: KeyboardEvent) => void
  children: ReactNode
}) {
  return (
    <motion.div
      drag
      dragConstraints={stageRef}
      dragElastic={0}
      dragMomentum={false}
      style={{ x, y, width: PILL_W, height: PILL_H, borderRadius: PILL_RADIUS }}
      tabIndex={0}
      role="button"
      aria-label="Glass pill. Drag, or use the arrow keys, to move it."
      onKeyDown={onKeyDown}
      className="absolute inset-0 m-auto cursor-grab touch-none outline-none select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing"
    >
      {children}
    </motion.div>
  )
}

function Caption({ title, note }: { title: string; note: string }) {
  return (
    <div className="space-y-stack-3xs">
      <p className="text-control font-medium text-label">{title}</p>
      <p className="text-caption text-label-secondary">{note}</p>
    </div>
  )
}

// ── The two glasses ───────────────────────────────────────────────────────────

/** Ours: refracts the real backdrop behind it (backdrop-filter). */
function Ours() {
  // Start from the same preset `mode="clear"` uses, for the current theme; the
  // sliders hold only what you've changed on top of it.
  const { resolvedTheme } = useTheme()
  const tone: GlassTone = resolvedTheme === "dark" ? "dark" : "light"
  const [overrides, setOverrides] = useState<Partial<GlassMaterial>>({})
  const material: GlassMaterial = { ...GLASS_DEFAULTS.clear[tone], ...overrides }
  const [measureRef, stage] = useMeasure()
  const stageRef = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const onKeyDown = useKeyboardNudge(x, y, stage)

  return (
    <div className="space-y-stack-s">
      <div
        ref={(node) => {
          stageRef.current = node
          measureRef(node)
        }}
        className="relative aspect-square w-full overflow-hidden rounded-2xl"
        style={{ backgroundImage: `url(${PHOTO})`, backgroundSize: "cover", backgroundPosition: "center" }}
      >
        <DragPill stageRef={stageRef} x={x} y={y} onKeyDown={onKeyDown}>
          {/* `material` only takes effect alongside `mode`. */}
          <LiquidGlass
            mode="clear"
            tone={tone}
            material={material}
            radius={PILL_RADIUS}
            className="flex size-full items-center justify-center text-control font-semibold text-neutral-900"
          >
            Liquid Glass
          </LiquidGlass>
        </DragPill>
      </div>
      <Caption
        title="Ours · LiquidGlass"
        note={
          isChromium
            ? "Bends whatever is behind it. Refracting now (Chromium)."
            : "Bends whatever is behind it, in Chromium only. This browser gets a frosted blur."
        }
      />
      <Controls
        groups={OUR_GROUPS}
        values={material}
        onChange={(key, value) => setOverrides((o) => ({ ...o, [key]: value }))}
        onReset={() => setOverrides({})}
      />
    </div>
  )
}

/** Theirs: bends a copy it owns (here, the photo itself), in every browser. */
function Theirs() {
  const [optics, setOptics] = useState(THEIR_DEFAULTS)
  const [measureRef, stage] = useMeasure()
  const stageRef = useRef<HTMLDivElement>(null)
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const onKeyDown = useKeyboardNudge(x, y, stage)
  // <Glass> takes the lens centre as a 0–1 fraction; follow the drag offset.
  const cx = useMemo(() => glassValue(0.5), [])
  const cy = useMemo(() => glassValue(0.5), [])
  useMotionValueEvent(x, "change", (v) => stage.width && cx.set(0.5 + v / stage.width))
  useMotionValueEvent(y, "change", (v) => stage.height && cy.set(0.5 + v / stage.height))

  return (
    <div className="space-y-stack-s">
      <div
        ref={(node) => {
          stageRef.current = node
          measureRef(node)
        }}
        className="relative aspect-square w-full overflow-hidden rounded-2xl"
      >
        {/* size + center = an in-place lens over its own children; size alone
            just sizes a backdrop-filter box (Chromium-only, like ours). */}
        <Glass size={[PILL_W, PILL_H]} radius={PILL_RADIUS} center={{ x: cx, y: cy }} optics={optics}>
          <img src={PHOTO} alt="" draggable={false} className="block aspect-square w-full object-cover" />
        </Glass>
        <DragPill stageRef={stageRef} x={x} y={y} onKeyDown={onKeyDown}>
          <span className="flex size-full items-center justify-center text-control font-semibold text-neutral-900">
            Liquid Glass
          </span>
        </DragPill>
      </div>
      <Caption
        title="Theirs · @samasante/liquid-glass"
        note="Bends content it wraps or is given a copy of, in every browser. Can't see the live page behind it."
      />
      <Controls
        groups={THEIR_GROUPS}
        values={optics}
        onChange={(key, value) => setOptics((o) => ({ ...o, [key]: value }))}
        onReset={() => setOptics(THEIR_DEFAULTS)}
      />
    </div>
  )
}

function LiquidGlassDemo() {
  return (
    <DemoSection title="Liquid glass" lib="@samasante/liquid-glass" docsUrl="https://glass.samasante.com/?view=docs">
      <p className="text-body text-label-secondary">
        Ours is the default for glass over live UI (nav bars, sheets, toolbars). Reach for{" "}
        <code>&lt;Glass&gt;</code> for glass over video or canvas, lenses that follow the cursor, or
        when refraction must work in Safari and Firefox. Drag either pill to see what it bends.
      </p>
      <div className="grid gap-gutter-m sm:grid-cols-2">
        <Ours />
        <Theirs />
      </div>
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "@samasante/liquid-glass",
  role: "cross-browser glass lens",
  docsUrl: "https://glass.samasante.com/?view=docs",
  Component: LiquidGlassDemo,
}
export default entry
