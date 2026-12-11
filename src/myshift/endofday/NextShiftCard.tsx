import type { ReactNode } from "react"
import { IconArrowsLeftRight, IconCalendarPlus } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { NextShift } from "../types"
import { FG, MaterialCard, TYPE, useMyShiftHandler, vibrantFill } from "../ui"

/**
 * Swift `MyShiftNextShiftCard` (private in `MyShiftEndOfDayView.swift`): "Next Shift", its day and hours, the
 * role and the location, with trading it and adding it to a calendar underneath. Tapping the details opens
 * the shift (`handler.openNextShift`).
 */
export function NextShiftCard({ nextShift }: { nextShift: NextShift }) {
  const handler = useMyShiftHandler()
  const lines = [nextShift.role, nextShift.location].filter((l): l is string => !!l)
  return (
    <section className="flex flex-col gap-3">
      <h2 className={cn(TYPE.heading2, FG.primary, "px-4")}>Next Shift</h2>
      <MaterialCard className="flex w-full flex-col items-stretch gap-3 px-4 py-5">
        <button
          type="button"
          onClick={handler.openNextShift}
          className="flex w-full flex-col items-start rounded-lg text-left outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-white/50"
        >
          <span className={cn(TYPE.body1Bold, FG.primary)}>{nextShift.day}</span>
          <span className={cn(TYPE.body1, FG.secondary)}>{nextShift.hours}</span>
          {lines.map((line) => (
            <span key={line} className={cn(TYPE.body1, FG.secondary)}>
              {line}
            </span>
          ))}
        </button>
        <div className="flex gap-2">
          <Action icon={<IconArrowsLeftRight size={18} stroke={2.25} />} title="Trade shift" onClick={handler.tradeNextShift} />
          <Action icon={<IconCalendarPlus size={18} stroke={2.25} />} title="Calendar" onClick={handler.addNextShiftToCalendar} />
        </div>
      </MaterialCard>
    </section>
  )
}

/** A button with the vibrant fill, so it picks up the card's vibrancy instead of the brand color. 34 + 2×7 = 48pt. */
function Action({ icon, title, onClick }: { icon: ReactNode; title: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className={cn(vibrantFill, TYPE.body1Bold, "flex min-h-[48px] flex-1 items-center justify-center gap-1")}>
      <span aria-hidden className="flex">
        {icon}
      </span>
      {title}
    </button>
  )
}
