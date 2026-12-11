import type { Action, Person, ShiftTimelineViewState, TimeClockViewState } from "../types"

/**
 * The Swift previews' time clock states (`MyShiftView.swift` `#Preview`s, built on
 * `TimeClockViewState.preview(...)`), for the demo. Times carry no-break spaces, as `TimeClockPhrasing`
 * writes them, so "9 am" holds together when the sentence wraps. The Swift preview's day is today's; this uses
 * Monday. Role colors are SwiftUI's dark-mode system colors.
 */

const NBSP = " "
const SHIFT_PHRASE = `Monday 9${NBSP}am to 5${NBSP}pm`

const GREEN = "#30D158"
const ORANGE = "#FF9F0A"

export const previewCoworkers: Person[] = [
  { id: 1, firstName: "Maya", lastName: "Chen" },
  { id: 2, firstName: "Priya", lastName: "Patel" },
  { id: 3, firstName: "Jordan", lastName: "Lee" },
  { id: 4, firstName: "Sam", lastName: "Rivera" },
  { id: 5, firstName: "Chris", lastName: "Nguyen" },
]

const previewTimeline: ShiftTimelineViewState = {
  startLabel: `9${NBSP}am`,
  endLabel: `5${NBSP}pm`,
  hasStarted: false,
  hasFinished: false,
  stops: [
    { kind: "rest", state: "upcoming" },
    { kind: "meal", state: "upcoming" },
    { kind: "rest", state: "upcoming" },
  ],
  progress: 0,
}

const clockIn: Action = { id: 0, title: "Clock in", icon: { image: "dbTimeClock" }, isPrimary: true }

/** Swift `TimeClockViewState.preview(...)`'s defaults. */
function preview(overrides: Partial<TimeClockViewState> = {}): TimeClockViewState {
  return {
    phase: "clockIn",
    locationAccess: { kind: "available" },
    shift: { phrase: SHIFT_PHRASE, options: [] },
    role: { phrase: "Baker", options: [] },
    roleColor: GREEN,
    coworkers: previewCoworkers,
    timeline: previewTimeline,
    actions: [clockIn],
    ...overrides,
  }
}

export const loading: TimeClockViewState = { phase: "loading", locationAccess: { kind: "available" }, coworkers: [], actions: [] }

export const scheduled = preview()

export const editable = preview({
  shift: {
    phrase: SHIFT_PHRASE,
    selectedID: 1,
    options: [
      { id: 0, title: "Unscheduled" },
      { id: 1, title: SHIFT_PHRASE },
    ],
  },
  role: {
    phrase: "Baker",
    selectedID: 1,
    options: [
      { id: 0, title: "No role" },
      { id: 1, title: "Baker" },
      { id: 2, title: "Barista" },
    ],
  },
  location: {
    phrase: "Fort Collins Co-Op",
    selectedID: 0,
    options: [
      { id: 0, title: "Fort Collins Co-Op" },
      { id: 1, title: "Larimer Square" },
    ],
  },
  roleColor: ORANGE,
})

export const tooEarly = preview({
  actions: [{ ...clockIn, isEnabled: false }],
  notice: "You can clock in in 25 minutes.",
})

export const locationNeedsPermission = preview({ locationAccess: { kind: "needsPermission" } })

export const clockedIn = preview({
  phase: "working",
  timeline: {
    ...previewTimeline,
    hasStarted: true,
    stops: [
      { kind: "rest", state: "taken" },
      { kind: "meal", state: "upcoming" },
      { kind: "rest", state: "upcoming" },
    ],
    progress: 0.4,
  },
  actions: [
    { id: 0, title: "30 min unpaid", icon: { symbol: "fork.knife" }, isPrimary: true },
    { id: 1, title: "Clock out", icon: { image: "dbClockOut" }, isPrimary: false },
  ],
})

/** Built with `.init(...)` in the Swift, not `.preview(...)`: no coworkers. */
export const confirmClockOut: TimeClockViewState = {
  phase: "working",
  locationAccess: { kind: "available" },
  shift: { phrase: SHIFT_PHRASE, options: [] },
  role: { phrase: "Baker", options: [] },
  roleColor: GREEN,
  coworkers: [],
  timeline: previewTimeline,
  actions: [
    { id: 0, title: "30 min unpaid", icon: { symbol: "fork.knife" }, isPrimary: false },
    { id: 1, title: "Clock out", icon: { image: "dbClockOut" }, isPrimary: true },
  ],
  confirmation: { actionID: 1, title: "Confirm clock out", icon: { image: "dbClockOut" } },
}

export const justClockedIn = preview({
  completion: { headline: [{ text: "Morning, you're clocked in", isEmphasized: true }] },
})

export const onBreak = preview({
  phase: "onBreak",
  timeline: {
    ...previewTimeline,
    hasStarted: true,
    stops: [
      { kind: "rest", state: "taken" },
      { kind: "meal", state: "active" },
      { kind: "rest", state: "upcoming" },
    ],
    progress: 0.5,
  },
  actions: [{ id: 0, title: "End break", icon: { symbol: "fork.knife" }, isPrimary: true }],
})

/** Every state by its Swift preview's name, for a demo picker. */
export const TIME_CLOCK_FIXTURES: Record<string, TimeClockViewState> = {
  Loading: loading,
  Scheduled: scheduled,
  Editable: editable,
  "Too early": tooEarly,
  Location: locationNeedsPermission,
  "Clocked in": clockedIn,
  "Confirm clock out": confirmClockOut,
  "Just clocked in": justClockedIn,
  "On break": onBreak,
}
