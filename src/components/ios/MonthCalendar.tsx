import { DEMO_TODAY } from "@/lib/dates"
import { cn } from "@/lib/utils"

const WEEK_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]

/**
 * This month as a grid of day circles, shift days in peach: the Shifts card's calendar and, grown up, the top of the My
 * Shifts page. One component at any width, so the match cut between them is the same drawing resized, never a swap.
 *
 * Everything scales with its own width (column gaps in `cqw`, square cells), except the weekday letters, which stay
 * legible. Each cell is the day's tap target (about 40pt square on the page); the circle inside stops growing at 32pt,
 * and rows stop spreading past the card's 4pt gap, so the full calendar stays compact.
 * Past about 220pt wide it becomes a real calendar: day numbers fade in, shifts already worked show pale peach, and
 * today gets a ring. Below that it's the card's dots. Because the switch keys off width, it plays mid-flight on its own.
 */
export function MonthCalendar({
  shiftDays,
  match,
  wire,
  className,
}: {
  /** Days of the month with a shift (any location). */
  shiftDays: Set<number>
  /** "from" on the card, "to" on the page: the two ends of the match cut. */
  match?: "from" | "to"
  /** The structure cut: no peach. */
  wire?: boolean
  className?: string
}) {
  const year = DEMO_TODAY.getFullYear()
  const month = DEMO_TODAY.getMonth()
  const today = DEMO_TODAY.getDate()
  const daysIn = new Date(year, month + 1, 0).getDate()
  const lead = (new Date(year, month, 1).getDay() + 6) % 7 // Monday = 0
  const cells = Array.from({ length: Math.ceil((lead + daysIn) / 7) * 7 }, (_, i) => i - lead + 1)
  return (
    <div
      aria-hidden
      data-match={match === "from" ? "calendar" : undefined}
      data-match-to={match === "to" ? "calendar" : undefined}
      className={cn("@container", className)}
    >
      {/* 2.94cqw is the card's 4pt gap at its 136pt width; vertically it stops there. */}
      <div className="flex flex-col gap-[min(2.94cqw,4px)]">
        <div className="flex gap-[2.94cqw] pb-[2px]">
          {WEEK_LETTERS.map((l, i) => (
            <span key={i} className="flex-1 text-center type-label-medium-emphasized text-(--db-label-secondary)">{l}</span>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-x-[2.94cqw] gap-y-[min(2.94cqw,4px)]">
          {cells.map((d, i) => {
            const shift = !wire && shiftDays.has(d)
            const past = d < today
            return (
              // The cell: the tap target. The circle inside fills it on the card and tops out at 32pt on the page.
              <span key={i} className="flex aspect-square items-center justify-center">
              <span
                className={cn(
                  "relative aspect-square w-[min(100%,32px)] rounded-full transition-[background-color,box-shadow] duration-200",
                  d < 1 || d > daysIn
                    ? "invisible"
                    : shift && !past
                      // White on peach-500, as iOS does on its 500s; Increase Contrast darkens it to 700 (5.6:1).
                      ? "bg-(--db-peach-500) contrast-more:bg-(--db-peach-700)"
                      : shift
                        ? "bg-(--db-fill-tertiary) @min-[220px]:bg-(--ios-peach-soft)"
                        : "bg-(--db-fill-tertiary)",
                  d === today && "@min-[220px]:inset-ring-2 @min-[220px]:inset-ring-(--db-action-primary)",
                )}
              >
                <span
                  className={cn(
                    // Out of the flow: a hidden number must not stretch the card's 16pt dots into ovals.
                    "absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 @min-[220px]:opacity-100",
                    shift || d === today ? "type-body-medium-emphasized" : "type-body-medium",
                    // White on the solid peach of a coming shift; worked shifts (pale peach) and today keep the dark label.
                    shift && !past ? "text-white" : (shift || d === today) && "text-(--db-label-vibrant-primary)",
                    !shift && (past ? "text-(--db-label-tertiary)" : "text-(--db-label-secondary)"),
                  )}
                >
                  {d}
                </span>
              </span>
              </span>
            )
          })}
        </div>
      </div>
    </div>
  )
}
