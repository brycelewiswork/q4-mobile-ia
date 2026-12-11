import type { Location } from "@/data/locations"
import { rightNow } from "@/data/rightNow"

/**
 * Who's at a location right now, for one without a POS (no sales to summarize it by): everyone on the clock (working or
 * on break) and who's late, scheduled but not clocked in.
 */
export function presence(loc: Location, now: number) {
  const { working, late, onBreak } = rightNow(loc.schedule, now)
  return { here: [...working, ...onBreak], working, late, onBreak }
}

/** "1 late", "All here", or "No one on" when the place is empty. */
export const presenceLabel = (late: number, here: number) => (late ? `${late} late` : here ? "All here" : "No one on")

/** One line for a location row: "5 here · 1 late", or "5 here" when everyone is. */
export function presenceLine(loc: Location, now: number) {
  const { here, late } = presence(loc, now)
  return late.length ? `${here.length} here · ${late.length} late` : `${here.length} here`
}
