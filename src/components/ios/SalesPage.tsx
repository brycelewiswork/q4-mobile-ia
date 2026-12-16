import { useLayoutEffect, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { Card } from "@/components/ios/list"
import { Figure } from "@/components/ios/DataCard"
import { PaceChart, SalesCard } from "@/components/ios/SalesCard"
import type { Location } from "@/data/locations"
import { PACE_FILL, SALES_FILL, WEEKDAYS, compactDollars, dollars, niceTop, percent, periodStart, projectedPoints, salesPeriod, type SalesPeriod } from "@/data/sales"
import { useNowHours } from "@/lib/useNowHours"
import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { MONTHS } from "@/lib/dates"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]
const AXIS_W = "w-9"

/** The width of an element, kept current: the pace chart draws in real pixels so its line and dot don't stretch. A
 * callback ref, so it follows the element if it's replaced. */
function useWidth<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [el])
  return [setEl, width] as const
}

/** An axis amount, short and without the $: 0, 500, 2k, 2.5k, 120k, 6M. */
const axisLabel = (t: number) =>
  t >= 1_000_000 ? `${+(t / 1_000_000).toFixed(1)}M` : t >= 1000 ? `${+(t / 1000).toFixed(1)}k` : String(t)

/** Gridlines at zero, half and the top, with their labels on the right as the y-axis. Children draw inside the plot. */
function Plot({ top, height, children, label }: { top: number; height: number; children: ReactNode; label: string }) {
  const ticks = [top, top / 2, 0]
  return (
    <div className="flex gap-2">
      <div role="img" aria-label={label} className="relative min-w-0 flex-1" style={{ height }}>
        {ticks.map((t) => (
          <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-(--db-divider-non-opaque) opacity-50" style={{ top: `${100 - (t / top) * 100}%` }} />
        ))}
        {children}
      </div>
      <div aria-hidden className={cn("relative shrink-0 type-body-small tabular-nums text-(--db-label-secondary)", AXIS_W)} style={{ height }}>
        {ticks.map((t) => (
          <span key={t} className="absolute left-0 -translate-y-1/2 leading-none" style={{ top: `${100 - (t / top) * 100}%` }}>
            {/* No $: the figure above says it's sales, and the bare numbers keep the axis quiet. */}
            {axisLabel(t)}
          </span>
        ))}
      </div>
    </div>
  )
}

/** Labels at points along a plot (0 is its left edge, 1 its right), each centered on its point. */
function AxisLabels({ marks, strong }: { marks: { at: number; label: string }[]; strong?: number }) {
  return (
    <div aria-hidden className="mt-1.5 flex gap-2">
      <div className="relative h-4 min-w-0 flex-1">
        {marks.map((m, i) => (
          <span
            key={i}
            className={cn("absolute top-0 -translate-x-1/2 whitespace-nowrap type-body-small", i === strong ? "font-semibold text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)")}
            style={{ left: `${m.at * 100}%` }}
          >
            {m.label}
          </span>
        ))}
      </div>
      <div className={cn("shrink-0", AXIS_W)} />
    </div>
  )
}

const PERIODS: { id: SalesPeriod; label: string; noun: string }[] = [
  { id: "day", label: "Day", noun: "day" },
  { id: "week", label: "Week", noun: "week" },
  { id: "month", label: "Month", noun: "month" },
  { id: "quarter", label: "Quarter", noun: "quarter" },
  { id: "year", label: "Year", noun: "year" },
]

/** What one bar is for each period: an hour of a day, a day of a week or month, a week of a quarter, a month of a year. */
const UNIT: Record<SalesPeriod, string> = { day: "hour", week: "day", month: "day", quarter: "week", year: "month" }
const hourLabel = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`

/** Where the chart labels go: every six hours for a day, each weekday for a week, each Monday's date for a month, each month for a quarter or a year. */
function periodMarks(period: SalesPeriod, days: number): { at: number; label: string }[] {
  const start = periodStart(period)
  const date = (i: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
  const mid = (i: number, len = 1) => (i + len / 2) / days
  if (period === "day") return [6, 12, 18].map((h) => ({ at: h / 24, label: `${h % 12 || 12}${h < 12 ? "a" : "p"}` }))
  if (period === "week") return DAY_LETTERS.map((label, i) => ({ at: mid(i), label }))
  if (period === "month") {
    return Array.from({ length: days }, (_, i) => i)
      .filter((i) => date(i).getDay() === 1)
      .map((i) => ({ at: mid(i), label: String(date(i).getDate()) }))
  }
  const count = period === "year" ? 12 : 3
  return Array.from({ length: count }, (_, m) => m).map((m) => {
    const first = new Date(start.getFullYear(), start.getMonth() + m, 1)
    const next = new Date(start.getFullYear(), start.getMonth() + m + 1, 1)
    const i = Math.round((first.getTime() - start.getTime()) / 86_400_000)
    const len = Math.round((next.getTime() - first.getTime()) / 86_400_000)
    return { at: mid(i, len), label: first.toLocaleDateString("en-US", { month: period === "year" ? "narrow" : "short" }) }
  })
}

/** A card with its title, its chart, then the sentence that says what the chart means, under it. */
function ChartCard({ title, figure, children, summary }: { title: string; /** The card's headline number, under the title as the hero's is. */ figure?: ReactNode; children: ReactNode; summary: ReactNode }) {
  return (
    <Card className="flex flex-col gap-5 p-4">
        {/* The title sits inside, like the hero's, not as a group label above. */}
        <div className="flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">{title}</span>
          {figure}
        </div>
        {children}
        <div className="h-px w-full bg-(--db-divider-non-opaque)" />
        <p className="type-body-medium text-(--ios-label)">{summary}</p>
      </Card>
  )
}

/** One bar on the hero chart: a day, or for a quarter a week. Spans and positions are in days from the period's start. */
type Bucket = { start: number; len: number; usual: number; actual?: number; projected?: number; running: boolean; name: string }

/**
 * The hero chart's bars: an hour each for a day, a day each for a week or a month, a week each for a quarter and a month
 * each for a year (a day a bar would be too thin). Spans still to come carry only their usual amount.
 */
function buckets(period: SalesPeriod, usual: number[], actual: number[], projected?: number[]): Bucket[] {
  const start = periodStart(period)
  const date = (i: number) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
  const today = actual.length - 1
  const dayName = (i: number) => (period === "week" ? WEEKDAYS[i] : date(i).toLocaleDateString("en-US", { month: "short", day: "numeric" }))
  if (period === "day" || period === "week" || period === "month") {
    return usual.map((u, i) => ({ start: i, len: 1, usual: u, actual: i <= today ? actual[i] : undefined, projected: projected && projected[i] > 0 ? projected[i] : undefined, running: i === today, name: period === "day" ? hourLabel(i) : dayName(i) }))
  }
  // A quarter in calendar weeks, Monday to Sunday (its first and last may be short); a year in months.
  const opens = (i: number) => (period === "year" ? date(i).getDate() === 1 : date(i).getDay() === 1)
  const name = (i: number) => (period === "year" ? MONTHS[date(i).getMonth()] : `the week of ${dayName(i)}`)
  const out: Bucket[] = []
  usual.forEach((u, i) => {
    const b = out[out.length - 1]
    if (!b || opens(i)) out.push({ start: i, len: 1, usual: u, actual: i <= today ? actual[i] : undefined, running: i === today, name: name(i) })
    else {
      b.len += 1
      b.usual += u
      if (i <= today) b.actual = (b.actual ?? 0) + actual[i]
      if (i === today) b.running = true
    }
  })
  return out
}

/**
 * Sales in full, for this week, month or quarter. The hero is the period's days (a quarter's weeks) one by one against
 * a usual day, since that's how the time reads. Under it, the pace: the running total against where the last four
 * periods stood, and where it's headed.
 */
export function SalesPage({ loc }: { loc: Location }) {
  const [period, setPeriod] = useState<SalesPeriod>("day")
  const clock = useNowHours()
  const w = salesPeriod(loc, period, clock)
  const [plotRef, plotW] = useWidth<HTMLDivElement>()
  if (!w) {
    return <p className="px-4 pt-6 text-center type-body-medium text-(--db-label-secondary)">Connect a point of sale to see sales here.</p>
  }
  const noun = PERIODS.find((p) => p.id === period)!.noun
  const ahead = w.vsUsual >= 0
  const days = w.usualCum.length - 1
  const marks = periodMarks(period, days)
  // The label for today's stretch: today's weekday, its week's Monday, its month: whichever label sits nearest today.
  const now = (w.today + 0.5) / days
  const strong = marks.reduce((at, m, i) => (Math.abs(m.at - now) < Math.abs(marks[at].at - now) ? i : at), 0)

  const bars = buckets(period, w.usual, w.actual, w.projected)
  const unit = UNIT[period]
  const barTop = niceTop(Math.max(...bars.map((b) => Math.max(b.usual, b.actual ?? 0, b.projected ?? 0))))
  // Only finished spans count toward beating usual (the one still running would always look short), and only ones that
  // usually sell something: a closed hour isn't a win.
  const done = bars.filter((b) => b.actual !== undefined && !b.running && b.usual > 0)
  const beat = done.filter((b) => b.actual! >= b.usual).length
  const best = done.reduce<Bucket | undefined>((m, b) => (!m || b.actual! > m.actual! ? b : m), undefined)
  const BAR_H = 120

  const paceTop = niceTop(Math.max(...w.bandHigh.map((v, i) => v + (v - w.bandLow[i]) / 2), ...w.actualCum, ...projectedPoints(w).map((p) => p.value)))
  const PACE_H = BAR_H

  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      {/* What Home's card said, kept here: today against a usual day. */}
      <SalesCard loc={loc} detail />

      {/* One letter each, heavier than the control's default so a single letter holds its segment; the full name is for screen readers. */}
      <SegmentedControl
        options={PERIODS.map((p) => ({ id: p.id, ariaLabel: p.label, label: <span className={p.id === period ? "font-bold" : "font-semibold"}>{p.label[0]}</span> }))}
        value={period}
        onChange={setPeriod}
      />

      <Card className="flex flex-col gap-5 p-4">
        <div className="flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">Sales</span>
          {/* The digits wear the bars' gradient; the $ keeps its gray. */}
          <span className="type-headline-medium tabular-nums"><Figure fill={SALES_FILL}>{dollars(w.weekToDate)}</Figure></span>
        </div>
        {/* Switching Day / Week / Month crossfades the chart: the old one stays put and fades out while the new one
            fades in over it, both in the same grid cell, so the card never jumps. */}
        <div className="grid">
          <AnimatePresence initial={false}>
            <motion.div
              key={period}
              className="[grid-area:1/1]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: DURATION.normal, ease: EASE.standard }}
            >
              <Plot top={barTop} height={BAR_H} label={bars.filter((b) => b.actual !== undefined).map((b) => `${b.name}: ${dollars(b.actual!)}, usual ${dollars(b.usual)}`).join(". ") + (period === "day" ? `. Projected for the day: ${dollars(w.pace)}.` : "")}>
                {bars.map((b, i) => (
                  <span
                    key={i}
                    className="absolute bottom-0 h-full"
                    style={{ left: `${(b.start / days) * 100}%`, width: `${(b.len / days) * 100}%`, paddingInline: period === "month" || period === "day" ? 1 : 3 }}
                  >
                    <span className="relative block h-full">
                      {/* The usual amount, gray, behind; the actual in front, so a short day leaves gray showing above it. The one still running is lighter. */}
                      <span className="absolute inset-x-0 bottom-0 rounded-t-[4px] bg-(--db-fill-secondary)" style={{ height: `${(b.usual / barTop) * 100}%` }} />
                      {/* What's still to come today at its pace, faint, over the gray; the hour now running fills in as the clock moves. */}
                      {b.projected !== undefined && (
                        <span className="absolute inset-x-0 bottom-0 rounded-t-[4px] opacity-30" style={{ height: `${(b.projected / barTop) * 100}%`, backgroundImage: SALES_FILL }} />
                      )}
                      {b.actual !== undefined && b.actual > 0 && (
                        <span className={cn("absolute inset-x-0 bottom-0 rounded-t-[4px]", b.running && "opacity-50")} style={{ height: `${(b.actual / barTop) * 100}%`, backgroundImage: SALES_FILL }} />
                      )}
                    </span>
                  </span>
                ))}
              </Plot>
              <AxisLabels marks={marks} strong={strong} />
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="h-px w-full bg-(--db-divider-non-opaque)" />
        <p className="type-body-medium text-(--ios-label)">
          {done.length === 0
            ? `Today is the first ${unit} of the ${noun}.`
            : `${beat} of ${done.length} finished ${unit}s beat a usual ${unit}. The best was ${best!.name} at ${compactDollars(best!.actual!)}.`}
        </p>
      </Card>

      <ChartCard
        title="Pace"
        figure={
          // Where the period lands at this pace, sized like the Sales figure and in its line's colors.
          <span className="type-headline-medium tabular-nums"><Figure fill={PACE_FILL}>{dollars(w.pace)}</Figure></span>
        }
        summary={`Running ${percent(w.vsUsual)} ${ahead ? "ahead of" : "behind"} a usual ${noun}${period === "day" ? "." : `, about ${compactDollars(w.dailyAverage)} a day.`}`}
      >
        <div>
          <Plot top={paceTop} height={PACE_H} label={`Running total this ${noun}: ${dollars(w.weekToDate)} so far, against a usual range of ${compactDollars(w.bandLow[w.today + 1])} to ${compactDollars(w.bandHigh[w.today + 1])} by now.`}>
            <div ref={plotRef} className="absolute inset-0">
              {plotW > 0 && <PaceChart key={period} w={w} width={plotW} height={PACE_H} top={paceTop} bleed={0} stroke={3} dot={5} />}
            </div>
          </Plot>
          <AxisLabels marks={marks} strong={strong} />
        </div>
      </ChartCard>

    </div>
  )
}
