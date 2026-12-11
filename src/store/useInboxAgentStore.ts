import { create } from "zustand"

/** How long the assistant spends on each step, and how long the check stays before the row moves on. */
const STEP_MS = 1800
const HOLD_MS = 1800

/** Where the assistant is on an Inbox row it was handed: the step it's on, and whether it has finished. */
export type InboxAgent = { step: number; done: boolean }

const timers: Record<string, number[]> = {}
/** Calls off every run (the prototype's Reset). */
export const clearInboxAgentTimers = () => Object.keys(timers).forEach((id) => clear(id))

const clear = (id: string) => {
  timers[id]?.forEach((t) => window.clearTimeout(t))
  delete timers[id]
}

/**
 * Inbox rows whose one action hands the work to the assistant (Fix, Submit): it steps through the work on the row,
 * checks it off, then `onDone` moves the row on. Stop drops it back where it was. Not saved.
 */
type State = {
  working: Record<string, InboxAgent>
  run: (id: string, steps: number, onDone: () => void) => void
  stop: (id: string) => void
}

export const useInboxAgentStore = create<State>()((set) => {
  const put = (id: string, a: InboxAgent | null) =>
    set((s) => {
      const { [id]: _, ...rest } = s.working
      return { working: a ? { ...rest, [id]: a } : rest }
    })
  return {
    working: {},
    run: (id, steps, onDone) => {
      clear(id)
      const at = (ms: number, fn: () => void) => (timers[id] ??= []).push(window.setTimeout(fn, ms))
      put(id, { step: 0, done: false })
      for (let i = 1; i < steps; i++) at(i * STEP_MS, () => put(id, { step: i, done: false }))
      at(steps * STEP_MS, () => put(id, { step: steps - 1, done: true }))
      at(steps * STEP_MS + HOLD_MS, () => {
        clear(id)
        put(id, null)
        onDone()
      })
    },
    stop: (id) => {
      clear(id)
      put(id, null)
    },
  }
})
