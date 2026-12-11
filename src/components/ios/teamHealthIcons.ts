import type { ComponentType } from "react"
import {
  IconAlarmPlusFilled,
  IconAlarmSnoozeFilled,
  IconArrowsExchange,
  IconClockExclamation,
  IconClockPlus,
  IconExchangeFilled,
  IconMoodSmile,
  IconMoodSmileFilled,
  IconPhoneOff,
  IconPhoneXFilled,
} from "@tabler/icons-react"
import type { TeamSignalId } from "@/data/teamHealth"

/** Each Team Health signal's icon, used under the chart's columns and beside the page's rows. */
type SignalIcon = ComponentType<{ size?: number; stroke?: number; className?: string; "aria-hidden"?: boolean }>

export const SIGNAL_ICON: Record<TeamSignalId, SignalIcon> = {
  callouts: IconPhoneOff,
  late: IconClockExclamation,
  swaps: IconArrowsExchange,
  overtime: IconClockPlus,
  tone: IconMoodSmile,
}

/** Filled versions for small sizes (the home card's chart), where an outline's strokes are too thin to read. */
export const SIGNAL_ICON_FILLED: Record<TeamSignalId, SignalIcon> = {
  callouts: IconPhoneXFilled,
  late: IconAlarmSnoozeFilled,
  swaps: IconExchangeFilled,
  overtime: IconAlarmPlusFilled,
  tone: IconMoodSmileFilled,
}
