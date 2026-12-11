import { cn } from "@/lib/utils"
import { FG, MaterialCard, TYPE, useMyShiftHandler, vibrantFill } from "../ui"

/**
 * Swift `MyShiftShoutOutCard`: "Give a shout out" on the end of day, a nudge to recognize a coworker, with a
 * button that starts the same flow as the plus on the cheers section (`handler.giveCheer`).
 */
export function MyShiftShoutOutCard() {
  const handler = useMyShiftHandler()
  return (
    <MaterialCard className="flex w-full flex-col items-start gap-3 p-4">
      <h3 className={cn(TYPE.body1Bold, FG.primary)}>Give a shout out</h3>
      <p className={cn(TYPE.body1, FG.secondary)}>Recognize a coworker for great work today.</p>
      {/* The vibrant fill, as the next shift card's actions have. 34 + 2×7 = 48pt tall. */}
      <button type="button" onClick={handler.giveCheer} className={cn(vibrantFill, TYPE.body1Bold, "flex min-h-[48px] w-full items-center justify-center")}>
        Give a shout out
      </button>
    </MaterialCard>
  )
}
