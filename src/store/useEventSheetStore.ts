import { create } from "zustand"
import type { Location, LocationEvent } from "@/data/locations"

export type OpenEvent = LocationEvent & { loc: Location; dayLabel: string }

/** The event a tap opened, shown in a half sheet over the whole screen (Home renders it). Not saved. */
export const useEventSheetStore = create<{ event: OpenEvent | null; open: (e: OpenEvent) => void; close: () => void }>((set) => ({
  event: null,
  open: (event) => set({ event }),
  close: () => set({ event: null }),
}))
