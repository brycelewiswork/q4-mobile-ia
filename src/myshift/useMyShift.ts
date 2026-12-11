import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { LOCATIONS, type Location } from "@/data/locations"
import { roleColor } from "@/lib/roleColor"
import { currency, dayMonth, fullDate, hoursMinutes, shift as shiftPhrase, time, weekday } from "./phrasing"
import { currentBreak, headline, makeMoment, timeOfDay } from "./moment"
import { BREAK_RULES, FIRST_NAME, atHour, coordinatesFor, currentShiftOf, scheduledShift, simNow, useMyShiftStore, useSimNow, type ShiftRecord } from "./store"
import { expectedBreaks, makeTimeline } from "./timeline"
import type {
  Action,
  Cheer,
  Completion,
  Confirmation,
  EndOfDayStop,
  MyShiftEndOfDayViewState,
  MyShiftEventHandler,
  MyShiftLaunchAction,
  MyShiftViewState,
  NextShift,
  Person,
  ShiftmatesViewState,
  TaskRow,
  TimeClockViewState,
} from "./types"
import { MORPH } from "./types"


/**
 * The web's `MyShiftViewModel`: turns the shift's record and the clock into `MyShiftViewState`, and handles the
 * page's events. What the Swift loads from the server comes from the sketch's location data and the store.
 *
 * Action ids are indexes into the actions offered, as in the Swift.
 */

type ActionType = { kind: "clockIn" } | { kind: "clockOut" } | { kind: "startBreak"; ruleId: number } | { kind: "endBreak" }

/** How long the section says what just happened before it moves on (Swift `completionDuration`). */
const COMPLETION_MS = 800
/** The first reveal waits this long, as the Swift waits for the shift's details. */
const REVEAL_MS = 450

const PHOTOS = ["/phone/mate-1.jpg", "/phone/mate-2.jpg", "/phone/mate-3.jpg", "/phone/mate-4.jpg"]
const hourLabel = (h: number) => time(atHour(h))

/** Who else is on today at this location, from the sketch's schedule, around the employee's shift. */
function coworkersOf(loc: Location, now: Date): { on: Location["schedule"]; later: Location["schedule"] } {
  const mine = scheduledShift(loc)
  const nowH = now.getHours() + now.getMinutes() / 60
  const endH = mine ? mine.end.getHours() + mine.end.getMinutes() / 60 : 24
  const others = loc.schedule.filter((s) => !/^bryce/i.test(s.who))
  return {
    on: others.filter((s) => s.start <= nowH && s.end > nowH),
    later: others.filter((s) => s.start > nowH && s.start < endH),
  }
}

export function shiftmatesFor(loc: Location, now: Date): ShiftmatesViewState {
  const { on, later } = coworkersOf(loc, now)
  const mine = scheduledShift(loc)
  let photo = 0
  const person = (s: Location["schedule"][number], id: number) => ({ id, name: s.who, role: s.role, start: hourLabel(s.start), end: hourLabel(s.end), avatarURL: photo < PHOTOS.length ? PHOTOS[photo++] : undefined })
  return {
    you: { id: 0, name: "Bryce Lewis", role: loc.employee.timeClock.role, start: mine && time(mine.start), end: mine && time(mine.end), avatarURL: "/phone/avatar.jpg" },
    onTheClock: on.map((s, i) => person(s, i + 1)),
    later: later.map((s, i) => person(s, 100 + i)),
    canMessage: true,
  }
}

export type MyShiftExtras = {
  /** The shift's note, and who left it. */
  note?: { authorName?: string; text: string }
  tasks?: { id: number; title: string; needsPhoto?: boolean }[]
  cheers?: Cheer[]
}

export function useMyShift(loc: Location, extras: MyShiftExtras, opts: { onChangeLocation?: (loc: Location) => void; onClose: () => void }) {
  const now = useSimNow()
  const store = useMyShiftStore()
  const record: ShiftRecord = store.byLocation[loc.id] ?? store.get(loc)
  const update = useCallback((fn: (r: ShiftRecord) => Partial<ShiftRecord>) => useMyShiftStore.getState().update(loc, fn), [loc])

  // MARK: Transient page state (Swift: confirmingActionID, completion, held actions)
  const [revealed, setRevealed] = useState(false)
  const [confirmingID, setConfirmingID] = useState<number | null>(null)
  const [completion, setCompletion] = useState<Completion | null>(null)
  const [held, setHeld] = useState<{ actions: Action[]; confirmation?: Confirmation } | null>(null)
  const [justFinished, setJustFinished] = useState(false)
  const [savingTask, setSavingTask] = useState<number | null>(null)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  useEffect(() => {
    const id = window.setTimeout(() => setRevealed(true), REVEAL_MS)
    return () => clearTimeout(id)
  }, [])

  // MARK: The shift
  const current = currentShiftOf(loc, record)
  const sched = record.shiftIndex === 0 ? scheduledShift(loc) : undefined
  const roles = loc.employee.timeClock.roles
  const roleName = roles[record.roleIndex] ?? loc.employee.timeClock.role
  const phase: TimeClockViewState["phase"] = record.status === "out" ? "clockIn" : record.status === "break" ? "onBreak" : "working"

  const types: ActionType[] = useMemo(() => {
    if (record.status === "out") return [{ kind: "clockIn" }]
    if (record.status === "break") return [{ kind: "endBreak" }]
    const tookMeal = record.breaks.some((b) => b.kind === "meal")
    return [
      ...BREAK_RULES.filter((r) => r.paid || !tookMeal).sort((a, b) => Number(a.paid) - Number(b.paid)).map((r): ActionType => ({ kind: "startBreak", ruleId: r.id })),
      { kind: "clockOut" },
    ]
  }, [record.status, record.breaks])

  const activeKind = current && currentBreak(current)?.kind
  const actions: Action[] = types.map((t, id): Action => {
    switch (t.kind) {
      case "clockIn":
        return { id, title: "Clock in", icon: { image: "dbTimeClock" }, isPrimary: true }
      case "clockOut":
        return { id, title: "Clock out", icon: { image: "dbClockOut" }, isPrimary: false }
      case "endBreak":
        return { id, title: "End break", icon: { symbol: activeKind === "meal" ? "fork.knife" : "cup.and.saucer.fill" }, isPrimary: true }
      case "startBreak": {
        const rule = BREAK_RULES.find((r) => r.id === t.ruleId)!
        // At most one paid and one unpaid, so the kind says enough.
        return { id, title: rule.paid ? "Take break" : "Take meal", icon: { symbol: rule.paid ? "cup.and.saucer.fill" : "fork.knife" }, isPrimary: id === 0 }
      }
    }
  })

  const confirmation: Confirmation | undefined =
    confirmingID !== null && types[confirmingID]?.kind === "clockOut" ? { actionID: confirmingID, title: "Confirm clock out", icon: { image: "dbClockOut" } } : undefined

  const moment = makeMoment(current, BREAK_RULES, now)
  const start = sched?.start ?? current?.shiftStart
  const end = sched?.end ?? current?.shiftEnd
  const timeline =
    phase === "clockIn" && !justFinished && !(start && end)
      ? undefined
      : makeTimeline({
          shiftStart: start,
          shiftEnd: end,
          clockedInAt: current?.clockedInAt,
          hasFinished: justFinished,
          expectedBreaks: expectedBreaks(BREAK_RULES, start, end),
          takenBreaks: current?.breaks ?? [],
          now,
        })

  const { on, later: laterMates } = coworkersOf(loc, now)
  const coworkers: Person[] = [...on, ...laterMates].map((s, i) => {
    const [firstName, ...rest] = s.who.split(" ")
    return { id: i + 1, firstName, lastName: rest.join(" ") || undefined, avatarURL: i < PHOTOS.length ? PHOTOS[i] : undefined }
  })

  const multi = LOCATIONS.length > 1 && !!opts.onChangeLocation
  const timeClock: TimeClockViewState = !revealed && !completion
    ? { phase: "loading", locationAccess: { kind: "available" }, coworkers: [], actions: [] }
    : {
        phase,
        shiftTitle: sched && { day: dayMonth(sched.start), hours: `${time(sched.start)} to ${time(sched.end)}` },
        locationAccess: { kind: "available" },
        shift: {
          phrase: sched ? shiftPhrase(sched.start, sched.end) : "an unscheduled shift",
          selectedID: record.shiftIndex,
          // The shift can be changed only before clocking in.
          options: phase === "clockIn" && scheduledShift(loc)
            ? [{ id: 0, title: shiftPhrase(scheduledShift(loc)!.start, scheduledShift(loc)!.end) }, { id: 1, title: "Unscheduled" }]
            : [],
        },
        role: { phrase: roleName, selectedID: record.roleIndex, options: phase === "clockIn" ? roles.map((title, id) => ({ id, title })) : [] },
        location: { phrase: loc.name, selectedID: LOCATIONS.indexOf(loc), options: multi && phase === "clockIn" ? LOCATIONS.map((l, id) => ({ id, title: l.name })) : [] },
        roleColor: roleColor(roleName),
        coworkers,
        timeline,
        actions: completion ? (held?.actions ?? actions) : actions,
        confirmation: confirmation ?? (completion ? held?.confirmation : undefined),
        completion: completion ?? undefined,
        headline: phase === "clockIn" ? undefined : headline(moment, FIRST_NAME),
      }

  // MARK: Today, location, cheers
  const tasks: TaskRow[] | undefined = extras.tasks?.map((t) => ({ id: t.id, title: t.title, needsPhoto: t.needsPhoto, isCompleted: record.completedTasks.includes(t.id), isLoading: savingTask === t.id, isError: false }))
  const today = extras.note || tasks ? { note: sched ? extras.note : undefined, tasks: tasks && { rows: tasks } } : undefined
  const coords = coordinatesFor(loc)
  const cheers = extras.cheers?.length ? { cheers: extras.cheers.map((c) => ({ ...c, isLiked: c.isLiked !== record.likedCheers.includes(c.id) })), hasMore: false } : undefined

  // MARK: End of day
  const eod = record.endOfDay
  const endOfDay: MyShiftEndOfDayViewState | undefined = eod && !justFinished ? endOfDayState(loc, eod) : undefined

  const state: MyShiftViewState = { timeClock, today, location: { name: loc.name, address: coords.address, latitude: coords.latitude, longitude: coords.longitude, geofenceRadius: 150 }, cheers, endOfDay }

  // MARK: Events
  const run = useCallback(
    (t: ActionType) => {
      const s = useMyShiftStore.getState()
      if (t.kind === "clockIn") s.clockIn(loc)
      else if (t.kind === "startBreak") s.startBreak(loc, t.ruleId)
      else if (t.kind === "endBreak") s.endBreak(loc)
      else s.clockOut(loc)
    },
    [loc],
  )

  /** Swift `perform(actionID:)` + `didCompleteAction`: say what happened for a moment, then move on. */
  const performType = useCallback(
    (t: ActionType, heldActions: Action[], heldConfirmation?: Confirmation) => {
      const n = simNow()
      const c = current
      const next =
        t.kind === "clockIn"
          ? headline({ kind: "justClockedIn", timeOfDay: timeOfDay(n) }, FIRST_NAME)
          : t.kind === "startBreak"
            ? headline({ kind: "breakStarted", stop: BREAK_RULES.find((r) => r.id === t.ruleId)?.paid ? "rest" : "meal" }, FIRST_NAME)
            : t.kind === "endBreak"
              ? headline({ kind: "onTheClock", worked: n.getTime() - (c?.clockedInAt ?? n).getTime() }, FIRST_NAME)
              : headline(makeMoment(c, BREAK_RULES, n), FIRST_NAME)
      setHeld({ actions: heldActions, confirmation: heldConfirmation })
      setCompletion({ headline: next })
      setConfirmingID(null)
      const finishing = t.kind === "clockOut"
      if (finishing) setJustFinished(true)
      run(t)
      later(COMPLETION_MS, () => {
        setCompletion(null)
        setHeld(null)
        setJustFinished(false)
      })
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run, current],
  )

  // A pick from the tab bar's time clock: taken once the page has loaded. Picking it was the confirmation.
  const pending = useMyShiftStore((s) => s.pendingLaunch)
  useEffect(() => {
    if (!pending || !revealed) return
    useMyShiftStore.getState().setPendingLaunch(null)
    const index = types.findIndex((t) => matches(pending, t))
    if (index >= 0) performType(types[index], actions)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pending, revealed])

  const handler: Omit<MyShiftEventHandler, "showShiftmates" | "giveCheer" | "showAllCheers" | "openNextShift" | "tradeNextShift" | "addNextShiftToCalendar" | "openAllTasks" | "enableLocation" | "loadMoreCheers"> = {
    perform: (id) => {
      const t = types[id]
      if (!t || completion) return
      if (t.kind === "clockOut" && confirmingID !== id) {
        setConfirmingID(id)
        return
      }
      performType(t, actions, confirmation)
    },
    cancelConfirmation: () => setConfirmingID(null),
    selectShift: (id) => update(() => ({ shiftIndex: id })),
    selectRole: (id) => update(() => ({ roleIndex: id })),
    selectLocation: (id) => {
      const l = LOCATIONS[id]
      if (l && l.id !== loc.id) opts.onChangeLocation?.(l)
    },
    toggleCheerLike: (id) => update((r) => ({ likedCheers: r.likedCheers.includes(id) ? r.likedCheers.filter((x) => x !== id) : [...r.likedCheers, id] })),
    completeTask: (id) => {
      setSavingTask(id)
      later(500, () => {
        setSavingTask(null)
        update((r) => ({ completedTasks: r.completedTasks.includes(id) ? r.completedTasks.filter((x) => x !== id) : [...r.completedTasks, id] }))
      })
    },
    updateCashTips: (text) => update((r) => ({ endOfDay: r.endOfDay && { ...r.endOfDay, cashTips: text } })),
    rateShift: (rating) => update((r) => ({ endOfDay: r.endOfDay && { ...r.endOfDay, rating } })),
    updateRatingComment: (text) => update((r) => ({ endOfDay: r.endOfDay && { ...r.endOfDay, ratingComment: text } })),
    finishDay: () => {
      if (!eod || eod.isWrapped) return
      useMyShiftStore.getState().finishDay(loc)
      // "That's a wrap" shows, then the page closes; the next open starts a fresh clock-in.
      later(1500, () => {
        opts.onClose()
        later(400, () => update(() => ({ endOfDay: undefined, breaks: [], clockedInAt: undefined })))
      })
    },
  }

  /** Tips, a rating or a note entered and not sent, which closing would lose (Swift `hasUnsentEndOfDay`). */
  const hasUnsentEndOfDay = !!eod && !eod.isWrapped && (!!eod.cashTips.trim() || eod.rating > 0 || !!eod.ratingComment.trim())

  return { state, handler, hasUnsentEndOfDay, coords, now }
}

function matches(launch: MyShiftLaunchAction, t: ActionType): boolean {
  if (launch.kind === "startBreak" && t.kind === "startBreak") {
    const picked = BREAK_RULES.find((r) => r.id === launch.mandatedBreakId)
    const rule = BREAK_RULES.find((r) => r.id === t.ruleId)
    return t.ruleId === launch.mandatedBreakId || (!!picked && !!rule && picked.paid === rule.paid && picked.minutes === rule.minutes)
  }
  return launch.kind === t.kind
}

// MARK: - End of day (MyShiftViewModel+EndOfDay.swift)

function endOfDayState(loc: Location, eod: NonNullable<ShiftRecord["endOfDay"]>): MyShiftEndOfDayViewState {
  const breaks = [...eod.breaks].sort((a, b) => a.start.getTime() - b.start.getTime())
  const restCount = breaks.filter((b) => b.kind === "rest").length
  const mealCount = breaks.length - restCount
  let rest = 0
  let meal = 0
  const stops: EndOfDayStop[] = [{ id: 0, title: "Clocked in", time: time(eod.clockedInAt), kind: "clock", morphID: MORPH.start }]
  breaks.forEach((b, i) => {
    const isRest = b.kind === "rest"
    const title = isRest ? (restCount > 1 ? `Break ${++rest}` : "Break") : mealCount > 1 ? `Meal ${++meal}` : "Meal"
    stops.push({ id: i + 1, title, time: b.end ? `${time(b.start)} – ${time(b.end)}` : time(b.start), kind: isRest ? "rest" : "meal", morphID: MORPH.breakNode(i) })
  })
  stops.push({ id: breaks.length + 1, title: "Clocked out", time: time(eod.clockedOutAt), kind: "clock", morphID: MORPH.end })

  // Unpaid meals come off; paid rests count.
  const unpaid = breaks.filter((b) => b.kind === "meal" && b.end).reduce((n, b) => n + (b.end!.getTime() - b.start.getTime()), 0)
  const worked = eod.clockedOutAt.getTime() - eod.clockedInAt.getTime() - unpaid
  const rate = parseFloat(loc.employee.rate.replace(/[^0-9.]/g, "")) || 0
  // The sketch's clock barely moves, so a just-started shift still shows a believable day's pay: at least its scheduled hours.
  const sched = scheduledShift(loc)
  const shown = Math.max(worked, sched ? sched.end.getTime() - sched.start.getTime() : 0)

  return {
    title: `Your ${weekday(eod.clockedInAt)} shift`,
    date: fullDate(eod.clockedInAt),
    stops,
    timeWorked: worked > 0 ? hoursMinutes(Math.max(worked, 60_000)) : undefined,
    expectedPay: rate ? currency((rate * shown) / 3_600_000) : undefined,
    asksForCashTips: true,
    cashTips: eod.cashTips,
    asksForRating: true,
    rating: eod.rating,
    ratingComment: eod.ratingComment,
    canGiveCheer: true,
    nextShift: nextShiftOf(loc),
    isWrapped: eod.isWrapped,
  }
}

function nextShiftOf(loc: Location): NextShift | undefined {
  const { week, todayIndex } = loc.employee
  for (let k = 1; k <= 7; k++) {
    const s = week[(todayIndex + k) % 7]
    if (!s) continue
    const day = new Date()
    day.setHours(0, 0, 0, 0)
    day.setDate(day.getDate() + k)
    const start = new Date(day.getTime() + s.start * 3_600_000)
    const end = new Date(day.getTime() + s.end * 3_600_000)
    return { day: dayMonth(start), hours: `${time(start)} to ${time(end)}`, role: loc.employee.timeClock.role, location: loc.name, start, end, locationCity: coordinatesFor(loc).city }
  }
  return undefined
}
