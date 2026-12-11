import type { Cheer, MyShiftCheersViewState } from "../types"
import type { CheerTeammate } from "./CheerFlowScreen"

/**
 * Swift `MyShiftCheersSamples.swift` (the TEMP-DEMO shout outs the loader shows when the Celebration channel
 * has none), dated relative to `now`. Newest first, as the loader sorts them.
 */
export function cheerSamples(now: Date = new Date()): Cheer[] {
  const sample = (id: number, title: string, recipient: string, author: string, hoursAgo: number, message?: string, isLiked = false): Cheer => ({
    id: `demo-${id}`,
    title,
    message,
    recipient: { name: recipient },
    author: { name: author },
    createdAt: new Date(now.getTime() - hoursAgo * 3_600_000),
    isLiked,
  })
  return [
    sample(
      1,
      "Team Player",
      "Natalie Snyder",
      "Mallory Kreikemeier",
      2,
      "Shout out nat for doing the dishes and filling ice bags today when she came in. " +
        "It was genuinely the last thing I wanted to do today and she did it like a champ!!",
    ),
    sample(2, "Above & Beyond", "Maya Chen", "Priya Patel", 5, "Huge lunch rush and you kept every table moving. Thank you!", true),
    sample(
      3,
      "Great Attitude",
      "Jordan Lee",
      "Sam Rivera",
      9,
      "Kept everyone laughing through a brutal double. The whole team felt it, and so " +
        "did the guests. Please never change. We wrote this one long on purpose to see how " +
        "it wraps, cuts off at four lines on the card, and opens up with See more so the " +
        "whole thing can be read without leaving the page. One more sentence to be sure.",
    ),
    sample(4, "Neat & Tidy", "Sam Rivera", "Chris Nguyen", 26),
    sample(5, "Above & Beyond", "Chris Nguyen", "Alex Morgan", 50, "Stayed late to help me restock the whole back room."),
    sample(6, "Team Player", "Alex Morgan", "Maya Chen", 75, "Thanks for jumping on the register when we were slammed!"),
    sample(7, "Great Attitude", "Maya Chen", "Jordan Lee", 200, "Always smiling, even at 6am."),
    sample(8, "Team Player", "Priya Patel", "Natalie Snyder", 340, "Covered my close without being asked."),
    sample(9, "Neat & Tidy", "Jordan Lee", "Mallory Kreikemeier", 500),
    sample(10, "Above & Beyond", "Sam Rivera", "Priya Patel", 700, "Trained the new hire on a day off."),
    sample(11, "Great Attitude", "Chris Nguyen", "Maya Chen", 900, "Brought the energy all week."),
    sample(12, "Team Player", "Natalie Snyder", "Alex Morgan", 1_200, "Picked up three shifts for us."),
  ]
}

export const CHEER_SAMPLES: Cheer[] = cheerSamples()

/** The loader's debug state: the samples, with `hasMore` on so "See more" can always be reached. */
export const CHEERS_SAMPLE_STATE: MyShiftCheersViewState = { cheers: CHEER_SAMPLES, hasMore: true }

/** Swift `MyShiftCheerCard` previews ("Card", "One cheer"). */
export const CHEER_PREVIEWS: Cheer[] = CHEER_SAMPLES.slice(0, 2)

/**
 * Who a shout out can go to. The Swift loads them from the location (`CoworkersBottomSheetViewModel`); these
 * are the people in the samples, so the flow and the cards name the same team.
 */
export const CHEER_TEAMMATES: CheerTeammate[] = [
  { id: 101, name: "Alex Morgan" },
  { id: 102, name: "Chris Nguyen" },
  { id: 103, name: "Jordan Lee" },
  { id: 104, name: "Mallory Kreikemeier" },
  { id: 105, name: "Maya Chen" },
  { id: 106, name: "Natalie Snyder" },
  { id: 107, name: "Priya Patel" },
  { id: 108, name: "Sam Rivera" },
]
