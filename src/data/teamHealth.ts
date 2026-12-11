import type { Location } from "@/data/locations"

/**
 * Team Health: how a location's team is doing as a group (attitude and morale, not anyone's personal health), read from
 * signals Homebase already has. Modeled on Apple's Vitals: each signal has a usual range, and what matters is which ones
 * step outside it this week, in either direction.
 */
export type TeamSignalId = "callouts" | "late" | "swaps" | "overtime" | "tone"

export type TeamSignal = {
  id: TeamSignalId
  label: string
  /** This week so far. */
  value: number
  /** The usual range: this location's recent weeks, or similar businesses until it has enough history. */
  lo: number
  hi: number
  /** How a value reads, "4 hrs" or "72%". */
  format: (n: number) => string
}

const count = (n: number) => `${n}`
const BASE: Omit<TeamSignal, "value">[] = [
  { id: "callouts", label: "Call-Outs", lo: 0, hi: 2, format: count },
  { id: "late", label: "Late Clock-Ins", lo: 3, hi: 6, format: count },
  { id: "swaps", label: "Shift Changes", lo: 3, hi: 7, format: count },
  { id: "overtime", label: "Overtime", lo: 2, hi: 8, format: (n) => `${n} hrs` },
  { id: "tone", label: "Message Tone", lo: 65, hi: 80, format: (n) => `${n}% positive` },
]

// The five signals most likely to move with morale rather than with noise. Dropped: message volume (it rises with
// busy weeks and schedule churn, and could mean good or bad) and Cash Out use (it follows pay timing and personal
// finances more than how people feel about work).

// This week at each location, in BASE order. Montgomery (the OAM home) has two outliers so the card has a story to tell.
const WEEK: Record<string, number[]> = {
  montgomery: [4, 11, 6, 4, 71],
  harbor: [1, 4, 5, 7, 74],
  east44: [2, 5, 8, 3, 63],
  elm: [1, 3, 4, 5, 77],
}
const FALLBACK = [1, 4, 5, 5, 72]

/** A sentence's worth of why, for the summary when a location has outliers. Demo copy. */
const WHY: Record<string, string> = {
  montgomery: "mostly on Tuesday's close",
  east44: "after Monday's schedule change",
}

export function teamSignals(loc: Location): TeamSignal[] {
  const week = WEEK[loc.id] ?? FALLBACK
  return BASE.map((s, i) => ({ ...s, value: week[i] }))
}

/** Above or below the usual range, or inside it. */
export const side = (s: TeamSignal): "above" | "below" | null => (s.value > s.hi ? "above" : s.value < s.lo ? "below" : null)
export const outliers = (ss: TeamSignal[]) => ss.filter((s) => side(s))

/** "2 Outliers", "1 Outlier", or "Typical" when everything is in range. */
export const headline = (ss: TeamSignal[]) => {
  const n = outliers(ss).length
  return n === 0 ? "Typical" : `${n} Outlier${n === 1 ? "" : "s"}`
}

/** "Usually 3–6" */
export const usual = (s: TeamSignal) => `Usually ${s.format(s.lo).replace(/ hrs$|% positive$/, "")}–${s.format(s.hi)}`

/**
 * Where a value sits for drawing, 0 (bottom or left) to 1 (top or right). The usual range fills BAND_LO to BAND_HI; a
 * value outside it sits in the middle of the zone on that side.
 */
/** In range reads in the Team Health widget's color; out of range is peach, and it also sits outside the band, so it isn't told by color alone. */
export const IN_RANGE = "var(--viz-team)"
export const OUT_OF_RANGE = "var(--ios-peach)"
export const BAND = "color-mix(in srgb, var(--viz-team) 14%, transparent)"
/** The zones above and below the usual range: the same tint, fainter, so the usual range still reads first. */
export const BAND_OUTER = "color-mix(in srgb, var(--viz-team) 6%, transparent)"

// Asymmetric zones: low 15%, usual 65%, high 20% (bottom to top).
export const BAND_LO = 0.15
export const BAND_HI = 0.8
export function placeOf(s: TeamSignal) {
  const span = Math.max(1, s.hi - s.lo)
  // An outlier sits in the middle of its zone: the outer zones are thin, and how far out it is reads from the number.
  if (s.value > s.hi) return (BAND_HI + 1) / 2
  if (s.value < s.lo) return BAND_LO / 2
  return BAND_LO + (BAND_HI - BAND_LO) * ((s.value - s.lo) / span)
}

/** How far outside its usual range a signal sits, in range widths: 0 inside it. */
const reach = (s: TeamSignal) => Math.max(s.value - s.hi, s.lo - s.value, 0) / Math.max(1, s.hi - s.lo)

/** The card's one sentence: the signal furthest outside its usual range, which way, and a guess at why. */
export function teamSummary(loc: Location, ss: TeamSignal[]) {
  const out = outliers(ss)
  if (!out.length) return "Every signal is in its usual range this week."
  const top = out.reduce((a, b) => (reach(b) > reach(a) ? b : a))
  const name = top.label[0].toUpperCase() + top.label.slice(1).toLowerCase()
  const why = WHY[loc.id] ? `, ${WHY[loc.id]}` : ""
  return `${name} ran ${side(top)} usual this week${why}.`
}
