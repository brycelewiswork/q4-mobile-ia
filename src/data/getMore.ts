/**
 * "Get more from Homebase": features this business isn't using yet, at the bottom of every home. Same shape as the
 * Assistant's ideas (a title, one line on what it does for you, one button), with a set for managers and one for
 * employees. Only genuine upsells: paid features or products someone isn't using yet, never a setting or a free
 * feature they already have (shift reminders and trades don't count). Placeholder copy.
 */
export type GetMoreItem = { id: string; title: string; detail: string; action: string }

/**
 * Owners and managers lead with connecting the POS. Without sales, labor is a guess. It's about a location, so it
 * shows where a location's own page is: the OAM home (its one location), and a location without a POS opened from the
 * multi-location home (named, so it's clear which). The multi-location home itself shows none.
 */
export const posItem = (location?: string): GetMoreItem => ({
  id: "pos",
  title: "Staff to your sales",
  detail: `Connect ${location ? `${location}'s` : "your"} POS to see labor against sales as the day goes, so you can add help before a rush or send someone home when it's slow.`,
  action: "Connect POS",
})

/** The OAM home's other upsells, after the POS card: Homebase products beyond scheduling, time and payroll. */
export const GET_MORE_OAM: GetMoreItem[] = [
  { id: "hr", title: "Stay on top of labor law", detail: "HR & Compliance tracks break rules, overtime and required forms, with HR experts on call.", action: "See HR & Compliance" },
  { id: "benefits", title: "Offer health benefits", detail: "Give your team health, dental and vision plans, with the deductions run through payroll.", action: "See benefits" },
]

/** Employees: not much to sell, so just Cash Out. */
export const GET_MORE_EMPLOYEE: GetMoreItem[] = [
  { id: "cash-out", title: "Get paid before payday", detail: "Take some of what you've earned now", action: "See Cash Out" },
]
