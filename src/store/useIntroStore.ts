import { create } from "zustand"

/**
 * The home's first-load intro: on the first open only (once per page load), the employee home blurs up in three
 * sections, then the "Try the new Inbox" tip appears. `pending` is read once by each section as it mounts, so switching
 * personas or tabs afterwards never replays it. Not saved.
 */
export const useIntroStore = create<{ pending: boolean; finish: () => void }>()((set) => ({
  pending: true,
  finish: () => set({ pending: false }),
}))
