import { create } from "zustand"

/** Whether the homes show "Get more from Homebase" at the bottom. Toggled from beside the phone; not saved. */
export const useGetMoreStore = create<{ on: boolean; toggle: () => void }>()((set) => ({
  on: false, // Off by default; switched on from beside the phone.
  toggle: () => set((s) => ({ on: !s.on })),
}))
