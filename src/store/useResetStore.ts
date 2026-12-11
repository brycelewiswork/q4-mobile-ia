import { useState, type Dispatch, type SetStateAction } from "react"
import { create } from "zustand"
import { useDashboardStore } from "@/store/useDashboardStore"
import { useDateStore } from "@/store/useDateStore"
import { useHeaderRemixStore } from "@/store/useHeaderRemixStore"
import { clearInboxAgentTimers, useInboxAgentStore } from "@/store/useInboxAgentStore"
import { useInboxViewStore } from "@/store/useInboxViewStore"
import { useManagerLogStore } from "@/store/useManagerLogStore"
import { useMoreMenuStore } from "@/store/useMoreMenuStore"
import { usePersonStore } from "@/store/usePersonStore"
import { useRequestsStore } from "@/store/useRequestsStore"
import { useShiftsStore } from "@/store/useShiftsStore"
import { useTasksStore } from "@/store/useTasksStore"
import { useClockTargetStore, useTimeClockStore } from "@/store/useTimeClockStore"

/**
 * The prototype's state: everything a reviewer can dismiss, decide, finish, add or edit while using it. Reset puts each
 * back as it started. Left alone: who's looking (user type), the location, the view and detail settings, the
 * reviewer's switches beside the phone (cards, Get more), and review notes.
 */
const PROTOTYPE_STORES = [
  useRequestsStore,
  useTasksStore,
  useManagerLogStore,
  useInboxAgentStore,
  useInboxViewStore,
  useHeaderRemixStore,
  useShiftsStore,
  useTimeClockStore,
  useClockTargetStore,
  useDashboardStore,
  useMoreMenuStore,
  usePersonStore,
  useDateStore,
]

/**
 * Reset, in place: the stores go back as they started and `epoch` moves on, which `useResetState` watches so a
 * component's own dismissals (closed tips, dismissed cards) start fresh too. Nothing remounts, so the screen you're on
 * and the pages you have open stay put. Which persona's heading is on screen is kept: it's where you are, not state.
 */
export const useResetStore = create<{ epoch: number; reset: () => void }>()((set) => ({
  epoch: 0,
  reset: () => {
    clearInboxAgentTimers()
    const { active } = useHeaderRemixStore.getState()
    for (const store of PROTOTYPE_STORES) (store as { setState: (s: unknown, replace: true) => void; getInitialState: () => unknown }).setState(store.getInitialState(), true)
    useHeaderRemixStore.setState({ active })
    set((s) => ({ epoch: s.epoch + 1 }))
  },
}))

/**
 * `useState` that goes back to `init()` when the prototype's Reset fires. Use it for anything a reviewer can dismiss,
 * finish or toggle that lives in a component rather than a store.
 */
export function useResetState<T>(init: () => T): [T, Dispatch<SetStateAction<T>>] {
  const epoch = useResetStore((s) => s.epoch)
  const [state, setState] = useState(init)
  const [seen, setSeen] = useState(epoch)
  // Adjusting state during render (React's pattern for resetting on a prop change), so the fresh value paints at once.
  if (seen !== epoch) {
    setSeen(epoch)
    setState(init())
  }
  return [state, setState]
}
