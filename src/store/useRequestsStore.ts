import { create } from "zustand"
import type { Location, RequestItem } from "@/data/locations"

export type Decision = "approved" | "declined"

type State = {
  decided: Record<string, Decision>
  /** Requests created with the "Add request" button, per location (appended after the seeded ones). */
  added: Record<string, RequestItem[]>
  decide: (id: string, d: Decision) => void
  /** Takes a decision back (the inbox's Undo). */
  undecide: (id: string) => void
  /** Inbox items that aren't requests (assistant suggestions, hiring), handled with their action button. */
  done: Record<string, true>
  setDone: (id: string, on: boolean) => void
  /** Inbox rows swiped away. Not persisted, like the rest: a reload brings them back. */
  deleted: Record<string, true>
  remove: (id: string) => void
  addRequest: (locId: string, r: RequestItem) => void
}

/** Approve / decline decisions, by request id. Not persisted: a reload resets. */
export const useRequestsStore = create<State>()((set) => ({
  decided: {},
  added: {},
  decide: (id, d) => set((s) => ({ decided: { ...s.decided, [id]: d } })),
  undecide: (id) => set((s) => { const { [id]: _, ...rest } = s.decided; return { decided: rest } }),
  done: {},
  setDone: (id, on) => set((s) => { const { [id]: _, ...rest } = s.done; return { done: on ? { ...rest, [id]: true } : rest } }),
  deleted: {},
  remove: (id) => set((s) => ({ deleted: { ...s.deleted, [id]: true } })),
  addRequest: (locId, r) => set((s) => ({ added: { ...s.added, [locId]: [...(s.added[locId] ?? []), r] } })),
}))

/** Seeded + added requests for a location. */
export const requestsFor = (loc: Location, added: Record<string, RequestItem[]>): RequestItem[] => [
  ...loc.requests,
  ...(added[loc.id] ?? []),
]

/** Requests that still need the user's decision (team + business, undecided). */
export const pendingFor = (
  loc: Location,
  decided: Record<string, Decision>,
  added: Record<string, RequestItem[]> = {},
): RequestItem[] => requestsFor(loc, added).filter((r) => r.scope !== "mine" && !decided[r.id])
