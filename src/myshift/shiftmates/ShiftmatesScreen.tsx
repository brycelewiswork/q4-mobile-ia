import { useMemo } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconLoader2 } from "@tabler/icons-react"
import type { ShiftmatesPerson, ShiftmatesViewState } from "../types"
import { PushPage } from "../nav"
import { FG, SMOOTH } from "../ui"
import { ShiftmatesHandlerProvider, type ShiftmatesEventHandler } from "./events"
import { ShiftmatesView } from "./ShiftmatesView"

/**
 * "Shiftmates": who the employee works with at a location during their hours, pushed from My Shift. It shows the same
 * sky as the page it opens from. Port of `ShiftmatesScreen.swift`.
 *
 * - `state`: `undefined` while loading, which shows the spinner (the Swift's view model starts at `nil`).
 * - `hours`: the employee's hours. The Swift's title is "Shiftmates" alone (inline, no subtitle), so it isn't shown;
 *   kept so the integrator can pass it without a contract change.
 * - `onMessage`: the menu's Message item (only offered when `state.canMessage`, and never on "You").
 * - `onProfile`: the menu's Profile item. Optional: the sketch has no profile page to push, so it does nothing.
 */
export function ShiftmatesScreen({
  state,
  onBack,
  onMessage,
  onProfile,
}: {
  state?: ShiftmatesViewState
  hours?: string
  onBack: () => void
  onMessage: (person: ShiftmatesPerson) => void
  onProfile?: (person: ShiftmatesPerson) => void
}) {
  const handler = useMemo<ShiftmatesEventHandler>(
    () => ({
      showProfile: (person) => onProfile?.(person),
      message: (person) => {
        if (state?.canMessage) onMessage(person)
      },
    }),
    [onMessage, onProfile, state?.canMessage],
  )

  return (
    <PushPage title="Shiftmates" onClose={onBack}>
      <ShiftmatesHandlerProvider value={handler}>
        {/* A cross-fade, so the spinner gives way to the list (`.transition(.opacity)` under `.animation(.smooth)`). */}
        <AnimatePresence mode="popLayout" initial={false}>
          {state ? (
            <motion.div key="list" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.5, ease: SMOOTH }}>
              <ShiftmatesView state={state} />
            </motion.div>
          ) : (
            <motion.div
              key="loading"
              role="status"
              aria-label="Loading"
              className="flex min-h-[60vh] items-center justify-center"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: SMOOTH }}
            >
              <IconLoader2 size={36} stroke={2} className={`${FG.primary} animate-spin`} />
            </motion.div>
          )}
        </AnimatePresence>
      </ShiftmatesHandlerProvider>
    </PushPage>
  )
}
