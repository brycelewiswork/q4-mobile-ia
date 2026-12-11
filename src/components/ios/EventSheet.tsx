import { useMotionValue } from "motion/react"
import { clock, hm } from "@/components/ios/formKit"
import { HalfSheet } from "@/components/ios/HalfSheet"
import type { OpenEvent } from "@/store/useEventSheetStore"

/** The name sits level with the close button (16 down, 44 tall, so centered 38 down): 25pt lines start at 26. */
const TOP = 26
/** Room above the sheet's 58pt bottom corners when a long note scrolls to its end. */
const BOTTOM = 44
/** Keeps the name clear of the close button: 16 inset + 44 button + 12 gap. */
const CLEAR_CLOSE = 72

/** A tapped event: when, where, and a line or two about it. A glass half sheet at the default half height, the same for every event, with the close button top right. */
export function EventSheet({ event, onClosed }: { event: OpenEvent; onClosed: () => void }) {
  const p = useMotionValue(0)
  const length = hm(event.end - event.start).replace(" 0 min", "")
  return (
    <HalfSheet progress={p} variant="slide" glass title={event.title} hideTitle collapsed={null} onClosed={onClosed}>
      <div className="absolute inset-0 overflow-y-auto px-5" style={{ paddingTop: TOP, paddingBottom: BOTTOM, touchAction: "pan-y" }}>
        <div className="flex flex-col items-start">
        <h2 className="type-title-large text-(--db-label-vibrant-primary)" style={{ paddingRight: CLEAR_CLOSE - 20 }}>
          {event.title}
        </h2>
        <p className="mt-3 type-body-large text-(--db-label-vibrant-primary)">
          {event.dayLabel}, {clock(event.start)} – {clock(event.end)} · {length}
        </p>
        <p className="type-body-medium text-(--db-label-secondary)">{event.loc.name}</p>
        {event.note && <p className="mt-4 type-body-large text-(--db-label-vibrant-primary)">{event.note}</p>}
        </div>
      </div>
    </HalfSheet>
  )
}
