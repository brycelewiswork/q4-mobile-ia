import { create } from "zustand"

/**
 * Whether the managers' Assistant is on, switched from beside the phone. Off is today's product: the Inbox holds only
 * real notifications and requests, with no Assistant items, chip, actions or Ask field, and Home has no For You ideas
 * or Assistant button. Employees never have the Assistant either way. Not saved.
 */
export const useAssistantStore = create<{ on: boolean; toggle: () => void }>()((set) => ({
  on: true,
  toggle: () => set((s) => ({ on: !s.on })),
}))
