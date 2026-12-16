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
  /** Today by hour only: what's still to come at today's pace, one per hour like `usual`. The hour now running carries its whole expected amount; hours already done are 0. */
  projected?: number[]
  /** Today by hour only: where the clock is on the chart, in hours from midnight (13.5 = 1:30p). The last running-total point sits here, not at the end of its hour. */
  endAt?: number
}

const PAST = 4
const cumulative = (days: number[]) => days.reduce<number[]>((acc, d) => [...acc, acc[acc.length - 1] + d], [0])
// Each past period runs a little high or low overall (a holiday, a rainy week), plus some day-to-day wobble.
const LEVEL = [0.91, 0.97, 1.03, 1.09]

export type SalesPeriod = "day" | "week" | "month" | "quarter" | "year"

/** The period's days so far against the same span of the last four periods, from each day's plan. */
function run(loc: Location, plan: number[], actual: number[], hourDone = 1): SalesWeek {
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
  // The last span is still running, so only the part of it that has happened counts toward a usual amount by now.
  const usualByNow = usualCum[today] + (usualCum[today + 1] - usualCum[today]) * hourDone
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

/** A usual day's share by hour, midnight first: open 7a to 10p, with a lunch peak and a bigger dinner one. */
const HOUR_SHAPE = (() => {
  const raw = Array.from({ length: 24 }, (_, h) =>
    h < 7 || h > 21 ? 0 : 0.15 + 0.8 * Math.exp(-(((h - 12) / 2) ** 2)) + Math.exp(-(((h - 18.5) / 2.2) ** 2)),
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
 * are made up from the plan, running near this week's level so the story holds across periods. `now` is the clock in hours
 * from midnight (from `useNowHours`): the day view stops there and projects the hours after it. The default is the end of the day.
 */
export function salesPeriod(loc: Location, period: SalesPeriod, now = 24): SalesWeek | null {
  if (period === "week" || loc.noPos) return salesWeek(loc)
  const week = salesWeek(loc)!
  if (period === "day") {
    // Today hour by hour, midnight to midnight. The week's figure for today is the whole day as it's headed, so it's the
    // day's total; what's happened by now is the hours the clock has passed, and the rest is projected at the same pace.
    const usualDay = week.usual[week.today]
    const plan = HOUR_SHAPE.map((f) => f * usualDay)
    const wobble = HOUR_SHAPE.map((f, h) => f * (1 + 0.08 * Math.sin(h * 1.9 + loc.id.length)))
    const sum = wobble.reduce((a, b) => a + b, 0)
    const hourly = wobble.map((f) => (f / sum) * week.actual[week.today])
    const hour = Math.min(23, Math.max(0, Math.floor(now)))
    const done = Math.min(1, now - hour)
    const so = hourly.slice(0, hour + 1).map((v, h) => (h === hour ? v * done : v))
    const w = run(loc, plan, so, done)
    // Before the first sale a usual day has nothing to compare against yet, so lean on the day's overall pace.
    const early = w.usualByNow === 0
    return {
      ...w,
      projected: hourly.map((v, h) => (h >= hour ? v : 0)),
      endAt: hour + done,
      vsUsual: early ? week.actual[week.today] / usualDay - 1 : w.vsUsual,
      pace: week.actual[week.today],
    }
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

/**
 * The projected running total for today by hour, as points along the chart: it starts at the clock, with today's sales so
 * far, and climbs through the rest of the hours to the day's projected end. Empty for any period but today.
 */
export function projectedPoints(w: SalesWeek): { at: number; value: number }[] {
  if (!w.projected || w.endAt === undefined) return []
  const sofar = w.actualCum[w.actualCum.length - 1]
  const out = [{ at: w.endAt, value: sofar }]
  let total = sofar
  for (let h = w.today; h < w.projected.length; h++) {
    total += h === w.today ? w.projected[h] * (w.today + 1 - w.endAt) : w.projected[h]
    out.push({ at: h + 1, value: total })
  }
  return out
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

/**
 * Today hour by hour, as far as the clock has got. `w` is the day's hourly series, whose actual spreads today's sales over
 * every hour; this keeps that total but lays it over only the hours that have happened (the current one part-way), then
 * projects the rest at a usual day's shape, scaled by how today is running against a usual day by now.
 * `projected` stacks on `actual` (the hour in progress has both); `pace` is today over usual, as a ratio.
 */
export function todayByHour(w: SalesWeek, now: number) {
  const elapsed = (h: number) => Math.min(1, Math.max(0, now - h))
  const total = w.actual.reduce((a, b) => a + b, 0)
  const weight = w.actual.reduce((a, v, h) => a + v * elapsed(h), 0)
  const actual = w.actual.map((v, h) => (weight ? ((v * elapsed(h)) / weight) * total : 0))
  const usualSoFar = w.usual.reduce((a, u, h) => a + u * elapsed(h), 0)
  const pace = usualSoFar ? total / usualSoFar : 1
  const projected = w.usual.map((u, h) => u * pace * (1 - elapsed(h)))
  return { actual, projected, pace }
}
