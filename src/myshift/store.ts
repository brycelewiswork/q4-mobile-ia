import { useEffect, useState } from "react"
import { create } from "zustand"
import type { Location } from "@/data/locations"
import { DEMO_TODAY } from "@/lib/dates"
import { NOW_MIN, useTimeClockStore } from "@/store/useTimeClockStore"
import type { BreakRule, CurrentShift, TakenBreak } from "./moment"
import type { MyShiftLaunchAction } from "./types"

/**
 * The prototype's stand-in for the server and the app's `MyShiftRepository`: one shift per location, what's
 * happened on it, and the end of day. It writes clocking in and out through to `useTimeClockStore`, so Home's
 * green dot and the rest of the sketch agree with My Shift.
 *
 * Time: My Shift needs a moving clock (greetings, "ending soon", break countdowns), so it runs a sim clock that
 * starts at the sketch's 9:41 today and advances in real time. `skip(minutes)` jumps it for demos.
 */

// MARK: - Clock

const LOADED_AT = Date.now()
// The sketch's today (Wednesday, Oct 14), not the computer's: otherwise the heading reads "Clock in for Friday"
// on a real Friday while Home and the schedule say it's Wednesday.
const startOfToday = () => new Date(DEMO_TODAY.getFullYear(), DEMO_TODAY.getMonth(), DEMO_TODAY.getDate())
const ANCHOR = startOfToday().getTime() + NOW_MIN * 60_000

export const useSimClockStore = create<{ offset: number; skip: (minutes: number) => void; reset: () => void }>((set) => ({
  offset: 0,
  skip: (minutes) => set((s) => ({ offset: s.offset + minutes * 60_000 })),
  reset: () => set({ offset: 0 }),
}))
export const simNow = () => new Date(ANCHOR + (Date.now() - LOADED_AT) + useSimClockStore.getState().offset)

/** The sim time, redrawn every 10 seconds (the Swift redraws each minute; this keeps countdowns honest). */
export function useSimNow(): Date {
  const offset = useSimClockStore((s) => s.offset)
  const [, tick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => tick((n) => n + 1), 10_000)
    return () => clearInterval(id)
  }, [])
  void offset
  return simNow()
}

/** Decimal hours today ("8.5") → a Date. */
export const atHour = (hours: number) => new Date(startOfToday().getTime() + hours * 3_600_000)

// MARK: - The location's setup

/** The location's mandated breaks: a 10 minute paid rest from 4 hours, a 30 minute unpaid meal from 5. */
export const BREAK_RULES: BreakRule[] = [
  { id: 2, paid: true, minutes: 10, mandatory: true, workPeriodHours: 4, shortTitle: "10 min paid" },
  { id: 1, paid: false, minutes: 30, mandatory: true, workPeriodHours: 5, shortTitle: "30 min unpaid" },
]

/** Where each location is, for the sky and the map. */
export const COORDINATES: Record<string, { latitude: number; longitude: number; address: string; city: string }> = {
  montgomery: { latitude: 37.7897, longitude: -122.4021, address: "1 Montgomery St\nSan Francisco, CA 94104", city: "San Francisco" },
  harbor: { latitude: 37.8063, longitude: -122.4187, address: "2 Harbor Point Dr\nSan Francisco, CA 94133", city: "San Francisco" },
  east44: { latitude: 40.7516, longitude: -73.9708, address: "212 E 44th St\nNew York, NY 10017", city: "New York" },
}
export const coordinatesFor = (loc: Location) => COORDINATES[loc.id] ?? { latitude: 37.7749, longitude: -122.4194, address: "", city: "" }

export const FIRST_NAME = "Riley"

/** Today's scheduled hours at this location, when there are any. */
export function scheduledShift(loc: Location): { start: Date; end: Date } | undefined {
  const s = loc.employee.week[loc.employee.todayIndex]
  return s ? { start: atHour(s.start), end: atHour(s.end) } : undefined
}

// MARK: - The shift's record

export type EndOfDayRecord = {
  clockedInAt: Date
  clockedOutAt: Date
  breaks: TakenBreak[]
  cashTips: string
  rating: number
  ratingComment: string
  isWrapped: boolean
}

export type ShiftRecord = {
  status: "out" | "in" | "break"
  /** Picked in the heading's sentence. */
  roleIndex: number
  /** Scheduled (0) or unscheduled (1), picked in the heading's sentence before clocking in. */
  shiftIndex: number
  clockedInAt?: Date
  breaks: TakenBreak[]
  /** Set once clocked out: the page turns into the end of day. */
  endOfDay?: EndOfDayRecord
  completedTasks: number[]
  likedCheers: string[]
}

const seeds = new Map<string, ShiftRecord>()
/**
 * The record before anything has happened, matching Home's `seedClock` so the tab bar and the page agree.
 * Cached per location: selectors return it, and a fresh object on each read would loop React's store sync.
 */
function seed(loc: Location): ShiftRecord {
  const cached = seeds.get(loc.id)
  if (cached) return cached
  // Clocked out to start, like Home's `seedClock`.
  const r: ShiftRecord = { status: "out", roleIndex: 0, shiftIndex: 0, breaks: [], completedTasks: [1], likedCheers: [] }
  seeds.set(loc.id, r)
  return r
}

type Store = {
  byLocation: Record<string, ShiftRecord>
  /** An action picked from the tab bar's time clock, taken once My Shift opens (Swift `pendingLaunchAction`). */
  pendingLaunch: MyShiftLaunchAction | null
  setPendingLaunch: (a: MyShiftLaunchAction | null) => void
  get: (loc: Location) => ShiftRecord
  update: (loc: Location, fn: (r: ShiftRecord) => Partial<ShiftRecord>) => void
  clockIn: (loc: Location) => void
  startBreak: (loc: Location, ruleId: number) => void
  endBreak: (loc: Location) => void
  clockOut: (loc: Location) => void
  /** Done on the end of day: wraps, then the record resets for the next shift. */
  finishDay: (loc: Location) => void
}

export const useMyShiftStore = create<Store>()((set, get) => ({
  byLocation: {},
  pendingLaunch: null,
  setPendingLaunch: (a) => set({ pendingLaunch: a }),
  get: (loc) => get().byLocation[loc.id] ?? seed(loc),
  update: (loc, fn) => set((s) => {
    const cur = s.byLocation[loc.id] ?? seed(loc)
    return { byLocation: { ...s.byLocation, [loc.id]: { ...cur, ...fn(cur) } } }
  }),
  clockIn: (loc) => {
    const r = get().get(loc)
    get().update(loc, () => ({ status: "in", clockedInAt: simNow(), breaks: [], endOfDay: undefined }))
    useTimeClockStore.getState().clockIn(loc.id, loc.employee.timeClock.roles[r.roleIndex] ?? loc.employee.timeClock.role)
  },
  startBreak: (loc, ruleId) => {
    const rule = BREAK_RULES.find((b) => b.id === ruleId) ?? BREAK_RULES[0]
    const now = simNow()
    get().update(loc, (r) => ({
      status: "break",
      breaks: [...r.breaks, { ruleId: rule.id, kind: rule.paid ? "rest" : "meal", start: now, dueBack: new Date(now.getTime() + rule.minutes * 60_000) }],
    }))
    useTimeClockStore.getState().startBreak(loc.id, rule.paid ? "Rest break" : "Meal break", rule.minutes)
  },
  endBreak: (loc) => {
    const now = simNow()
    get().update(loc, (r) => ({ status: "in", breaks: r.breaks.map((b) => (b.end ? b : { ...b, end: now })) }))
    useTimeClockStore.getState().endBreak(loc.id)
  },
  clockOut: (loc) => {
    const now = simNow()
    get().update(loc, (r) => ({
      status: "out",
      endOfDay: { clockedInAt: r.clockedInAt ?? now, clockedOutAt: now, breaks: r.breaks.map((b) => (b.end ? b : { ...b, end: now })), cashTips: "", rating: 0, ratingComment: "", isWrapped: false },
    }))
    useTimeClockStore.getState().clockOut(loc.id)
  },
  finishDay: (loc) => get().update(loc, (r) => ({ endOfDay: r.endOfDay && { ...r.endOfDay, isWrapped: true } })),
}))

/** The shift as the dashboard reports it while clocked in (`DashboardTimeclockCurrentShiftMetadata`). */
export function currentShiftOf(loc: Location, r: ShiftRecord): CurrentShift | undefined {
  if (r.status === "out" || !r.clockedInAt) return undefined
  const sched = r.shiftIndex === 0 ? scheduledShift(loc) : undefined
  const start = sched?.start
  return {
    clockedInAt: r.clockedInAt,
    shiftStart: start,
    shiftEnd: sched?.end,
    breaks: r.breaks,
    // The meal is suggested from the middle of the shift, until an hour before it ends.
    suggestedMealStart: sched && new Date((sched.start.getTime() + sched.end.getTime()) / 2),
    suggestedMealDeadline: sched && new Date(sched.end.getTime() - 3_600_000),
  }
}
