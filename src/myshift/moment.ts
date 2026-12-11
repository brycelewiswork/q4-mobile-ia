import { duration, time } from "./phrasing"
import type { AccessoryAction, HeadlinePart, StopKind, TimeClockAccessoryViewState } from "./types"

/**
 * Swift `ShiftMoment`: where the employee is in their shift right now, which My Shift's heading and the tab bar's
 * time clock each put in their own words. Pure: it reads only the shift it's given.
 */
export type TimeOfDay = "morning" | "afternoon" | "evening" | "night"
export type ShiftMoment =
  | { kind: "justClockedIn"; timeOfDay: TimeOfDay }
  | { kind: "onTheClock"; worked: number }
  | { kind: "endingSoon"; left: number }
  | { kind: "endJustPassed" }
  | { kind: "endedAgo"; ago: number }
  | { kind: "breakStarted"; stop: StopKind }
  | { kind: "onBreak"; stop: StopKind; left: number }
  | { kind: "breakEnding"; stop: StopKind }
  | { kind: "breakEnded"; stop: StopKind; ago: number }
  | { kind: "reminder"; stop: StopKind; onlyBreaks: boolean }
  | { kind: "lastChance"; stop: StopKind }

const MIN = 60_000
const GREETING = 15 * MIN
const ENDING_SOON = 60 * MIN
const END_JUST_PASSED = 5 * MIN
const BREAK_EDGE = MIN
const REMINDER_LEAD = 120 * MIN
const REMINDER_LENGTH = 15 * MIN
const LAST_CHANCE = 10 * MIN

/** A mandated break the location allows. `paid` is a rest; unpaid is a meal. */
export type BreakRule = { id: number; paid: boolean; minutes: number; mandatory: boolean; workPeriodHours: number; shortTitle: string }
export type TakenBreak = { ruleId: number; kind: StopKind; start: Date; end?: Date; dueBack: Date }

/** The shift as the "server" knows it: what `DashboardTimeclockCurrentShiftMetadata` carries. */
export type CurrentShift = {
  clockedInAt: Date
  shiftStart?: Date
  /** Undefined for an unscheduled shift. */
  shiftEnd?: Date
  breaks: TakenBreak[]
  suggestedMealStart?: Date
  suggestedMealDeadline?: Date
}

export const timeOfDay = (d: Date): TimeOfDay => {
  const h = d.getHours()
  return h >= 5 && h < 12 ? "morning" : h >= 12 && h < 17 ? "afternoon" : h >= 17 && h < 22 ? "evening" : "night"
}

export const currentBreak = (s: CurrentShift) => s.breaks.find((b) => !b.end)

export function makeMoment(s: CurrentShift | undefined, rules: BreakRule[], now: Date): ShiftMoment | undefined {
  if (!s) return undefined
  const t = now.getTime()
  const active = currentBreak(s)
  if (active) {
    const start = active.start.getTime()
    const due = active.dueBack.getTime()
    if (t - start < BREAK_EDGE) return { kind: "breakStarted", stop: active.kind }
    if (t < due - BREAK_EDGE) return { kind: "onBreak", stop: active.kind, left: due - t }
    if (t < due + BREAK_EDGE) return { kind: "breakEnding", stop: active.kind }
    return { kind: "breakEnded", stop: active.kind, ago: t - due }
  }
  const inAt = s.clockedInAt.getTime()
  const end = s.shiftEnd?.getTime()
  if (t - inAt < GREETING) return { kind: "justClockedIn", timeOfDay: timeOfDay(s.clockedInAt) }
  if (end !== undefined && t >= end) return t < end + END_JUST_PASSED ? { kind: "endJustPassed" } : { kind: "endedAgo", ago: t - end }
  const reminder = breakReminder(s, rules, end, t)
  if (reminder) return reminder
  if (end !== undefined && end - t <= ENDING_SOON) return { kind: "endingSoon", left: end - t }
  return { kind: "onTheClock", worked: t - inAt }
}

function breakReminder(s: CurrentShift, rules: BreakRule[], end: number | undefined, t: number): ShiftMoment | undefined {
  const hasMealRule = rules.some((r) => !r.paid)
  const restRules = rules.filter((r) => r.paid)
  if (hasMealRule && !s.breaks.some((b) => b.kind === "meal")) {
    const deadline = s.suggestedMealDeadline?.getTime()
    if (deadline !== undefined && t >= deadline - LAST_CHANCE && t < deadline) return { kind: "lastChance", stop: "meal" }
    const suggested = s.suggestedMealStart?.getTime()
    if (suggested !== undefined && t >= suggested && (deadline === undefined || t < deadline)) return { kind: "reminder", stop: "meal", onlyBreaks: false }
  }
  if (end !== undefined && restRules.length && !s.breaks.some((b) => b.kind === "rest")) {
    const shortest = Math.min(...restRules.map((r) => r.minutes)) * MIN
    const stopsFitting = end - shortest
    if (t >= stopsFitting - LAST_CHANCE && t < stopsFitting) return { kind: "lastChance", stop: "rest" }
    const start = end - REMINDER_LEAD
    if (t >= start && t < start + REMINDER_LENGTH) return { kind: "reminder", stop: "rest", onlyBreaks: !hasMealRule }
  }
  return undefined
}

// MARK: - The heading's words (MyShiftViewModel+Headline.swift)

export function headline(m: ShiftMoment | undefined, firstName?: string): HeadlinePart[] | undefined {
  if (!m) return undefined
  const news = (text: string): HeadlinePart[] => [{ text, isEmphasized: true }]
  const named = (withName: (n: string) => string, without: string) => news(firstName ? withName(firstName) : without)
  switch (m.kind) {
    case "justClockedIn":
      return news(m.timeOfDay === "night" ? "You're clocked in, night owl" : `${cap(m.timeOfDay)}, you're clocked in`)
    case "onTheClock":
      return [{ text: "On the clock for" }, { text: duration(m.worked), isEmphasized: true }]
    case "endingSoon":
      return [{ text: "Shift ends in" }, { text: duration(m.left), isEmphasized: true }]
    case "endJustPassed":
      return named((n) => `Time to clock out, ${n}`, "Time to clock out")
    case "endedAgo":
      return [{ text: "Your shift ended" }, { text: duration(m.ago), isEmphasized: true }, { text: "ago" }]
    case "breakStarted":
      return m.stop === "meal" ? named((n) => `Enjoy your meal, ${n}`, "Enjoy your meal") : named((n) => `Enjoy your break, ${n}`, "Enjoy your break")
    case "onBreak":
      return [{ text: m.stop === "meal" ? "Meal ends in" : "Break ends in" }, { text: duration(m.left), isEmphasized: true }]
    case "breakEnding":
      return news(m.stop === "meal" ? "Meal's over" : "Break's over")
    case "breakEnded":
      return [{ text: m.stop === "meal" ? "Your meal ended" : "Your break ended" }, { text: duration(m.ago), isEmphasized: true }, { text: "ago" }]
    case "reminder":
      if (m.stop === "rest" && m.onlyBreaks) return named((n) => `Ready for a break, ${n}?`, "Ready for a break?")
      return m.stop === "rest" ? named((n) => `Time for your break, ${n}?`, "Time for your break?") : named((n) => `Time for your meal, ${n}?`, "Time for your meal?")
    case "lastChance":
      return m.stop === "rest" ? named((n) => `Take a break, ${n}?`, "Take a break?") : named((n) => `Take a meal, ${n}?`, "Take a meal?")
  }
}
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)

// MARK: - The tab bar's time clock (TimeClockAccessoryViewState.swift)

const ENCOURAGEMENTS = [
  "Finish line in sight", "Home stretch", "Almost there", "Bringing it home", "Nearly off the clock", "Look at you go",
  "Last lap", "Great work today", "Solid day's work", "Clocking out soon", "Nearly done", "Strong finish ahead",
]

const dayOfYear = (d: Date) => Math.floor((d.getTime() - new Date(d.getFullYear(), 0, 0).getTime()) / 86_400_000)

/**
 * The meal and break menus: the location's unpaid and paid breaks, one per length, shortest first. A kind the
 * location doesn't have isn't offered. Enabled while the shift allows a break (the prototype: while clocked in).
 */
function breakActions(rules: BreakRule[]): AccessoryAction[] {
  const seen = new Set<string>()
  const unique = rules.filter((r) => !seen.has(`${r.paid}-${r.minutes}`) && seen.add(`${r.paid}-${r.minutes}`)).sort((a, b) => a.minutes - b.minutes)
  const options = (paid: boolean) => unique.filter((r) => r.paid === paid).map((r) => ({ id: r.id, title: r.shortTitle }))
  const actions: AccessoryAction[] = []
  if (options(false).length) actions.push({ kind: "meal", options: options(false), isEnabled: true })
  if (options(true).length) actions.push({ kind: "rest", options: options(true), isEnabled: true })
  return actions
}

const GREETINGS: Record<TimeOfDay, string> = { morning: "Morning, you're in", afternoon: "Afternoon, you're in", evening: "Evening, you're in", night: "Night owl, you're in" }

export function accessoryState(s: CurrentShift | undefined, rules: BreakRule[], now: Date): TimeClockAccessoryViewState {
  const m = makeMoment(s, rules, now)
  if (!s || !m) return { title: "Loading…", actions: [{ kind: "meal", options: [], isEnabled: false }, { kind: "rest", options: [], isEnabled: false }] }
  const end = s.shiftEnd
  const active = currentBreak(s)
  const backBy = active ? `Back by ${time(active.dueBack)}` : undefined
  const t = now.getTime()
  const breaks = breakActions(rules)
  const leftUntilEnd = end ? duration(end.getTime() - t) : undefined
  switch (m.kind) {
    case "justClockedIn":
      return { title: GREETINGS[m.timeOfDay], subtitle: `Clocked in at ${time(s.clockedInAt)}`, actions: breaks }
    case "onTheClock":
      return { title: `On the clock for ${duration(m.worked)}`, subtitle: end ? `Shift ends at ${time(end)}` : `Clocked in at ${time(s.clockedInAt)}`, actions: breaks }
    case "endingSoon":
      return { title: `Shift ends in ${duration(m.left)}`, subtitle: ENCOURAGEMENTS[dayOfYear(now) % ENCOURAGEMENTS.length], actions: breaks }
    case "endJustPassed":
      return { title: "Time to clock out", subtitle: end ? `Shift ended at ${time(end)}` : undefined, actions: [{ kind: "clockOut" }] }
    case "endedAgo":
      return { title: "You're still clocked in", subtitle: `Shift ended ${duration(m.ago)} ago`, actions: [{ kind: "clockOut" }] }
    case "breakStarted":
      return { title: m.stop === "meal" ? "Enjoy your meal" : "Enjoy your break", subtitle: backBy, actions: [{ kind: "endBreak", stop: m.stop }] }
    case "onBreak":
      return { title: `${m.stop === "meal" ? "Meal" : "Break"} ends in ${duration(m.left)}`, subtitle: backBy, actions: [{ kind: "endBreak", stop: m.stop }] }
    case "breakEnding":
      return { title: m.stop === "meal" ? "Meal's over" : "Break's over", subtitle: backBy, actions: [{ kind: "endBreak", stop: m.stop }] }
    case "breakEnded":
      return { title: `${m.stop === "meal" ? "Meal" : "Break"} ended ${duration(m.ago)} ago`, subtitle: active ? `Due back at ${time(active.dueBack)}` : undefined, actions: [{ kind: "endBreak", stop: m.stop }] }
    case "reminder":
      return { title: m.stop === "meal" ? "Time for your meal?" : "Time for your break?", subtitle: leftUntilEnd && `${leftUntilEnd} until you're off`, actions: breaks }
    case "lastChance":
      return { title: m.stop === "meal" ? "Take a meal?" : "Take a break?", subtitle: leftUntilEnd && `Last chance, ${leftUntilEnd} left`, actions: breaks }
  }
}
