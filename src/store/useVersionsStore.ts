import { create } from "zustand"

/** Where a section sat on the page, and how far the stage had scaled the phone (a section lays out at w / s). */
export type PickedRect = { x: number; y: number; w: number; h: number; s: number }

/** Versions mode: the page outlines the sections that have versions as the pointer moves over them; a click picks one. */
export const useVersionsStore = create<{
  on: boolean
  toggle: () => void
  set: (on: boolean) => void
  /** The section picked, by name, and where it sat on the page when it was. */
  picked: { name: string; rect: PickedRect } | null
  pick: (name: string, rect: PickedRect) => void
  clear: () => void
  /** Uses the version in the middle of the open carousel; the button under the phone calls it. */
  accept: (() => void) | null
  setAccept: (f: (() => void) | null) => void
  /** A version was confirmed: the phone comes forward while the version lands back on it. */
  confirming: boolean
  confirm: () => void
  /** The version each carousel was last looking at, chosen or not, so tapping back in opens where you left off. */
  viewed: Record<string, string>
  view: (name: string, id: string) => void
  /** The version chosen for each section, by section name and version id. */
  chosen: Record<string, string>
  choose: (name: string, id: string) => void
}>((set) => ({
  on: false,
  toggle: () => set((s) => ({ on: !s.on, picked: s.on ? null : s.picked, confirming: false })),
  set: (on) => set((s) => ({ on, picked: on ? s.picked : null, confirming: false })),
  picked: null,
  pick: (name, rect) => set({ picked: { name, rect } }),
  clear: () => set({ picked: null, confirming: false }),
  accept: null,
  setAccept: (accept) => set({ accept }),
  confirming: false,
  confirm: () => set({ confirming: true }),
  viewed: {},
  view: (name, id) => set((s) => ({ viewed: { ...s.viewed, [name]: id } })),
  chosen: {},
  choose: (name, id) => set((s) => ({ chosen: { ...s.chosen, [name]: id } })),
}))
