import type { ShiftmatesPerson, ShiftmatesViewState } from "../types"

/**
 * The Swift preview's people (`ShiftmatesView.swift`, `previewState`), with the sketch's photos: the signed-in
 * person's own avatar for "you", the four shiftmate photos for the next four, and initials for the rest, as the
 * Swift's `Avatar` shows when there is no photo.
 */
const person = (id: number, name: string, role: string, start: string, end: string, avatarURL?: string): ShiftmatesPerson => ({
  id,
  name,
  role,
  start,
  end,
  avatarURL,
})

export const SHIFTMATES_FIXTURE: ShiftmatesViewState = {
  you: person(0, "Jordan Rivera", "Baker", "9 am", "5 pm", "/phone/avatar.jpg"),
  onTheClock: [
    person(1, "Maya Chen", "Cashier", "7 am", "3 pm", "/phone/mate-1.jpg"),
    person(2, "Priya Patel", "Prep Cook", "8 am", "4 pm", "/phone/mate-2.jpg"),
    person(3, "Devon Brooks", "Line Cook", "8:30 am", "2:30 pm", "/phone/mate-3.jpg"),
  ],
  later: [
    person(4, "Sam Ortiz", "Cashier", "12 pm", "8 pm", "/phone/mate-4.jpg"),
    person(5, "Luis Romero", "Dishwasher", "4 pm", "11 pm"),
    person(6, "Ana Lima", "Server", "5 pm", "11 pm"),
  ],
  canMessage: true,
}

/** Swift preview "Only you": the empty state. */
export const SHIFTMATES_ONLY_YOU: ShiftmatesViewState = { you: SHIFTMATES_FIXTURE.you, onTheClock: [], later: [], canMessage: true }

/** The employee's hours, for the page's subtitle slot. */
export const SHIFTMATES_HOURS = "9 am – 5 pm"
