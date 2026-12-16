import { useEffect, useRef, useState } from "react"
import { IconChevronRight } from "@tabler/icons-react"
import { payrollWeeks } from "@/data/labor"
import { tipsWeek } from "@/data/tips"
import { useNowHours } from "@/lib/useNowHours"
import { LABOR_TARGET, TARGET_LINE, average, barFill, over, laborDays, laborProjection, laborShare, laborWeeks } from "@/data/labor"
import type { Location } from "@/data/locations"
import { DAY_CHARTS, useHeroChartStore, type HeroChart } from "@/store/useHeroChartStore"
import { DayLines, DayOverlay, DayStacked } from "@/components/ios/HeroDayCharts"
import { WEEKDAYS, compactDollars, dollars, salesPeriod, salesWeek, todayByHour } from "@/data/sales"

/** This chart's palette, being tried: sales in purple, labor (and payroll, its dollars) in the labor teal. */
const SALES_C = "var(--viz-sales, var(--viz-purple-500))"
const LABOR_C = "var(--viz-labor)"

/** Which series wears its color. The other goes gray, so the chart carries one color at a time. Without one, both are colored. */
export type Focus = "sales" | "labor"
/** A deselected series: darker than the fill-secondary gray of the days still to come, so what has happened reads above what is forecast. */
const GREY = "var(--db-label-tertiary)"
const TIPS_C = "var(--viz-series-8)"
export const palette = (focus?: Focus) => ({ sales: focus === "labor" ? GREY : SALES_C, labor: focus === "sales" ? GREY : LABOR_C, tips: focus === "labor" ? GREY : TIPS_C })

const GAP = 6
const CHART_H = 80

/**
 * Whole-pixel columns for a chart of paired bars. A flexed row splits its width into fractions, and the browser snaps each
 * bar's edges to the pixel grid on its own, so equal bars come out a pixel apart. Measuring the row and laying out in
 * whole pixels (every column the same pitch, every bar the same width) keeps sales and labor bars exactly equal.
 */
function useColumns(cols: number, colGap: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setW(el.clientWidth)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const pitch = Math.floor(w / cols)
  const bar = Math.max(1, Math.floor((pitch - colGap - 1) / 2))
  return { ref, pitch, bar, width: pitch * cols, ready: w > 0 }
}

/** The week's axis, styled as Today's: a light baseline the bars sit on, and small bold light labels under it, today's in the stronger color. */
const AXIS = (today: number, pitch: number) => (
  <>
    <div className="mx-auto h-px bg-(--db-fill-secondary)" style={{ width: pitch * 7 }} />
    <div className="mx-auto mt-1 flex" style={{ width: pitch * 7 }}>
      {WEEKDAYS.map((d, i) => (
        <span key={d} className={`text-center text-[10px] font-bold ${i === today ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-tertiary)"}`} style={{ width: pitch }}>{d[0]}</span>
      ))}
    </div>
  </>
)

/**
 * Each day a pair of bars, sales then labor, both as that day's share of the week's total, so dollars and percent aren't
 * fighting over one scale: where the sales bar towers over the labor bar, the day is staffed lean; where it doesn't, heavy.
 * Days to come use a usual day's sales and the schedule's cost. Without a POS, labor alone.
 */
function Side({ loc, focus }: { loc: Location; focus?: Focus }) {
  const pal = palette(focus)
  const sales = salesWeek(loc)
  const days = laborDays(loc)
  const proj = laborProjection(loc)
  const H = CHART_H
  const today = days.length - 1
  const { ref, pitch, bar, width, ready } = useColumns(7, GAP)
  const sv = Array.from({ length: 7 }, (_, i) => (sales ? (i <= today ? sales.actual[i] : sales.usual[i]) : 0))
  const lv = Array.from({ length: 7 }, (_, i) => (i <= today ? days[i].cost : proj[i - days.length].cost))
  // Tips ride on top of each sales bar: the day's so far, then a usual day's for the days to come.
  const t = tipsWeek(loc)
  const tv = Array.from({ length: 7 }, (_, i) => (t ? (i <= today ? t.actual[i] : t.ahead[i - days.length]) ?? 0 : 0))
  const sTotal = sv.reduce((a, b) => a + b, 0) || 1
  const lTotal = lv.reduce((a, b) => a + b, 0) || 1
  const top = Math.max(...sv.map((v, i) => (v + tv[i]) / sTotal), ...lv.map((v) => v / lTotal)) * 1.05
  return (
    <div aria-hidden className="w-full px-4">
      <div ref={ref} className="flex w-full flex-col">
        {ready && (
          <>
            <div className="mx-auto flex items-end" style={{ height: H, width }}>
              {Array.from({ length: 7 }, (_, i) => {
                const past = i <= today
                const dim = past && i !== today ? 0.55 : 1
                return (
                  <span key={i} className="flex h-full items-end justify-center gap-px" style={{ width: pitch }}>
                    {sales && (
                      <span className="flex h-full flex-col justify-end gap-0.5" style={{ width: bar }}>
                        {past && tv[i] > 0 && (
                          <span
                            className="rounded-[3px]"
                            style={{ height: `${(tv[i] / sTotal / top) * 100}%`, backgroundColor: pal.tips, opacity: pal.tips === GREY ? 1 : dim }}
                          />
                        )}
                        <span
                          className={`rounded-t-[3px] ${past ? "" : "bg-(--db-fill-tertiary)"}`}
                          style={{ height: `${((sv[i] + (past ? 0 : tv[i])) / sTotal / top) * 100}%`, ...(past ? { backgroundColor: pal.sales, opacity: pal.sales === GREY ? 1 : dim } : {}) }}
                        />
                      </span>
                    )}
                    <span
                      className={`rounded-t-[3px] ${past ? "" : "bg-(--db-fill-tertiary)"}`}
                      style={{ width: bar, height: `${(lv[i] / lTotal / top) * 100}%`, ...(past ? { backgroundColor: pal.labor, opacity: pal.labor === GREY ? 1 : dim } : {}) }}
                    />
                  </span>
                )
              })}
            </div>
            {AXIS(today, pitch)}
          </>
        )}
      </div>
    </div>
  )
}

/** Each day one full-height bar: labor's share of the day's sales on top, what's left of the sales under it. */
function Split({ loc, focus }: { loc: Location; focus?: Focus }) {
  const pal = palette(focus)
  const days = laborDays(loc)
  const proj = laborProjection(loc)
  const H = CHART_H
  const today = days.length - 1
  const { ref, pitch, width, ready } = useColumns(7, GAP)
  return (
    <div aria-hidden className="w-full px-4">
      <div ref={ref} className="flex w-full flex-col">
        {ready && (
          <>
            <div className="relative mx-auto flex" style={{ height: H, width }}>
              {Array.from({ length: 7 }, (_, i) => {
                const past = i <= today
                const l = past ? days[i] : proj[i - days.length]
                const pct = l?.pct ?? 0
                const dim = past && i !== today ? 0.55 : 1
                return (
                  <span key={i} className="flex h-full justify-center" style={{ width: pitch }}>
                    <span className="flex h-full flex-col gap-px overflow-hidden rounded-[4px]" style={{ width: pitch - GAP }}>
                      {/* A day still to come is one gray bar, not a stack. */}
                      {past && <span style={{ height: `${pct}%`, opacity: pal.labor === GREY ? 1 : dim, ...(over(l!) && focus !== "sales" ? barFill(l!) : { backgroundColor: pal.labor }) }} />}
                      <span className={`flex-1 ${past ? "" : "bg-(--db-fill-tertiary)"}`} style={past ? { backgroundColor: pal.sales, opacity: pal.sales === GREY ? 1 : dim } : undefined} />
                    </span>
                  </span>
                )
              })}
              <span className="absolute inset-x-0 h-[1.5px]" style={{ top: `${LABOR_TARGET}%`, ...TARGET_LINE }} />
            </div>
            {AXIS(today, pitch)}
          </>
        )}
      </div>
    </div>
  )
}

/** One column of the data row: a label that opens its page, this week's figure, and the usual one under it. */
function Stat({ label, color, value, usual, onOpen }: { label: string; /** The color of the bars this figure belongs to, while that series is highlighted. */ color?: string; value: string; usual: string; onOpen?: () => void }) {
  // The whole column is the button: title, figure and average.
  return (
    <button type="button" onClick={onOpen} className="flex flex-col items-start text-left active:opacity-60">
      <span className="flex items-center gap-0.5" style={{ color: color ?? "var(--db-label-secondary)" }}>
        <span className="type-body-small-emphasized leading-[18px]">{label}</span>
        <IconChevronRight size={14} stroke={2.5} aria-hidden />
      </span>
      <span className="chart-number type-title-medium leading-[22px] tabular-nums text-(--db-label-vibrant-primary)">{value}</span>
      <span className="type-body-small font-normal leading-4 tabular-nums text-(--db-label-secondary)">Avg: {usual}</span>
    </button>
  )
}

/** The numbers under the chart, a column each in two rows: labor percentage and sales, then payroll and tips. Each is the week so far with the usual under it. */
function DataRow({ loc, focus, today, onOpenLabor, onOpenPayroll, onOpenTips, onOpenSales }: { loc: Location; focus?: Focus; /** Just today, not the week. */ today?: boolean; onOpenLabor?: () => void; onOpenPayroll?: () => void; onOpenTips?: () => void; onOpenSales?: () => void }) {
  const sales = today ? salesPeriod(loc, "day") : salesWeek(loc)
  const days = laborDays(loc)
  const labor = today ? days[days.length - 1].pct : laborShare(days)
  // Payroll and tips: this week so far (or today alone) against a usual week's, pro-rated to the days gone (a usual day's, for today).
  const pay = payrollWeeks(loc)
  const tips = tipsWeek(loc)
  const share = today ? 1 / 7 : days.length / 7
  const payAvg = (pay.history.reduce((a, w) => a + w.cost, 0) / pay.history.length) * share
  const tipsAvg = tips ? (tips.history.reduce((a, w) => a + w.tips, 0) / tips.history.length) * share : 0
  return (
    <div className="flex flex-col gap-4 px-4 pb-10">
      <div className="grid grid-cols-2 gap-x-6">
        {sales && <Stat label="Sales" color={focus === "sales" ? SALES_C : undefined} value={compactDollars(sales.weekToDate)} usual={compactDollars(sales.usualByNow)} onOpen={onOpenSales} />}
        <Stat label="Labor Percentage" color={focus === "labor" ? LABOR_C : undefined} value={`${labor}%`} usual={`${average(laborWeeks(loc))}%`} onOpen={onOpenLabor} />
      </div>
      <div className="grid grid-cols-2 gap-x-6">
        {tips && <Stat label="Tips" color={focus === "sales" ? TIPS_C : undefined} value={compactDollars(today ? tips.actual[tips.actual.length - 1] : tips.soFar)} usual={compactDollars(tipsAvg)} onOpen={onOpenTips} />}
        <Stat label="Payroll" color={focus === "labor" ? LABOR_C : undefined} value={compactDollars(today ? days[days.length - 1].cost : pay.soFar)} usual={compactDollars(payAvg)} onOpen={onOpenPayroll} />
      </div>
    </div>
  )
}

/** Above the chart, today's two numbers in dollars: sales and what labor has cost. Labor as a percent of sales is in the row under the chart. */
function Headline({ loc, focus, onFocus, labor }: { loc: Location; focus: Focus; onFocus: (f: Focus) => void; /** The new version: sales is always on, and Labor is a toggle that adds its bars. */ labor?: { on: boolean; toggle: () => void } }) {
  const day = salesPeriod(loc, "day")
  const days = laborDays(loc)
  const cost = days[days.length - 1].cost
  // Each figure is a toggle with a 48pt-high target across its whole half of the row: a thumb can land anywhere on it.
  const item = (id: Focus, label: string, value: string, color: string) => (
    <button
      type="button"
      data-live
      aria-pressed={focus === id}
      onClick={() => onFocus(id)}
      className="type-body-small-emphasized flex min-h-12 items-center gap-1.5 rounded-[12px] px-2 text-left active:bg-(--db-fill-tertiary)"
    >
      <span style={{ color: focus === id ? color : "var(--db-label-secondary)" }}>{label}</span>
      <span className={`chart-number tabular-nums ${focus === id ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)"}`}>{value}</span>
    </button>
  )
  if (labor) {
    const figure = (on: boolean, label: string, value: string, color: string) => (
      <>
        <span style={{ color: on ? color : "var(--db-label-secondary)" }}>{label}</span>
        <span className={`chart-number tabular-nums ${on ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)"}`}>{value}</span>
      </>
    )
    const box = "type-body-small-emphasized flex min-h-12 items-center gap-1.5 rounded-[12px] px-2 text-left"
    return (
      <div className="relative z-10 -mb-5 grid grid-cols-2 gap-x-2 px-2">
        <div className={box}>{day ? figure(true, "Sales", dollars(day.weekToDate), SALES_C) : null}</div>
        <button type="button" data-live aria-pressed={labor.on} onClick={labor.toggle} className={`${box} transition-colors duration-200 active:bg-(--db-fill-tertiary) ${labor.on ? "bg-(--db-fill-quaternary)" : ""}`}>
          {figure(labor.on, "Labor", dollars(cost), LABOR_C)}
        </button>
      </div>
    )
  }
  return (
    <div className="relative z-10 -mb-5 grid grid-cols-2 gap-x-2 px-2">
      {day ? item("sales", "Sales", dollars(day.weekToDate), SALES_C) : <span />}
      {item("labor", "Labor", dollars(cost), LABOR_C)}
    </div>
  )
}

/** People on the clock in each hour of today, from the schedule (a shift counts for every hour it covers). */
export const staffByHour = (loc: Location) =>
  Array.from({ length: 24 }, (_, h) => loc.schedule.filter((x) => x.start < h + 1 && x.end > h).length)

/**
 * Today hour by hour, in pairs: sales then labor, each as that hour's share of the day's total (as Side does for days).
 * Sales are solid up to the clock and projected gray after; staffing is solid for the hours gone and gray for those to come.
 */
function Today({ loc, focus }: { loc: Location; focus?: Focus }) {
  const pal = palette(focus)
  const now = useNowHours()
  const day = salesPeriod(loc, "day")
  const staff = staffByHour(loc)
  const { actual, projected } = day ? todayByHour(day, now) : { actual: [], projected: [] }
  const sv = staff.map((_, h) => (actual[h] ?? 0) + (projected[h] ?? 0))
  const sTotal = sv.reduce((a, b) => a + b, 0) || 1
  const lTotal = staff.reduce((a, b) => a + b, 0) || 1
  // Tips ride on top of each hour's sales bar at today's rate: amber for the hours gone, gray for those to come.
  const t = tipsWeek(loc)
  const days = laborDays(loc)
  const soldToday = actual.reduce((a, b) => a + b, 0)
  const rate = t && soldToday ? (t.actual[days.length - 1] ?? 0) / soldToday : 0
  const top = Math.max(...sv.map((v) => (v * (1 + rate)) / sTotal), ...staff.map((v) => v / lTotal)) * 1.05
  const H = CHART_H
  // Only the hours with something to draw: the closed hours at either end have no bars, so the axis starts and ends at
  // the open hours and the bars get that room instead (the hours between stay, even when quiet).
  const live = staff.map((n, h) => n > 0 || sv[h] > 0)
  // A realistic trading day: 7 AM to 10 PM, whatever the prep and close shifts around it.
  const first = Math.max(7, live.indexOf(true))
  const last = Math.max(first, Math.min(21, live.lastIndexOf(true)))
  const hours = staff.map((_, h) => h).slice(first, last + 1)
  const hourLabel = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`
  const { ref, pitch, bar, width, ready } = useColumns(hours.length, 2)
  return (
    <div aria-hidden className="w-full px-4">
      <div ref={ref} className="flex w-full flex-col">
        {ready && (
          <>
            <div className="mx-auto flex items-end" style={{ height: H, width }}>
              {hours.map((h) => {
                const n = staff[h]
                const past = h + 1 <= now
                return (
                  <span key={h} className="flex h-full items-end justify-center gap-px" style={{ width: pitch }}>
                    {day && (
                      <span className="relative h-full" style={{ width: bar }}>
                        <span className="absolute inset-x-0 bottom-0 rounded-t-[2px]" style={{ height: `${(actual[h] / sTotal / top) * 100}%`, backgroundColor: pal.sales }} />
                        <span className="absolute inset-x-0 rounded-t-[2px] bg-(--db-fill-tertiary)" style={{ bottom: `${(actual[h] / sTotal / top) * 100}%`, height: `${((projected[h] * (1 + rate)) / sTotal / top) * 100}%` }} />
                        {rate > 0 && (
                          <>
                            <span className="absolute inset-x-0 rounded-[2px]" style={{ backgroundColor: pal.tips, bottom: `calc(${(sv[h] / sTotal / top) * 100}% + 2px)`, height: `${((actual[h] * rate) / sTotal / top) * 100}%` }} />
                          </>
                        )}
                      </span>
                    )}
                    <span
                      className={`rounded-t-[2px] ${past ? "" : "bg-(--db-fill-tertiary)"}`}
                      style={{ width: bar, height: `${(n / lTotal / top) * 100}%`, ...(past ? { backgroundColor: pal.labor } : {}) }}
                    />
                  </span>
                )
              })}
            </div>
            <div className="mx-auto h-px bg-(--db-fill-secondary)" style={{ width }} />
            <div className="mx-auto mt-1 flex justify-between" style={{ width }}>
              <span className="text-[10px] font-bold tabular-nums text-(--db-label-tertiary)">{hourLabel(first)}</span>
              <span className="text-[10px] font-bold tabular-nums text-(--db-label-tertiary)">{hourLabel(last + 1)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** The new version of the bar chart, being worked on: today hour by hour, sales alone until labor is turned on. */
function Draft({ loc, focus, labor }: { loc: Location; focus?: Focus; /** Labor's bars are on the chart too. */ labor: boolean }) {
  const pal = palette(focus)
  const now = useNowHours()
  const day = salesPeriod(loc, "day")
  const staff = staffByHour(loc)
  const { actual, projected } = day ? todayByHour(day, now) : { actual: [], projected: [] }
  const sv = staff.map((_, h) => (actual[h] ?? 0) + (projected[h] ?? 0))
  const sTotal = sv.reduce((a, b) => a + b, 0) || 1
  const lTotal = staff.reduce((a, b) => a + b, 0) || 1
  // Tips ride on top of each hour's sales bar at today's rate: amber for the hours gone, gray for those to come.
  const t = tipsWeek(loc)
  const days = laborDays(loc)
  const soldToday = actual.reduce((a, b) => a + b, 0)
  const rate = t && soldToday ? (t.actual[days.length - 1] ?? 0) / soldToday : 0
  const top = Math.max(...sv.map((v) => (v * (1 + rate)) / sTotal), ...(labor ? staff.map((v) => v / lTotal) : [0])) * 1.05
  const H = CHART_H
  // The whole day, midnight to midnight: the hours with nothing in them stay, so the axis reads as a day.
  const first = 0
  const last = 23
  const hours = staff.map((_, h) => h).slice(first, last + 1)
  const hourLabel = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`
  const { ref, pitch, bar, width, ready } = useColumns(hours.length, 2)
  return (
    <div aria-hidden className="w-full px-4">
      <div ref={ref} className="flex w-full flex-col">
        {ready && (
          <>
            <div className="mx-auto flex items-end" style={{ height: H, width }}>
              {hours.map((h) => {
                const n = staff[h]
                const past = h + 1 <= now
                return (
                  <span key={h} className="flex h-full items-end justify-center" style={{ width: pitch }}>
                    {day && (
                      <span className="relative h-full transition-[width,margin] duration-300 ease-out" style={{ width: labor ? bar : bar * 2 + 1, marginRight: labor ? 1 : 0 }}>
                        <span className="absolute inset-x-0 bottom-0 rounded-t-[2px]" style={{ height: `${(actual[h] / sTotal / top) * 100}%`, backgroundColor: pal.sales }} />
                        <span className="absolute inset-x-0 rounded-t-[2px] bg-(--db-fill-tertiary)" style={{ bottom: `${(actual[h] / sTotal / top) * 100}%`, height: `${((projected[h] * (1 + rate)) / sTotal / top) * 100}%` }} />
                        {rate > 0 && (
                          <>
                            <span className="absolute inset-x-0 rounded-[2px]" style={{ backgroundColor: pal.tips, bottom: `calc(${(sv[h] / sTotal / top) * 100}% + 2px)`, height: `${((actual[h] * rate) / sTotal / top) * 100}%` }} />
                          </>
                        )}
                      </span>
                    )}
                    <span
                      className={`rounded-t-[2px] transition-[width,height,opacity] duration-300 ease-out ${past ? "" : "bg-(--db-fill-tertiary)"}`}
                      style={{ width: labor ? bar : 0, opacity: labor ? 1 : 0, height: `${(n / lTotal / top) * 100}%`, ...(past ? { backgroundColor: pal.labor } : {}) }}
                    />
                  </span>
                )
              })}
            </div>
            <div className="mx-auto h-px bg-(--db-fill-secondary)" style={{ width }} />
            <div className="mx-auto mt-1 flex justify-between" style={{ width }}>
              <span className="text-[10px] font-bold tabular-nums text-(--db-label-tertiary)">{hourLabel(first)}</span>
              <span className="text-[10px] font-bold tabular-nums text-(--db-label-tertiary)">{hourLabel(last + 1)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

/** The bars on their own, in whichever version and span the controls beside the phone have picked. The hero and the comparison page share it. */
export function SalesLaborBars({ loc, focus, labor = false, mode: forced }: { /** The new version: labor's bars are on. */ labor?: boolean; loc: Location; /** Highlight one series; leave out for both in color. */ focus?: Focus; /** Draw this version whatever the controls say (versions mode shows each). */ mode?: HeroChart }) {
  const picked = useHeroChartStore((s) => s.mode)
  const mode = forced ?? picked
  const today = useHeroChartStore((s) => s.range) === "today"
  if (mode === "lines") return <DayLines loc={loc} labor={labor} />
  if (mode === "stacked") return <DayStacked loc={loc} labor={labor} />
  if (mode === "overlay") return <DayOverlay loc={loc} labor={labor} />
  return mode === "draft" ? <Draft loc={loc} focus={focus} labor={labor} /> : today ? <Today loc={loc} focus={focus} /> : mode === "split" ? <Split loc={loc} focus={focus} /> : <Side loc={loc} focus={focus} />
}

export function SalesLaborChart({ mode, loc, onOpenLabor, onOpenPayroll, onOpenTips, onOpenSales, onOpenCompare }: { /** Draw this version whatever the controls say. */ mode?: HeroChart; loc: Location; onOpenLabor?: () => void; onOpenPayroll?: () => void; onOpenTips?: () => void; onOpenSales?: () => void; /** Tapping the bars opens sales against labor. */ onOpenCompare?: () => void }) {
  const picked = useHeroChartStore((s) => s.mode)
  // The new version is a day view, so the numbers under it are today's, whatever the span control says.
  const today = useHeroChartStore((s) => s.range) === "today" || DAY_CHARTS.includes(mode ?? picked)
  const focus = useHeroChartStore((s) => s.focus)
  const setFocus = useHeroChartStore((s) => s.setFocus)
  const laborOn = useHeroChartStore((s) => s.laborOn)
  const toggleLabor = useHeroChartStore((s) => s.toggleLabor)
  const draft = DAY_CHARTS.includes(mode ?? picked)
  if (!laborDays(loc).length) return null
  return (
    // Switching the highlighted series crossfades: every color in here eases to its new value over 200ms.
    <div className="flex flex-col gap-4 [&_span]:transition-[background-color,color] [&_span]:duration-200 [&_span]:ease-out motion-reduce:[&_span]:transition-none">
      <Headline loc={loc} focus={focus} onFocus={setFocus} labor={draft ? { on: laborOn, toggle: toggleLabor } : undefined} />
      <button type="button" onClick={onOpenCompare} aria-label="Open sales and labor" className="block w-full text-left active:opacity-70">
        <SalesLaborBars loc={loc} focus={draft ? (laborOn ? undefined : "sales") : focus} labor={laborOn} mode={mode} />
      </button>
      <DataRow loc={loc} focus={draft ? (laborOn ? undefined : "sales") : focus} today={today} onOpenLabor={onOpenLabor} onOpenPayroll={onOpenPayroll} onOpenTips={onOpenTips} onOpenSales={onOpenSales} />
    </div>
  )
}
