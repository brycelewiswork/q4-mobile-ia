import { useEffect, useRef } from "react"
import { motion } from "motion/react"
import { IconClockCheck } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { EndOfDayStop, EndOfDayStopKind, MyShiftEndOfDayViewState } from "../types"
import { morphLayoutId, scrollParent } from "./helpers"
import { ActionIconView, FG, SMOOTH, TimeClockGlyph, TYPE, useMyShiftHandler } from "../ui"
import { MyShiftRatingCard } from "./MyShiftRatingCard"
import { MyShiftShoutOutCard } from "./MyShiftShoutOutCard"
import { NextShiftCard } from "./NextShiftCard"

/**
 * Swift `MyShiftEndOfDayView`: the page after clocking out. The shift as it happened, from clocking in to
 * clocking out, the time worked and pay, the cash tips and rating to close it out, and the next shift.
 *
 * Content only: the host puts it in the page's scroller with 16pt padding all round, inside the
 * `<LayoutGroup id="timeline-morph">` so the timeline's nodes move into the rows here.
 * `onHeadingScrolledAway` is told when the heading's bottom edge passes 24pt from the top of that scroller,
 * and when it comes back.
 */
export function MyShiftEndOfDayView({
  state,
  onHeadingScrolledAway,
}: {
  state: MyShiftEndOfDayViewState
  onHeadingScrolledAway?: (isAway: boolean) => void
}) {
  const handler = useMyShiftHandler()
  const headingRef = useHeadingScrolledAway(onHeadingScrolledAway)

  return (
    <div className="flex flex-col items-stretch gap-8">
      <header ref={headingRef} className="flex w-full flex-col items-center gap-1">
        <span className={cn(TYPE.body2, FG.secondary, "flex items-center gap-1.5")}>
          <IconClockCheck size={16} stroke={2} aria-hidden />
          Clocked out
        </span>
        <h1 className={cn(TYPE.display2, FG.primary, "text-center")}>{state.title}</h1>
      </header>

      <EndOfDayTimeline stops={state.stops} />

      <div className="flex flex-col gap-3">
        {state.timeWorked && <SummaryRow title="Time worked" value={state.timeWorked} />}
        {state.expectedPay && <SummaryRow title="Expected pay" value={state.expectedPay} />}
        {state.asksForCashTips && (
          // The whole row focuses the field; its hit area reaches 44pt.
          <label className={cn(TYPE.body1, "relative flex h-10 items-center before:absolute before:-inset-y-0.5 before:inset-x-0")}>
            <span className={cn(FG.secondary, "flex-1")}>Cash tips</span>
            <span className={cn(FG.primary, "relative flex h-full items-center gap-1 rounded-[4px] bg-(--db-fill-tertiary) px-3 py-1 font-bold")}>
              <span aria-hidden>$</span>
              <input
                type="text"
                inputMode="decimal"
                aria-label="Cash tips"
                placeholder="0.00"
                value={state.cashTips}
                onChange={(e) => handler.updateCashTips(e.target.value.replace(/[^\d.,]/g, ""))}
                className="w-[60px] bg-transparent text-right font-bold outline-none placeholder:text-(--db-label-tertiary)"
              />
            </span>
          </label>
        )}
      </div>

      {(state.canGiveCheer || state.asksForRating) && (
        <section className="flex flex-col gap-3">
          <h2 className={cn(TYPE.heading2, FG.primary, "px-4")}>Closing out</h2>
          {state.canGiveCheer && <MyShiftShoutOutCard />}
          {state.asksForRating && <MyShiftRatingCard rating={state.rating} comment={state.ratingComment} />}
        </section>
      )}

      {state.nextShift && <NextShiftCard nextShift={state.nextShift} />}
    </div>
  )
}

function SummaryRow({ title, value }: { title: string; value: string }) {
  return (
    <div className={cn(TYPE.body1, "flex items-center")}>
      <span className={cn(FG.secondary, "flex-1")}>{title}</span>
      <span className={cn(FG.primary, "font-bold")}>{value}</span>
    </div>
  )
}

// MARK: - Timeline

const NODE_SIZE = 28
const ROW_HEIGHT = 48
const LINE_WIDTH = 10

/**
 * Swift `MyShiftEndOfDayTimeline`: the shift top to bottom, with a node for each step on a solid line down
 * the right. Each node carries its `TimelineMorph` id as a `layoutId`, so it arrives from the time clock's
 * timeline.
 */
function EndOfDayTimeline({ stops }: { stops: EndOfDayStop[] }) {
  return (
    <div className="relative">
      {/* The line runs from the first node's middle to the last's, behind the nodes. */}
      {stops.length > 1 && (
        <div
          aria-hidden
          className="absolute rounded-full bg-(--db-label-vibrant-primary)"
          style={{ top: ROW_HEIGHT / 2, right: (NODE_SIZE - LINE_WIDTH) / 2, width: LINE_WIDTH, height: (stops.length - 1) * ROW_HEIGHT }}
        />
      )}
      <ol className="relative">
        {stops.map((stop) => (
          <li key={stop.id} className="flex items-center gap-3" style={{ height: ROW_HEIGHT }}>
            <span className={cn(TYPE.body1Bold, FG.primary, "min-w-0 flex-1 truncate")}>{stop.title}</span>
            <span className={cn(TYPE.body2, FG.secondary, "shrink-0 tabular-nums")}>{stop.time}</span>
            <motion.span
              layoutId={morphLayoutId(stop)}
              transition={{ layout: { duration: 0.7, ease: SMOOTH } }}
              aria-hidden
              className="flex shrink-0 items-center justify-center rounded-full bg-(--db-label-vibrant-primary) text-black/85"
              style={{ width: NODE_SIZE, height: NODE_SIZE }}
            >
              <NodeIcon kind={stop.kind} />
            </motion.span>
          </li>
        ))}
      </ol>
    </div>
  )
}

/** The Designbase time clock at `.small` (16pt), or the break's symbol at 12pt semibold. */
function NodeIcon({ kind }: { kind: EndOfDayStopKind }) {
  if (kind === "clock") return <TimeClockGlyph size={16} />
  return <ActionIconView icon={{ symbol: kind === "meal" ? "fork.knife" : "cup.and.saucer.fill" }} size={13} stroke={2.5} />
}

// MARK: - Heading scrolled away

/**
 * Swift `.onGeometryChange { $0.frame(in: .scrollView).maxY < 24 }`: watches the nearest scroller and reports
 * when the heading's bottom edge passes 24pt from its top, only when that changes.
 */
function useHeadingScrolledAway(onChange?: (isAway: boolean) => void) {
  const ref = useRef<HTMLElement>(null)
  const callback = useRef(onChange)
  useEffect(() => {
    callback.current = onChange
  })
  useEffect(() => {
    const heading = ref.current
    const scroller = heading && scrollParent(heading)
    if (!heading || !scroller) return
    let last: boolean | undefined
    let frame = 0
    const measure = () => {
      frame = 0
      const away = heading.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top < 24
      if (away !== last) {
        last = away
        callback.current?.(away)
      }
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    measure()
    scroller.addEventListener("scroll", schedule, { passive: true })
    const resize = new ResizeObserver(schedule)
    resize.observe(scroller)
    return () => {
      scroller.removeEventListener("scroll", schedule)
      resize.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  return ref
}
