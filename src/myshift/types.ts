/**
 * My Shift's view states: a straight port of the Swift ones on employee-ios `hackathon/clockwork`
 * (`mobile/Screens/MyShift/**ViewState.swift`, `Shiftmates/ShiftmatesViewState.swift`,
 * `Main/Main/TimeClockAccessory/TimeClockAccessoryViewState.swift`). Views draw from these alone and send
 * what happens to the `MyShiftEventHandler` from `useMyShiftHandler()`. Names follow the Swift so the two
 * can be read side by side. Dates are `Date`s; `Option.id`/`Action.id` are indexes, as in the Swift.
 */

// MARK: - Time clock

export type Phase = "loading" | "clockIn" | "working" | "onBreak"

export type Option = { id: number; title: string }

/** A part of the heading's sentence you can tap to change (shift, role, location). */
export type EditableField = {
  phrase: string
  selectedID?: number
  /** More than one makes it editable. */
  options: Option[]
  /** "no role": shown dimmer. */
  isNone?: boolean
}
export const isEditable = (f: EditableField) => f.options.length > 1

export type Person = { id: number; firstName: string; lastName?: string; avatarURL?: string }

/**
 * An action's icon. `image` names a Designbase image (`dbTimeClock`, `dbClockOut`); `symbol` an SF Symbol
 * (`fork.knife`, `cup.and.saucer.fill`, `checkmark`). Map both to Tabler in the view.
 */
export type ActionIcon = { image: "dbTimeClock" | "dbClockOut" } | { symbol: string; bounces?: boolean }

export type Action = { id: number; title: string; icon: ActionIcon; isPrimary: boolean; isEnabled?: boolean }

export type LocationAccess = { kind: "available" } | { kind: "needsPermission" } | { kind: "unavailable"; message: string }

export type Confirmation = { actionID: number; title: string; icon: ActionIcon }

export type HeadlinePart = { text: string; isEmphasized?: boolean }

export type Completion = { headline?: HeadlinePart[] }

export type ShiftTitle = { day: string; hours: string }

export type TimeClockViewState = {
  phase: Phase
  shiftTitle?: ShiftTitle
  locationAccess: LocationAccess
  shift?: EditableField
  role?: EditableField
  location?: EditableField
  /** CSS color. */
  roleColor?: string
  coworkers: Person[]
  timeline?: ShiftTimelineViewState
  actions: Action[]
  confirmation?: Confirmation
  completion?: Completion
  headline?: HeadlinePart[]
  notice?: string
}

export type StopKind = "rest" | "meal"
export type StopState = "upcoming" | "active" | "taken"
export type Stop = { kind: StopKind; state: StopState }

/**
 * Swift `TimelineMorph`: the timeline's nodes and the end of day's rows share these ids, so each node moves
 * across the page into its row when the shift ends. Use as a motion `layoutId` inside the page's
 * `<LayoutGroup id="timeline-morph">`: the start cap, the end cap, and each break by its index.
 */
export const MORPH = { start: "morph-start", end: "morph-end", breakNode: (i: number) => `morph-break-${i}` }

export type ShiftTimelineViewState = {
  startLabel?: string
  endLabel?: string
  hasStarted: boolean
  hasFinished: boolean
  stops: Stop[]
  /** 0–1. */
  progress: number
}

// MARK: - Today

export type TaskRow = { id: number; title: string; isCompleted: boolean; isLoading: boolean; isError: boolean; needsPhoto?: boolean }
export type MyShiftTasksViewState = { rows: TaskRow[] }
export const tasksDone = (t: MyShiftTasksViewState) => t.rows.filter((r) => r.isCompleted).length
export const tasksAllDone = (t: MyShiftTasksViewState) => t.rows.every((r) => r.isCompleted)
export const tasksNextTitle = (t: MyShiftTasksViewState) => t.rows.find((r) => !r.isCompleted)?.title
export const tasksSaving = (t: MyShiftTasksViewState) => t.rows.some((r) => r.isLoading)

export type MyShiftTodayViewState = {
  note?: { authorName?: string; text: string }
  tasks?: MyShiftTasksViewState
}

// MARK: - Location

export type MyShiftLocationViewState = {
  name: string
  address?: string
  latitude?: number
  longitude?: number
  /** Meters, when the location enforces being close to clock in. */
  geofenceRadius?: number
}

// MARK: - Cheers (shout outs)

export type CheerPerson = { name: string; avatarURL?: string }
export type Cheer = {
  id: string
  /** The shout out's kind, such as "Team Player". */
  title: string
  message?: string
  recipient?: CheerPerson
  author?: CheerPerson
  createdAt?: Date
  isLiked: boolean
}
export type MyShiftCheersViewState = { cheers: Cheer[]; hasMore: boolean }

// MARK: - End of day

export type EndOfDayStopKind = "clock" | "rest" | "meal"
export type EndOfDayStop = { id: number; title: string; time: string; kind: EndOfDayStopKind; morphID?: string }
export type NextShift = {
  day: string
  hours: string
  role?: string
  location?: string
  start: Date
  end: Date
  locationCity?: string
}
export type MyShiftEndOfDayViewState = {
  title: string
  date: string
  stops: EndOfDayStop[]
  timeWorked?: string
  expectedPay?: string
  asksForCashTips: boolean
  cashTips: string
  asksForRating: boolean
  rating: number
  ratingComment: string
  canGiveCheer: boolean
  nextShift?: NextShift
  isWrapped: boolean
}

// MARK: - Page

export type MyShiftViewState = {
  timeClock: TimeClockViewState
  today?: MyShiftTodayViewState
  location?: MyShiftLocationViewState
  cheers?: MyShiftCheersViewState
  endOfDay?: MyShiftEndOfDayViewState
}

// MARK: - Shiftmates

export type ShiftmatesPerson = { id: number; name: string; avatarURL?: string; role?: string; start?: string; end?: string }
export type ShiftmatesViewState = {
  you?: ShiftmatesPerson
  onTheClock: ShiftmatesPerson[]
  later: ShiftmatesPerson[]
  canMessage: boolean
}

// MARK: - Tab bar accessory

export type AccessoryOption = { id: number; title: string }
export type AccessoryAction =
  | { kind: "meal"; options: AccessoryOption[]; isEnabled: boolean }
  | { kind: "rest"; options: AccessoryOption[]; isEnabled: boolean }
  | { kind: "endBreak"; stop: StopKind }
  | { kind: "clockOut" }
export type TimeClockAccessoryViewState = { title: string; subtitle?: string; actions: AccessoryAction[] }

/** An action picked from the tab bar's time clock, for My Shift to take when it opens. */
export type MyShiftLaunchAction = { kind: "startBreak"; mandatedBreakId: number } | { kind: "endBreak" } | { kind: "clockOut" }

// MARK: - Events

/** Everything My Shift's views can ask for. Mirrors `MyShiftEventHandler.swift`, plus the web's navigation. */
export type MyShiftEventHandler = {
  perform: (actionID: number) => void
  selectLocation: (id: number) => void
  selectShift: (id: number) => void
  selectRole: (id: number) => void
  cancelConfirmation: () => void
  enableLocation: () => void
  showShiftmates: () => void
  loadMoreCheers: () => void
  toggleCheerLike: (id: string) => void
  giveCheer: () => void
  showAllCheers: () => void
  openNextShift: () => void
  tradeNextShift: () => void
  addNextShiftToCalendar: () => void
  completeTask: (id: number) => void
  openAllTasks: () => void
  updateCashTips: (text: string) => void
  rateShift: (rating: number) => void
  updateRatingComment: (text: string) => void
  finishDay: () => void
}
