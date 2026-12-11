import { MORPH, type EndOfDayStop, type NextShift } from "../types"

/**
 * Swift `TimelineMorph` ids ("start", "end", "break-N") → the motion `layoutId`s the time clock's timeline uses
 * (`MORPH`). A stop without one falls back to its own id, as the Swift's `"stop-\(id)"` does.
 */
export function morphLayoutId(stop: Pick<EndOfDayStop, "id" | "morphID">): string {
  const id = stop.morphID
  if (id === "start") return MORPH.start
  if (id === "end") return MORPH.end
  const brk = id?.match(/^break-(\d+)$/)
  if (brk) return MORPH.breakNode(Number(brk[1]))
  return id ? `morph-${id}` : `morph-stop-${stop.id}`
}

/** Swift `MyShiftCalendarEvent`: an event to add to the employee's calendar. */
export type MyShiftCalendarEvent = {
  title: string
  start: Date
  end: Date
  location?: string
  notes?: string
}

/** Swift `MyShiftCalendarEvent(nextShift:)`: "Shift at Larimer Square", at the location's name and city, with the role in the notes. */
export function calendarEventForNextShift(nextShift: NextShift): MyShiftCalendarEvent {
  const place = [nextShift.location, nextShift.locationCity].filter((p): p is string => !!p).join(", ")
  return {
    title: nextShift.location ? `Shift at ${nextShift.location}` : "Shift",
    start: nextShift.start,
    end: nextShift.end,
    location: place || undefined,
    notes: nextShift.role,
  }
}

/** The nearest ancestor that scrolls vertically. */
export function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let p = el.parentElement; p; p = p.parentElement) {
    const { overflowY } = getComputedStyle(p)
    if (overflowY === "auto" || overflowY === "scroll") return p
  }
  return null
}
