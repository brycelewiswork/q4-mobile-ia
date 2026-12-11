import { useEffect, useId, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import { MORPH, type ActionIcon, type ShiftTimelineViewState } from "../types"
import { ActionIconView, FG, SMOOTH, TYPE, stopSymbol } from "../ui"

/**
 * Swift `ShiftTimelineView`: the shift as a track, a node at its start and end, a stop for each break,
 * and a solid fill for how far along it is. Where the fill reaches a node, the two join in one shape.
 */

const NODE = 28
const RADIUS = NODE / 2
const DOT = 4
const BAR = 10
/** How round the curve between a node and the bar is. */
const NECK = 6
/** `.animation(.smooth(duration: 0.8), value: timeline)`. */
const MOVE = { duration: 0.8, ease: SMOOTH }
const CSS_MOVE = "800ms cubic-bezier(0.22, 1, 0.36, 1)"

const clamp01 = (v: number) => Math.min(Math.max(v, 0), 1)
/** Node centers run from one node's radius in from each edge. */
const position = (width: number, share: number) => RADIUS + (width - 2 * RADIUS) * clamp01(share)

export function ShiftTimelineView({ timeline }: { timeline: ShiftTimelineViewState }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  // useId's colons don't survive `url(#…)`.
  const maskId = `track${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  const fillMaskId = `${maskId}fill`
  const reduce = useReducedMotion()

  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    setWidth(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // The fill's end is the shape's one animatable value (Swift `animatableData`), so it grows along the bar.
  const progressMV = useMotionValue(timeline.progress)
  const [progress, setProgress] = useState(timeline.progress)
  useMotionValueEvent(progressMV, "change", setProgress)
  useEffect(() => {
    if (reduce) {
      progressMV.set(timeline.progress)
      return
    }
    const controls = animate(progressMV, timeline.progress, MOVE)
    return () => controls.stop()
  }, [timeline.progress, progressMV, reduce])

  const stops = timeline.stops
  const shares = stops.map((_, i) => (i + 1) / (stops.length + 1))
  // The stops the fill joins: the start once clocked in, each break taken or being taken, and the end once clocked out.
  const solidNodes = [
    ...(timeline.hasStarted ? [0] : []),
    ...shares.filter((_, i) => stops[i].state !== "upcoming"),
    ...(timeline.hasFinished ? [1] : []),
  ]
  const taken = stops.filter((s) => s.state === "taken").length
  const hours = [timeline.startLabel, timeline.endLabel].filter(Boolean).join(" – ")

  return (
    <div className="flex flex-col gap-2" role="img" aria-label={`Shift ${hours}, ${taken} of ${stops.length} breaks taken`}>
      <div ref={box} className="relative w-full" style={{ height: NODE }}>
        {width > 0 && (
          <>
            <svg aria-hidden width={width} height={NODE} className="absolute inset-0 overflow-visible">
              <defs>
                <mask id={maskId}>
                  <path d={trackPath(width, 0, 1, [0, 1])} fill="white" />
                </mask>
              </defs>
              {/* `.fill.tertiary` is translucent, so the track is one masked shape rather than overlapping pieces. */}
              <rect width={width} height={NODE} mask={`url(#${maskId})`} style={{ fill: "var(--db-fill-tertiary)" }} />
            </svg>

            <AnimatePresence initial={false}>
              {stops.map((stop, i) =>
                stop.state === "upcoming" ? (
                  <motion.span
                    key={`dot-${i}`}
                    aria-hidden
                    className="absolute rounded-full bg-(--db-label-secondary)"
                    style={{ width: DOT, height: DOT, left: position(width, shares[i]) - DOT / 2, top: RADIUS - DOT / 2 }}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={MOVE}
                  />
                ) : null,
              )}
            </AnimatePresence>

            <AnimatePresence initial={false}>
              {timeline.hasStarted && (
                <motion.svg
                  key="fill"
                  aria-hidden
                  width={width}
                  height={NODE}
                  className="absolute inset-0 overflow-visible"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={MOVE}
                >
                  <defs>
                    <mask id={fillMaskId}>
                      <path d={trackPath(width, 0, progress, solidNodes)} fill="white" />
                    </mask>
                  </defs>
                  <rect width={width} height={NODE} mask={`url(#${fillMaskId})`} style={{ fill: "var(--db-label-vibrant-primary)" }} />
                </motion.svg>
              )}
            </AnimatePresence>

            <Node icon={{ image: "dbTimeClock" }} solid={timeline.hasStarted} layoutId={MORPH.start} x={position(width, 0)} />
            <Node icon={{ image: "dbTimeClock" }} solid={timeline.hasFinished} layoutId={MORPH.end} x={position(width, 1)} />
            <AnimatePresence initial={false}>
              {stops.map((stop, i) =>
                stop.state !== "upcoming" ? (
                  <Node
                    key={`break-${i}`}
                    icon={{ symbol: stopSymbol(stop.kind) }}
                    solid
                    layoutId={MORPH.breakNode(i)}
                    x={position(width, shares[i])}
                    pops
                  />
                ) : null,
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {(timeline.startLabel || timeline.endLabel) && (
        <div className={cn("flex justify-between", TYPE.captionBold, FG.secondary)}>
          <span>{timeline.startLabel ?? ""}</span>
          <span>{timeline.endLabel ?? ""}</span>
        </div>
      )}
    </div>
  )
}

/**
 * A node with its icon. A solid one is a circle of its own over the track's shape, so it can move on its
 * own to the end of day's timeline (`layoutId`, Swift `TimelineMorph`).
 */
function Node({ icon, solid, layoutId, x, pops }: { icon: ActionIcon; solid: boolean; layoutId: string; x: number; pops?: boolean }) {
  return (
    <motion.div
      layoutId={layoutId}
      aria-hidden
      className="absolute top-0 flex items-center justify-center"
      style={{ left: x - RADIUS, width: NODE, height: NODE }}
      initial={pops ? { scale: 0, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      exit={pops ? { scale: 0, opacity: 0 } : undefined}
      transition={{ ...MOVE, layout: MOVE }}
    >
      <span
        className="absolute inset-0 rounded-full bg-(--db-label-vibrant-primary)"
        style={{ opacity: solid ? 1 : 0, transition: `opacity ${CSS_MOVE}` }}
      />
      {/* Dark on a solid node, faint on the track. */}
      <span
        className={cn("relative flex", solid ? "text-black/85" : FG.secondary)}
        style={{ transition: `color ${CSS_MOVE}` }}
      >
        {/* Designbase `Icon(.small)` is 16pt; the break symbols are 12pt semibold. */}
        {"image" in icon ? <ActionIconView icon={icon} size={16} /> : <ActionIconView icon={icon} size={13} stroke={2.4} />}
      </span>
    </motion.div>
  )
}

// MARK: - Track shape

/**
 * Swift `ShiftTrackShape`: a bar with round nodes on it, as one outline. Each node meets the bar in a
 * curve rather than a corner, the way a drop of water meets a stem, so the fill reads as one piece as it
 * reaches a node. The pieces overlap with mixed winding, so draw it as a mask (white), never as a plain fill.
 */
function trackPath(width: number, barStart: number, barEnd: number, nodes: number[]): string {
  const mid = RADIUS
  const halfBar = BAR / 2
  const barLeft = position(width, barStart)
  const barRight = position(width, barEnd)
  const parts: string[] = []

  if (barRight > barLeft) parts.push(capsule(barLeft - halfBar, mid - halfBar, barRight - barLeft + BAR, BAR))

  // Where the neck's curve leaves the node and where it lands on the bar.
  const rise = halfBar + NECK
  const reach = Math.sqrt(Math.max((RADIUS + NECK) ** 2 - rise ** 2, 0))

  for (const share of nodes) {
    const center = position(width, share)
    parts.push(circle(center, mid, RADIUS))
    if (barRight >= center + reach && barLeft <= center) parts.push(neck(center, mid, reach, 1))
    if (barLeft <= center - reach && barRight >= center) parts.push(neck(center, mid, reach, -1))
  }
  return parts.join(" ")
}

const f = (n: number) => n.toFixed(2)

function capsule(x: number, y: number, w: number, h: number) {
  const r = h / 2
  return `M${f(x + r)} ${f(y)}H${f(x + w - r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + w - r)} ${f(y + h)}H${f(x + r)}A${f(r)} ${f(r)} 0 0 1 ${f(x + r)} ${f(y)}Z`
}

function circle(cx: number, cy: number, r: number) {
  return `M${f(cx - r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx + r)} ${f(cy)}A${f(r)} ${f(r)} 0 1 0 ${f(cx - r)} ${f(cy)}Z`
}

/**
 * The filled curve between a node and the bar on one side (1 right, -1 left), above and below the bar: a
 * quadratic whose control point is where the node's tangent meets the bar's edge, close to a true fillet.
 */
function neck(center: number, mid: number, reach: number, side: number) {
  const halfBar = BAR / 2
  const rise = halfBar + NECK
  const scale = RADIUS / (RADIUS + NECK)
  let d = ""
  for (const vertical of [-1, 1]) {
    const barEdge = mid + vertical * halfBar
    const onNode = { x: center + side * reach * scale, y: mid + vertical * rise * scale }
    const onBar = { x: center + side * reach, y: barEdge }
    const step = (barEdge - onNode.y) / (-vertical * reach)
    const control = { x: onNode.x + step * side * rise, y: barEdge }
    d += `M${f(center)} ${f(mid)}L${f(onNode.x)} ${f(onNode.y)}Q${f(control.x)} ${f(control.y)} ${f(onBar.x)} ${f(onBar.y)}L${f(onBar.x)} ${f(mid)}Z`
  }
  return d
}
