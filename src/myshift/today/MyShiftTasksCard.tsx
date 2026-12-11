import { useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { IconAlertCircle, IconChevronDown, IconChevronRight } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { tasksDone, tasksNextTitle, tasksSaving, type MyShiftTasksViewState, type TaskRow } from "../types"
import { FG, MaterialCard, SMOOTH, TYPE, useMyShiftHandler } from "../ui"

/**
 * Swift `MyShiftTasksCard`: "Tasks", under the note in "Today". How many are done and the first one still to
 * do, opening into the whole list, where each can be checked off.
 */
export function MyShiftTasksCard({ state, isExpanded: startsExpanded = false }: { state: MyShiftTasksViewState; isExpanded?: boolean }) {
  const handler = useMyShiftHandler()
  const reduce = useReducedMotion()
  const [isExpanded, setExpanded] = useState(startsExpanded)
  const next = tasksNextTitle(state)
  // `.smooth(duration: 0.5)` on the toggle, `.smooth` on the state.
  const open = { duration: reduce ? 0 : 0.5, ease: SMOOTH }

  return (
    <MaterialCard
      // One at a time, so a tap can't race the answer to the last.
      className={cn("w-full overflow-hidden p-4", tasksSaving(state) && "pointer-events-none")}
    >
      {/* The header's hit area runs into the card's padding, to 44pt tall. */}
      <button
        type="button"
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={isExpanded}
        className="-mx-4 -mt-4 -mb-[7px] flex w-[calc(100%+32px)] items-start gap-3 px-4 pt-4 pb-[7px] text-left focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-white/60"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className={cn(TYPE.body1BoldTight, FG.primary)}>Tasks</span>
          <AnimatePresence initial={false}>
            {!isExpanded && (
              <motion.span
                key="subtitle"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={open}
                className={cn(TYPE.body2Tight, FG.secondary, "block truncate")}
              >
                {next ?? "Complete! Go team!"}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
        {/* As tall as the title's line, so the count, ring and chevron center on it. */}
        <div className="flex h-[21px] shrink-0 items-center gap-3">
          <Progress state={state} />
          <motion.span aria-hidden initial={false} animate={{ rotate: isExpanded ? 180 : 0 }} transition={open} className={cn("flex", FG.secondary)}>
            <IconChevronDown size={14} stroke={2.5} />
          </motion.span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="list"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={open}
            className="overflow-hidden"
          >
            <div className="flex flex-col items-start gap-1 pt-3">
              {state.rows.map((row) => (
                <Row key={row.id} row={row} onTap={() => handler.completeTask(row.id)} />
              ))}
              <button
                type="button"
                onClick={handler.openAllTasks}
                className={cn(
                  TYPE.body2Bold,
                  FG.primary,
                  // 24pt line plus the 4pt above; the hit area reaches 44.
                  "relative flex items-center gap-1 pt-1 after:absolute after:-inset-x-2 after:-top-1 after:-bottom-3 focus-visible:outline-none focus-visible:underline",
                )}
              >
                See full list
                <IconChevronRight size={14} stroke={2.5} aria-hidden />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </MaterialCard>
  )
}

/** How many are done out of all of them, with a ring that fills as the count climbs. */
function Progress({ state }: { state: MyShiftTasksViewState }) {
  const total = state.rows.length
  const done = tasksDone(state)
  const fraction = total === 0 ? 1 : done / total
  return (
    <div role="img" aria-label={`${done} of ${total} tasks done`} className="flex items-center gap-1.5">
      {total > 0 && (
        <span className={cn(TYPE.body2Tight, FG.secondary, "tabular-nums")}>
          {done}/{total}
        </span>
      )}
      <svg width={18} height={18} viewBox="0 0 18 18" aria-hidden className="-rotate-90">
        <circle cx={9} cy={9} r={7.5} fill="none" stroke="var(--db-label-tertiary)" strokeWidth={3} />
        <motion.circle
          cx={9}
          cy={9}
          r={7.5}
          fill="none"
          stroke="var(--db-label-vibrant-primary)"
          strokeWidth={3}
          strokeLinecap="round"
          initial={false}
          // A zero-length round-capped stroke still draws a dot; trim(0, 0) draws nothing.
          animate={{ pathLength: fraction, opacity: fraction > 0 ? 1 : 0 }}
          transition={{ duration: 0.5, ease: SMOOTH }}
        />
      </svg>
    </div>
  )
}

function Row({ row, onTap }: { row: TaskRow; onTap: () => void }) {
  return (
    <div className="flex w-full flex-col gap-1">
      <button
        type="button"
        onClick={onTap}
        aria-pressed={row.isCompleted}
        className="flex w-full items-start gap-3 py-2 text-left focus-visible:outline-none focus-visible:underline"
      >
        <Marker row={row} />
        <span
          className={cn(
            TYPE.body1Tight,
            "min-w-0 flex-1 transition-colors duration-500",
            row.isCompleted ? cn(FG.secondary, "line-through") : FG.primary,
          )}
        >
          {row.title}
        </span>
      </button>
      <AnimatePresence initial={false}>
        {row.isError && (
          <motion.div
            key="error"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.5, ease: SMOOTH }}
            className="overflow-hidden"
          >
            {/* Under the title, past the check. */}
            <div className={cn(TYPE.caption, FG.secondary, "flex items-center gap-1 pl-9")}>
              <IconAlertCircle size={13} stroke={2} aria-hidden />
              Failed to save. Try again.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** SF `circle` / `checkmark.circle.fill` at 22pt in a 24pt frame, or `ProgressView` while it saves. */
function Marker({ row }: { row: TaskRow }) {
  if (row.isLoading) return <Spinner />
  return (
    <svg width={24} height={24} viewBox="0 0 24 24" aria-hidden className={cn("shrink-0 transition-colors duration-500", row.isCompleted ? FG.primary : FG.secondary)}>
      {row.isCompleted ? (
        <>
          <mask id={`task-check-${row.id}`}>
            <circle cx={12} cy={12} r={10.25} fill="white" />
            <path d="M7.6 12.3l3 3 5.8-6.4" fill="none" stroke="black" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
          </mask>
          <circle cx={12} cy={12} r={10.25} fill="currentColor" mask={`url(#task-check-${row.id})`} />
        </>
      ) : (
        <circle cx={12} cy={12} r={9.6} fill="none" stroke="currentColor" strokeWidth={1.7} />
      )}
    </svg>
  )
}

/** iOS `ProgressView()`: eight spokes fading round, in a 24pt frame. The root stops it under reduced motion. */
function Spinner() {
  return (
    <span role="progressbar" aria-label="Saving" className={cn("flex size-6 shrink-0 items-center justify-center", FG.secondary)}>
      <svg width={20} height={20} viewBox="0 0 20 20" className="animate-[spin_0.8s_steps(8)_infinite]">
        {Array.from({ length: 8 }, (_, i) => (
          <line
            key={i}
            x1={10}
            y1={2.5}
            x2={10}
            y2={6.5}
            stroke="currentColor"
            strokeWidth={2.2}
            strokeLinecap="round"
            opacity={0.25 + (i / 7) * 0.75}
            transform={`rotate(${i * 45} 10 10)`}
          />
        ))}
      </svg>
    </span>
  )
}
