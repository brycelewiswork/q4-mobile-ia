import type { Location } from "@/data/locations"
import { DEMO_TODAY } from "@/lib/dates"

/**
 * This week's sales against a usual week, for the Sales card. "Usual" is the last four weeks, same weekdays: their
 * average draws the comparison and their spread draws the band. The four weeks are made up from the week's plan
 * (a prototype has no POS history): each week runs a few percent high or low, so the band has some width.
 */
export type SalesWeek = {
  /** Days so far, first day of the period first; the last one is today, still running. (A week, month or quarter: the name stays from when it was weeks only.) */
  actual: number[]
  /** A usual day's sales, Monday first: the four weeks' average for that weekday. */
  usual: number[]
  /** Each of the last four weeks' total by the end of today's weekday, oldest first, so it compares like for like. */
  pastByNow: number[]
  /** Running totals from Monday morning: index 0 is 0, index i is the end of day i. 8 points. */
  actualCum: number[]
  usualCum: number[]
  bandLow: number[]
  bandHigh: number[]
  /** Today's index, 0 = Monday. */
  today: number
  weekToDate: number
  usualByNow: number
  /** Week to date against a usual week by now, as a fraction (0.06 = 6% ahead). */
  vsUsual: number
  dailyAverage: number
  todayVsUsual: number
  /** Where the week lands at this pace: week to date, scaled by how much of a usual week is still to come. */
  pace: number
}

const PAST = 4
const cumulative = (days: number[]) => days.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d], [0])
// Each past period runs a little high or low overall (a holiday, a rainy week), plus some day-to-day wobble.
const LEVEL = [0.91, 0.97, 1.03, 1.09]

export type SalesPeriod = "day" | "week" | "month" | "quarter" | "year"

/** The period's days so far against the same span of the last four periods, from each day's plan. */
function run(loc: Location, plan: number[], actual: number[]): SalesWeek {
  const today = actual.length - 1
  const seed = loc.id.length
  const past = LEVEL.map((lv, w) => plan.map((p, d) => p * lv * (1 + 0.03 * Math.sin(w * 2.1 + d * 1.3 + seed))))
  const usual = plan.map((_, d) => past.reduce((s, wk) => s + wk[d], 0) / PAST)
  const pastCums = past.map(cumulative)
  const usualCum = cumulative(usual)
  const bandLow = usualCum.map((_, i) => Math.min(...pastCums.map((c) => c[i])))
  const bandHigh = usualCum.map((_, i) => Math.max(...pastCums.map((c) => c[i])))
  const actualCum = cumulative(actual)
  const weekToDate = actualCum[actualCum.length - 1]
  const usualByNow = usualCum[today + 1]
  return {
    actual,
    usual,
    // LEVEL runs low to high, so the oldest period isn't always the slowest: shuffle it into a fixed order.
    pastByNow: [2, 0, 3, 1].map((w) => pastCums[w][today + 1]),
    actualCum,
    usualCum,
    bandLow,
    bandHigh,
    today,
    weekToDate,
    usualByNow,
    vsUsual: weekToDate / usualByNow - 1,
    dailyAverage: weekToDate / actual.length,
    todayVsUsual: actual[today] / usual[today] - 1,
    pace: weekToDate * (usualCum[usualCum.length - 1] / usualByNow),
  }
}

/** A usual day's share by hour, midnight first: open 7a to 11p, with a lunch peak and a bigger dinner one. */
const HOUR_SHAPE = (() => {
  const raw = Array.from({ length: 24 }, (_, h) =>
    h < 7 || h > 22 ? 0 : 0.15 + 0.8 * Math.exp(-(((h - 12) / 2) ** 2)) + Math.exp(-(((h - 18.5) / 2.2) ** 2)),
  )
  const total = raw.reduce((a, b) => a + b, 0)
  return raw.map((v) => v / total)
})()

/** This week so far, from the location's own week of sales. */
export function salesWeek(loc: Location): SalesWeek | null {
  if (loc.noPos) return null
  const zero = loc.weekSales.findIndex((d) => d === 0)
  return run(loc, loc.weekPlan, loc.weekSales.slice(0, Math.max(1, zero === -1 ? 7 : zero)))
}

/** The first day of each period this sketch shows: the week's Monday, the month's 1st, the quarter's first day. */
export function periodStart(period: SalesPeriod) {
  const t = DEMO_TODAY
  if (period === "day") return t
  if (period === "year") return new Date(t.getFullYear(), 0, 1)
  if (period === "week") return new Date(t.getFullYear(), t.getMonth(), t.getDate() - ((t.getDay() + 6) % 7))
  if (period === "month") return new Date(t.getFullYear(), t.getMonth(), 1)
  return new Date(t.getFullYear(), Math.floor(t.getMonth() / 3) * 3, 1)
}

/**
 * The week, month or quarter so far. Days in this week are the location's real ones; earlier days in the month or quarter
 * are made up from the plan, running near this week's level so the story holds across periods.
 */
export function salesPeriod(loc: Location, period: SalesPeriod): SalesWeek | null {
  if (period === "week" || loc.noPos) return salesWeek(loc)
  const week = salesWeek(loc)!
  if (period === "day") {
    // Today hour by hour, midnight to midnight. The week's figure for today is the whole day, so every hour is in.
    const usualDay = week.usual[week.today]
    const plan = HOUR_SHAPE.map((f) => f * usualDay)
    const wobble = HOUR_SHAPE.map((f, h) => f * (1 + 0.08 * Math.sin(h * 1.9 + loc.id.length)))
    const sum = wobble.reduce((a, b) => a + b, 0)
    return run(loc, plan, wobble.map((f) => (f / sum) * week.actual[week.today]))
  }
  const start = periodStart(period)
  const months = period === "month" ? 1 : period === "quarter" ? 3 : 12
  const end = new Date(start.getFullYear(), start.getMonth() + months, 1)
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000)
  const dates = Array.from({ length: days }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i))
  const plan = dates.map((d) => loc.weekPlan[(d.getDay() + 6) % 7])
  const today = Math.round((DEMO_TODAY.getTime() - start.getTime()) / 86_400_000)
  const monday = periodStart("week").getTime()
  const level = 1 + week.vsUsual
  const actual = dates.slice(0, today + 1).map((d, i) => {
    const inWeek = d.getTime() >= monday
    return inWeek ? week.actual[(d.getDay() + 6) % 7] : plan[i] * level * (1 + 0.05 * Math.sin(i * 1.7 + loc.id.length))
  })
  return run(loc, plan, actual)
}

export const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`
/** $24.8k, $1.2M: for figures that sit beside a bigger one. */
export const compactDollars = (n: number) =>
  n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(1)}M` : n >= 10_000 ? `$${(n / 1000).toFixed(1)}k` : dollars(n)
export const percent = (f: number) => `${Math.abs(Math.round(f * 100))}%`

export const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

/** A round top for an axis, close above n so the plot uses its height: 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6 or 8 times a power of ten. */
export function niceTop(n: number) {
  const p = 10 ** Math.floor(Math.log10(Math.max(1, n)))
  return [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * p).find((t) => t >= n)!
}

/** The sales color: a slight top-to-bottom gradient, a touch of purple at the top into blue. Shared by every sales bar and the page's figure. */
export const SALES_FILL = "linear-gradient(180deg, color-mix(in oklch, var(--db-blue-500) 65%, var(--db-purple-500)), var(--db-blue-500))"

/** The pace line's colors as a CSS gradient, left to right: teal into blue into purple. For the Pace figure, so it wears its line's color. */
export const PACE_FILL = "linear-gradient(90deg, color-mix(in oklch, var(--db-blue-500) 70%, var(--db-green-500)), var(--db-blue-500), var(--db-purple-500))"
