import { useEffect, useRef, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconAlertCircle, IconMapPin, IconMapPinOff } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { LocationAccess, TimeClockViewState } from "../types"
import { FG, MaterialCard, SMOOTH, StaggeredAppear, TYPE, useMyShiftHandler } from "../ui"
import { ShiftTimelineView } from "./ShiftTimelineView"
import { ShiftmatesSummaryView } from "./ShiftmatesSummaryView"
import { TimeClockActionsView } from "./TimeClockActionsView"
import { TimeClockHeader } from "./TimeClockHeader"

/** `.animation(.smooth, value: state)`. */
const CHANGE = { duration: 0.5, ease: SMOOTH }

/**
 * Swift `TimeClockView`: the top of My Shift. The sentence about the shift, who is on it, its timeline,
 * anything in the way of clocking in, and the actions.
 *
 * `onHeadingScrolledAway` is told when the heading and who is on the shift have scrolled up under the toolbar
 * (their bottom edge above 24pt from the top of the nearest scroll container), and when they come back, so the
 * page can title the toolbar with the shift.
 */
export function TimeClockView({ state, onHeadingScrolledAway }: { state: TimeClockViewState; onHeadingScrolledAway?: (away: boolean) => void }) {
  const isLoading = state.phase === "loading"
  const heading = useRef<HTMLDivElement>(null)
  const report = useRef(onHeadingScrolledAway)
  report.current = onHeadingScrolledAway

  useEffect(() => {
    const el = heading.current
    if (!el) return
    const scroller = scrollParent(el)
    let last: boolean | undefined
    const check = () => {
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const away = el.getBoundingClientRect().bottom - top < 24
      if (away === last) return
      last = away
      report.current?.(away)
    }
    check()
    const target: HTMLElement | Window = scroller ?? window
    target.addEventListener("scroll", check, { passive: true })
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => {
      target.removeEventListener("scroll", check)
      ro.disconnect()
    }
  }, [isLoading])

  if (isLoading) {
    return (
      <div className="flex min-h-60 w-full items-center justify-center" role="status" aria-label="Loading">
        <Spinner />
      </div>
    )
  }

  // A new heading blurs in as the old one blurs out. Keyed on the headline's first words, so a minute ticking
  // by doesn't blur it.
  const headingKey = (state.completion?.headline ?? state.headline)?.[0]?.text ?? "sentence"
  const blocked = state.locationAccess.kind !== "available"

  return (
    <div className="flex w-full flex-col">
      <StaggeredAppear index={0}>
        <div ref={heading} className="flex flex-col gap-3">
          <div className="grid">
            <AnimatePresence initial={false}>
              <motion.div
                key={headingKey}
                className="col-start-1 row-start-1"
                initial={{ opacity: 0, filter: "blur(10px)" }}
                animate={{ opacity: 1, filter: "blur(0px)" }}
                exit={{ opacity: 0, filter: "blur(10px)" }}
                transition={CHANGE}
              >
                <TimeClockHeader state={state} />
              </motion.div>
            </AnimatePresence>
          </div>
          <ShiftmatesSummaryView coworkers={state.coworkers} />
        </div>
      </StaggeredAppear>

      <Collapse show={!!state.timeline} gap={24}>
        {state.timeline && (
          <StaggeredAppear index={0}>
            <ShiftTimelineView timeline={state.timeline} />
          </StaggeredAppear>
        )}
      </Collapse>

      {/* What is in the way of the actions goes right under them, in small type. */}
      <StaggeredAppear index={0} className="pt-6">
        <TimeClockActionsView actions={state.actions} confirmation={state.confirmation} completion={state.completion} />
        <Collapse show={blocked} gap={8}>
          <TimeClockLocationNoticeView access={state.locationAccess} />
        </Collapse>
        <Collapse show={!!state.notice} gap={8}>
          {state.notice && (
            <Label icon={<IconAlertCircle size={14} stroke={2.25} />} className={cn(TYPE.caption, FG.secondary)}>
              {state.notice}
            </Label>
          )}
        </Collapse>
      </StaggeredAppear>
    </div>
  )
}

/** What to do about the phone's location, when it can't be sent with an action. */
function TimeClockLocationNoticeView({ access }: { access: LocationAccess }) {
  const handler = useMyShiftHandler()
  if (access.kind === "available") return null
  if (access.kind === "unavailable") {
    return (
      <Label icon={<IconMapPinOff size={14} stroke={2.25} />} className={cn(TYPE.caption, FG.secondary)}>
        {access.message}
      </Label>
    )
  }
  return (
    <MaterialCard className="flex w-full items-start gap-3 p-4">
      {/* Designbase `dbLocationDuotone`, `.large` (24pt). */}
      <IconMapPin aria-hidden size={24} stroke={2} className={cn("shrink-0", FG.primary)} />
      <div className="flex min-w-0 flex-col gap-1">
        <span className={cn(TYPE.body1BoldTight, FG.primary)}>Enable location access</span>
        <span className={cn(TYPE.body2Tight, FG.secondary)}>Confirm you are at the right location by enabling location access in settings.</span>
        <button
          type="button"
          onClick={() => handler.enableLocation()}
          // 44pt to tap on a 24pt line.
          className={cn(
            "-mt-1.5 -mb-2.5 -ml-2 min-h-11 self-start rounded-md px-2 text-left transition-opacity active:opacity-70",
            "focus-visible:outline-2 focus-visible:outline-white",
            TYPE.body2Bold,
            FG.primary,
          )}
        >
          Enable location
        </button>
      </div>
    </MaterialCard>
  )
}

/** SwiftUI `Label(text, systemImage:)` in small type: the icon beside the first line. */
function Label({ icon, className, children }: { icon: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex items-start gap-1.5", className)}>
      <span aria-hidden className="flex h-[18px] shrink-0 items-center">
        {icon}
      </span>
      <span className="min-w-0">{children}</span>
    </div>
  )
}

/** A row that opens and closes its height (with the gap above it), so the page never jumps. */
function Collapse({ show, gap, children }: { show: boolean; gap: number; children: ReactNode }) {
  // Keep drawing what was there while it closes, after the state has dropped it.
  const last = useRef(children)
  if (show) last.current = children
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div
          className="overflow-clip"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={CHANGE}
        >
          <div style={{ paddingTop: gap }}>{show ? children : last.current}</div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Designbase `.largeLoader(style: .light)`: light, since the page is always dark. */
function Spinner() {
  return <span aria-hidden className="block size-10 animate-spin rounded-full border-[3px] border-white/25 border-t-white" />
}

function scrollParent(el: HTMLElement): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node)
    if (overflowY === "auto" || overflowY === "scroll") return node
  }
  return null
}
