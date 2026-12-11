import { create } from "zustand"

/**
 * Tapping Home in the tab bar while already on Home scrolls it back to the top, as iOS does. The tab bar bumps `home`;
 * Home's scroller watches it.
 */
export const useScrollTopStore = create<{ home: number; bumpHome: () => void }>()((set) => ({
  home: 0,
  bumpHome: () => set((s) => ({ home: s.home + 1 })),
}))
