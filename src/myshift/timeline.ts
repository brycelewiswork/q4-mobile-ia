import { time } from "./phrasing"
import type { BreakRule, TakenBreak } from "./moment"
import type { ShiftTimelineViewState, Stop, StopKind } from "./types"

/** Swift `ShiftTimelineBuilder`: the shift's line, its break stops, and how far along the fill is. */

/** How far into the next stretch the fill may go before its stop: it never touches a break not yet started. */
const STRETCH_LIMIT = 0.85
/** How much of the track is solid as soon as the employee clocks in. */
const START_FILL = 0.1

export function makeTimeline(o: {
  shiftStart?: Date
  shiftEnd?: Date
  clockedInAt?: Date
  hasFinished?: boolean
  expectedBreaks: StopKind[]
  takenBreaks: TakenBreak[]
  now: Date
}): ShiftTimelineViewState {
  const taken = [...o.takenBreaks].sort((a, b) => a.start.getTime() - b.start.getTime())
  const count = Math.max(o.expectedBreaks.length, taken.length)
  const stops: Stop[] = Array.from({ length: count }, (_, i) =>
    i < taken.length ? { kind: taken[i].kind, state: taken[i].end ? "taken" : "active" } : { kind: o.expectedBreaks[i], state: "upcoming" },
  )
  const start = o.shiftStart ?? o.clockedInAt
  return {
    startLabel: start && time(start),
    endLabel: o.shiftEnd && time(o.shiftEnd),
    hasStarted: !!o.clockedInAt || !!o.hasFinished,
    hasFinished: !!o.hasFinished,
    stops,
    progress: progress(o, count, taken),
  }
}

function progress(o: Parameters<typeof makeTimeline>[0], stopCount: number, taken: TakenBreak[]): number {
  if (o.hasFinished) return 1
  if (!o.clockedInAt) return 0
  const position = (i: number) => (i + 1) / (stopCount + 1)
  const active = taken.findIndex((b) => !b.end)
  if (active >= 0) return position(active)
  const done = taken.length
  const stretchBegin = done === 0 ? 0 : position(done - 1)
  const stretchEnd = done < stopCount ? position(done) : 1
  const stretchStart = done === 0 ? o.clockedInAt : (taken[done - 1].end ?? o.clockedInAt)
  const fraction = stretchFraction(o, stretchStart, stretchEnd)
  const p = stretchBegin + (stretchEnd - stretchBegin) * Math.min(fraction, STRETCH_LIMIT)
  const firstStop = stopCount > 0 ? position(0) : 1
  return Math.max(p, Math.min(START_FILL, firstStop * STRETCH_LIMIT))
}

/** How far through the current stretch it is by the clock. Unscheduled (no hours) sits halfway. */
function stretchFraction(o: Parameters<typeof makeTimeline>[0], from: Date, toward: number): number {
  const { shiftStart, shiftEnd, now } = o
  if (!shiftStart || !shiftEnd || shiftEnd <= shiftStart) return 0.5
  const end = shiftStart.getTime() + (shiftEnd.getTime() - shiftStart.getTime()) * toward
  const length = end - from.getTime()
  if (length <= 0) return 1
  return Math.min(Math.max((now.getTime() - from.getTime()) / length, 0), 1)
}

/**
 * `MyShiftViewModel+Breaks.expectedBreaks`: one stop per mandatory rule that applies to a shift this long,
 * ordered by when it applies, a rest for paid and a meal for unpaid. With no hours, the suggested meal.
 */
export function expectedBreaks(rules: BreakRule[], start?: Date, end?: Date, suggestsMeal = true): StopKind[] {
  if (!start || !end) return suggestsMeal ? ["meal"] : []
  const hours = (end.getTime() - start.getTime()) / 3_600_000
  const seen = new Set<number>()
  const kinds = rules
    .filter((r) => r.mandatory && r.workPeriodHours <= hours)
    .sort((a, b) => a.workPeriodHours - b.workPeriodHours)
    .flatMap((r): StopKind[] => (seen.has(r.workPeriodHours) ? [] : (seen.add(r.workPeriodHours), [r.paid ? "rest" : "meal"])))
  return kinds.length === 0 && suggestsMeal ? ["meal"] : kinds
}
