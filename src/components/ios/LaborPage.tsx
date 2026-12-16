import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import { motion, useReducedMotion } from "motion/react"
import { Card, GroupLabel } from "@/components/ios/list"
import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { StatusPill } from "@/components/ios/DataCard"
import { LaborCard } from "@/components/ios/LaborCard"
import { LABOR_TARGET, TARGET_LINE, average, barFill, chartAt, chartMin, laborWeeks, over, weekLabel, weekRange, type LaborWeek } from "@/data/labor"
import type { Location } from "@/data/locations"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

type Range = "4" | "8" | "13"
const RANGES: { id: Range; label: string }[] = [
  { id: "4", label: "4 Weeks" },
  { id: "8", label: "8 Weeks" },
  { id: "13", label: "13 Weeks" },
]
const CHART_H = 180

const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`

/**
 * The bar chart: one bar a week, oldest first, the target as a dashed line. Drag across it (or use the arrow keys) to
 * pick a week; the picked bar stays solid and the rest fade back. Bars grow to their new heights when the range changes.
 */
function LaborChart({ weeks, picked, onPick }: { weeks: LaborWeek[]; picked: LaborWeek; onPick: (w: LaborWeek) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const at = weeks.indexOf(picked)
  const pickAt = (e: PointerEvent<HTMLDivElement>) => {
    const r = ref.current!.getBoundingClientRect()
    const i = Math.floor(((e.clientX - r.left) / r.width) * weeks.length)
    onPick(weeks[Math.min(weeks.length - 1, Math.max(0, i))])
  }
  const onKey = (e: KeyboardEvent) => {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0
    if (!step) return
    e.preventDefault()
    onPick(weeks[Math.min(weeks.length - 1, Math.max(0, at + step))])
  }
  return (
    <div>
      <div
        ref={ref}
        role="slider"
        tabIndex={0}
        aria-label="Week"
        aria-valuemin={0}
        aria-valuemax={weeks.length - 1}
        aria-valuenow={at}
        aria-valuetext={`Week of ${weekLabel(picked)}, ${picked.pct}%`}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          pickAt(e)
        }}
        onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && pickAt(e)}
        onKeyDown={onKey}
        className="relative flex touch-none items-end gap-1 rounded-[6px] outline-none focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--ring)"
        style={{ height: CHART_H }}
      >
        {weeks.map((w) => (
          <motion.span
            key={w.start.toISOString()}
            className={cn("flex-1 rounded-[4px] transition-opacity duration-150", w === picked ? "opacity-100" : "opacity-35")}
            initial={{ height: 0 }}
            animate={{ height: chartAt(weeks, w.pct) * CHART_H }}
            transition={reduced ? { duration: 0 } : { duration: DURATION.normal, ease: EASE.easeInOut }}
            style={barFill(w)}
          />
        ))}
        <span className="pointer-events-none absolute inset-x-0 h-[1.5px]" style={{ bottom: chartAt(weeks, LABOR_TARGET) * CHART_H, ...TARGET_LINE }}>
          <span className="absolute -top-5 right-0 rounded-[4px] bg-(--db-bg-grouped-secondary) px-1 type-label-medium text-(--db-label-secondary)">{LABOR_TARGET}% target</span>
        </span>
      </div>
      {/* The axis starts above zero so small swings show; say where. */}
      <div className="mt-2 flex justify-between type-label-medium text-(--db-label-secondary)">
        <span>{weekLabel(weeks[0])}</span>
        <span>Axis starts at {chartMin(weeks)}%</span>
        <span>{weekLabel(weeks[weeks.length - 1])}</span>
      </div>
    </div>
  )
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-3 [&+&]:border-t [&+&]:border-(--db-divider-non-opaque)">
      <span className="type-body-large text-(--db-label-vibrant-primary)">{label}</span>
      <span className={cn("type-body-large tabular-nums", tone === "good" ? "text-(--ios-good)" : tone === "bad" ? "text-(--db-destructive)" : "text-(--db-label-secondary)")}>{value}</span>
    </div>
  )
}

/**
 * Labor Percentage, full page: pick how far back to look, then drag across the chart or tap a week in the list to see
 * what it cost, what it sold, and how far it landed from target.
 */
export function LaborPage({ loc }: { loc: Location }) {
  const all = laborWeeks(loc)
  const [range, setRange] = useState<Range>("8")
  const weeks = all.slice(-Number(range))
  const [pickedAt, setPickedAt] = useState(all[all.length - 1].start.getTime())
  // Keep the picked week when the range still includes it; otherwise fall back to the latest.
  const picked = weeks.find((w) => w.start.getTime() === pickedAt) ?? weeks[weeks.length - 1]
  const pick = (w: LaborWeek) => setPickedAt(w.start.getTime())
  const top = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const gap = picked.pct - LABOR_TARGET
  const vsTarget = picked.cost - (picked.sales * LABOR_TARGET) / 100
  const overs = weeks.filter(over).length

  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      {/* What Home's card said, kept here: this week against the target and where the schedule has it ending. */}
      <LaborCard loc={loc} detail />

      <SegmentedControl options={RANGES} value={range} onChange={setRange} />

      <div ref={top} className="scroll-mt-24">
        <Card className="flex flex-col gap-5 p-4">
          <div className="flex flex-col items-start gap-1">
            <span className="type-body-small-emphasized text-(--db-label-secondary)">Week of {weekRange(picked)}</span>
            <span className="type-display-small tabular-nums text-(--db-label-vibrant-primary)">{picked.pct}%</span>
            <span className="flex items-center gap-2">
              <StatusPill good={!over(picked)}>{over(picked) ? "Over target" : "Under target"}</StatusPill>
              <span className="type-body-small text-(--db-label-secondary)">
                {Math.abs(gap).toFixed(1)} points {gap > 0 ? "over" : "under"}
              </span>
            </span>
          </div>
          <LaborChart weeks={weeks} picked={picked} onPick={pick} />
        </Card>
      </div>

      <section>
        <GroupLabel>Week of {weekLabel(picked)}</GroupLabel>
        <Card className="overflow-hidden">
          <Row label="Labor cost" value={money(picked.cost)} />
          <Row label="Sales" value={money(picked.sales)} />
          <Row label="Hours worked" value={picked.hours.toLocaleString("en-US")} />
          <Row label="Versus target" value={`${money(Math.abs(vsTarget))} ${vsTarget > 0 ? "over" : "under"}`} tone={vsTarget > 0 ? "bad" : "good"} />
        </Card>
      </section>

      <section>
        <GroupLabel>
          {RANGES.find((r) => r.id === range)!.label} · {average(weeks)}% average · {overs} over target
        </GroupLabel>
        <Card className="overflow-hidden">
          {[...weeks].reverse().map((w, i) => (
            <button
              key={w.start.toISOString()}
              aria-pressed={w === picked}
              onClick={() => {
                pick(w)
                top.current?.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" })
              }}
              className={cn(
                "flex min-h-11 w-full items-center justify-between gap-3 px-4 py-3 text-left active:bg-(--db-fill-tertiary)",
                i > 0 && "border-t border-(--db-divider-non-opaque)",
                w === picked && "bg-(--db-fill-tertiary)",
              )}
            >
              <span className="type-body-large text-(--db-label-vibrant-primary)">{weekRange(w)}</span>
              <span className="flex items-center gap-2">
                <span aria-hidden className="size-2 rounded-full" style={over(w) ? { backgroundColor: "var(--ios-peach)" } : { backgroundColor: "var(--viz-labor)" }} />
                <span className="type-body-large tabular-nums text-(--db-label-secondary)">{w.pct}%</span>
                <span className="sr-only">{over(w) ? "over target" : "under target"}</span>
              </span>
            </button>
          ))}
        </Card>
      </section>
    </div>
  )
}
