import type { MyShiftEndOfDayViewState } from "../types"

/**
 * The Swift preview's end of day (`previewEndOfDay` in `MyShiftView.swift`): a Tuesday shift with two rest
 * breaks and a meal, tips and a rating to close out, and Wednesday's shift next.
 *
 * Two additions the preview leaves to the view model: `date` (the toolbar's line once the heading scrolls
 * away) and each stop's `morphID`, set the way `endOfDayStops` sets them, so the timeline's nodes have rows
 * to move into. Dec 1 2026 is a Tuesday, so the next shift's dates match its "Wednesday, Dec 2".
 */
export const previewEndOfDay: MyShiftEndOfDayViewState = {
  title: "Your Tuesday shift",
  date: "Tuesday, December 1st",
  stops: [
    { id: 0, title: "Clocked in", time: "9 am", kind: "clock", morphID: "start" },
    { id: 1, title: "Break 1", time: "10:13 am – 10:23 am", kind: "rest", morphID: "break-0" },
    { id: 2, title: "Meal", time: "2:42 pm – 3:05 pm", kind: "meal", morphID: "break-1" },
    { id: 3, title: "Break 2", time: "4:04 pm – 4:15 pm", kind: "rest", morphID: "break-2" },
    { id: 4, title: "Clocked out", time: "5:01 pm", kind: "clock", morphID: "end" },
  ],
  timeWorked: "8h 14m",
  expectedPay: "$144.40",
  asksForCashTips: true,
  cashTips: "",
  asksForRating: true,
  rating: 0,
  ratingComment: "",
  canGiveCheer: true,
  nextShift: {
    day: "Wednesday, Dec 2",
    hours: "7 am to 3 pm",
    role: "Baker",
    location: "Fort Collins Food Co-Op",
    start: new Date(2026, 11, 2, 7, 0),
    end: new Date(2026, 11, 2, 15, 0),
    locationCity: "Fort Collins",
  },
  isWrapped: false,
}

/** The preview "That's a wrap": the same day once Done is tapped. */
export const previewEndOfDayWrapped: MyShiftEndOfDayViewState = { ...previewEndOfDay, isWrapped: true }
