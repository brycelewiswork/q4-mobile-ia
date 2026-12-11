import type { MyShiftTasksViewState, MyShiftTodayViewState } from "../types"

/** Swift `MyShiftTasksViewState.preview` (MyShiftTasksCard.swift). Row 3 failed to save. */
export const previewTasks: MyShiftTasksViewState = {
  rows: [
    { id: 1, title: "Open the back door and turn on the ovens", isCompleted: true, isLoading: false, isError: false },
    { id: 2, title: "Feed the sourdough starter", isCompleted: false, isLoading: false, isError: false },
    { id: 3, title: "Bake the holiday pies", isCompleted: false, isLoading: false, isError: true },
    { id: 4, title: "Restock the display case", isCompleted: false, isLoading: false, isError: false },
  ],
}

/** The tasks card's "#Preview" with no tasks: "Complete! Go team!" and a full ring. */
export const previewTasksEmpty: MyShiftTasksViewState = { rows: [] }

/** Swift `previewToday` (MyShiftView.swift). The Swift preview has no tasks; `previewTodayWithTasks` adds them. */
export const previewToday: MyShiftTodayViewState = {
  note: { authorName: "Alex Morgan", text: "Holiday prep: pies first, then the sourdough. Use the back door." },
}

export const previewTodayWithTasks: MyShiftTodayViewState = { ...previewToday, tasks: previewTasks }

/** A note the server sent without its author: "Shift note". */
export const previewTodayNoAuthor: MyShiftTodayViewState = {
  note: { text: "Holiday prep: pies first, then the sourdough. Use the back door." },
  tasks: previewTasks,
}
