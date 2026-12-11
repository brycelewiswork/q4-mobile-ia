/**
 * "Get more from Homebase": features this business isn't using yet, at the bottom of every home. Same shape as the
 * Assistant's ideas (a title, one line on what it does for you, one button), with a set for managers and one for
 * employees. Placeholder copy.
 */
export type GetMoreItem = { id: string; title: string; detail: string; action: string }

/**
 * Owners and managers get one card: connect the POS. Without sales, labor is a guess. It's about a location, so it
 * shows where a location's own page is: the OAM home (its one location), and a location without a POS opened from the
 * multi-location home (named, so it's clear which). The multi-location home itself shows none.
 */
export const posItem = (location?: string): GetMoreItem => ({
  id: "pos",
  title: "Staff to your sales",
  detail: `Connect ${location ? `${location}'s` : "your"} POS to see labor against sales as the day goes, so you can add help before a rush or send someone home when it's slow.`,
  action: "Connect POS",
})

export const GET_MORE_EMPLOYEE: GetMoreItem[] = [
  { id: "cash-out", title: "Get paid before payday", detail: "Take some of what you've earned now", action: "See Cash Out" },
  { id: "reminders", title: "Turn on shift reminders", detail: "A nudge an hour before you're on", action: "Turn on" },
  { id: "trades", title: "Trade shifts from your phone", detail: "Swap with a teammate, your manager approves", action: "Try it" },
]
