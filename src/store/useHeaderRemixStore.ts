import { create } from "zustand"
import type { HeaderPersona } from "@/data/headerRemix"

/**
 * Which remix of Home's heading each persona is on, so switching users keeps each one's place. `active` is the persona
 * whose heading is on screen, set by Home's heading, so the Remix control beside the phone knows which one to step.
 * Not saved: a hard refresh starts every persona on its own heading.
 */
type State = {
  index: Record<HeaderPersona, number>
  active: HeaderPersona | null
  setActive: (p: HeaderPersona | null) => void
  remix: () => void
}

export const useHeaderRemixStore = create<State>()((set) => ({
  index: { employee: 0, manager: 0, multi: 0 },
  active: null,
  setActive: (active) => set({ active }),
  remix: () => set((s) => (s.active ? { index: { ...s.index, [s.active]: s.index[s.active] + 1 } } : s)),
}))
