import type { CSSProperties } from "react"
import type { Location } from "@/data/locations"
import { salesWeek } from "@/data/sales"

/** Labor as a share of sales the business aims to stay under, percent. The same 15% the location badges use. */
export const LABOR_TARGET = 15

/** One finished week: Monday it started, labor as a percent of sales, and the dollars and hours behind it. */
export type LaborWeek = { start: Date; pct: number; cost: number; sales: number; hours: number }

/** How many finished weeks there are to explore. */
export const LABOR_HISTORY = 13

// Week-to-week swing around each location's usual rate, oldest first. Hand-set so a few weeks run over target.
const SWING = [-0.6, 1.9, -1.2, 0.4, 2.4, -0.9, 1.6, -1.4, 0.8, -0.3, 2.1, -1.0, -0.5]
const WAGE = 21 // dollars an hour, blended

const round1 = (n: number) => Math.round(n * 10) / 10

/**
 * The last 13 finished weeks at a location, oldest first, ending with the week before this one (by the real date, as the
 * hours chart does). A location's rate centers 1.6 points above today's, since a full week runs heavier than a morning.
 */
export function laborWeeks(loc: Location, now = new Date()): LaborWeek[] {
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7))
  const days = loc.weekSales.filter((s) => s > 0)
  const weekly = (days.reduce((a, b) => a + b, 0) / Math.max(1, days.length)) * 7
  const base = loc.laborPct + 1.6
  return SWING.map((swing, i) => {
    const start = new Date(monday)
    start.setDate(monday.getDate() - 7 * (SWING.length - i))
    const pct = round1(base + swing)
    const sales = Math.round(weekly * (1 + 0.05 * Math.sin(i * 1.7)))
    const cost = Math.round((sales * pct) / 100)
    return { start, pct, cost, sales, hours: Math.round(cost / WAGE) }
  })
}

/** One day of this week so far: labor as a percent of that day's sales, and the dollars behind it. */
export type LaborDay = { name: string; pct: number; cost: number; sales: number }
const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/**
 * This week so far at a location, Monday first, from its daily sales and labor. Days that haven't happened yet aren't
 * here; the last one is today, still in progress.
 */
export function laborDays(loc: Location): LaborDay[] {
  return loc.weekSales.flatMap((sales, i) =>
    sales > 0 ? [{ name: DAY_NAMES[i], sales, cost: loc.weekLabor[i], pct: round1((loc.weekLabor[i] / sales) * 100) }] : [],
  )
}

/** Labor as a share of sales over a stretch: all its labor over all its sales, not an average of the daily percents. */
export const laborShare = (ds: { cost: number; sales: number }[]) =>
  round1((ds.reduce((a, d) => a + d.cost, 0) / Math.max(1, ds.reduce((a, d) => a + d.sales, 0))) * 100)

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
/** "Nov 30" */
export const weekLabel = (w: LaborWeek) => `${MONTHS[w.start.getMonth()]} ${w.start.getDate()}`
/** "Nov 30 – Dec 6" */
export function weekRange(w: LaborWeek) {
  const end = new Date(w.start)
  end.setDate(w.start.getDate() + 6)
  return `${weekLabel(w)} – ${end.getMonth() === w.start.getMonth() ? end.getDate() : `${MONTHS[end.getMonth()]} ${end.getDate()}`}`
}
export const over = (w: { pct: number }) => w.pct > LABOR_TARGET
export const average = (ws: LaborWeek[]) => round1(ws.reduce((a, w) => a + w.pct, 0) / Math.max(1, ws.length))

/** A week's bar: solid in the Labor widget's color under target, peach (status) with diagonal hatching over it (so it isn't read by color alone). */
export function barFill(w: { pct: number }): CSSProperties {
  return over(w)
    ? { backgroundImage: "repeating-linear-gradient(135deg, var(--ios-peach) 0 3px, var(--ios-peach-soft) 3px 6px)" }
    : { backgroundColor: "var(--viz-labor)" }
}

/** The target line on a labor chart: a soft gray, 6pt dashes with 4pt gaps. Give it `h-[1.5px]`. */
export const TARGET_LINE: CSSProperties = {
  backgroundImage: "repeating-linear-gradient(to right, var(--db-label-tertiary) 0 6px, transparent 6px 10px)",
}

/** The chart's top: a little above the tallest bar or the target, whichever is higher. */
export const chartMax = (ws: { pct: number }[]) => Math.max(LABOR_TARGET, ...ws.map((w) => w.pct)) * 1.06
/**
 * The chart's floor: a few whole points under the lowest week, not zero, so a two-point swing is visible. The full page
 * labels it, so the cut axis is never hidden.
 */
export const chartMin = (ws: { pct: number }[]) => Math.max(0, Math.floor(Math.min(LABOR_TARGET, ...ws.map((w) => w.pct)) - 3))
/** Where a value sits between the floor and the top, 0 to 1. */
export const chartAt = (ws: { pct: number }[], pct: number) => (pct - chartMin(ws)) / (chartMax(ws) - chartMin(ws))

// How a location staffs each weekday against its week so far, Monday first: weekends run heavier. A stand-in for the
// schedule's own cost per day, which this sketch doesn't carry for days that haven't happened.
const STAFFING = [0.92, 0.94, 1, 1.04, 1.14, 1.2, 0.96]

/**
 * The days of this week still to come, as the schedule says they'll run: each day's scheduled labor (the week so far's
 * daily average, shaped by how the weekday is staffed) against what a usual day of that weekday sells. Without a POS
 * there are no sales to measure against, so `sales` and `pct` are 0 and only the cost is real.
 */
export function laborProjection(loc: Location): LaborDay[] {
  const past = laborDays(loc)
  if (!past.length || past.length >= 7) return []
  const avg = past.reduce((a, d) => a + d.cost, 0) / past.length
  const usual = salesWeek(loc)?.usual
  return Array.from({ length: 7 - past.length }, (_, k) => {
    const i = past.length + k
    const cost = Math.round(avg * STAFFING[i])
    const sales = usual ? Math.round(usual[i]) : 0
    return { name: DAY_NAMES[i], cost, sales, pct: sales ? round1((cost / sales) * 100) : 0 }
  })
}

/** Payroll cost for the card: this week so far, where the schedule has it landing, and the weeks before for comparison. */
export function payrollWeeks(loc: Location) {
  const past = laborDays(loc)
  const soFar = past.reduce((a, d) => a + d.cost, 0)
  const projected = soFar + laborProjection(loc).reduce((a, d) => a + d.cost, 0)
  const history = laborWeeks(loc).slice(-5)
  return { soFar, projected, history, last: history[history.length - 1].cost }
}
