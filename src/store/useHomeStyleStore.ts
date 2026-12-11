import { create } from "zustand"

/**
 * Which manager home to show, switched from beside the phone for a review: the widgets home, or the counterexample
 * with the inbox's top three in a card at the top and no For You section. Not saved.
 */
export const useHomeStyleStore = create<{ inboxTop: boolean; toggle: () => void }>()((set) => ({
  inboxTop: false,
  toggle: () => set((s) => ({ inboxTop: !s.inboxTop })),
}))
