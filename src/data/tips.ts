import type { Location } from "@/data/locations"
import { laborDays, laborWeeks } from "@/data/labor"
import { salesWeek } from "@/data/sales"

/**
 * What the team earns in tips, for the Tips card. Tips follow card sales, so this is a share of them: each location's own
 * rate (a stand-in; this sketch carries no tip data), applied to the day's sales so far, to a usual day's for the days
 * still to come, and to each finished week's sales for the weeks before. A location without a POS has no sales, so no tips.
 */
const rate = (loc: Location) => 0.13 + (loc.id.length % 3) * 0.01

export function tipsWeek(loc: Location) {
  const sales = salesWeek(loc)
  if (!sales) return null
  const r = rate(loc)
  const days = laborDays(loc).length
  const actual = sales.actual.slice(0, days).map((s) => Math.round(s * r))
  const ahead = sales.usual.slice(days).map((s) => Math.round(s * r))
  const soFar = actual.reduce((a, b) => a + b, 0)
  const projected = soFar + ahead.reduce((a, b) => a + b, 0)
  const history = laborWeeks(loc).slice(-5).map((w) => ({ start: w.start, tips: Math.round(w.sales * r) }))
  return { actual, ahead, soFar, projected, history, last: history[history.length - 1].tips }
}
