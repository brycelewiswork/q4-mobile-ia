import { useMotionValue } from "motion/react"
import { clock, hm } from "@/components/ios/formKit"
import { HalfSheet } from "@/components/ios/HalfSheet"
import { Card, Initials, ListRow } from "@/components/ios/list"
import type { Location, ScheduledShift } from "@/data/locations"

/** Clears the sheet's grabber and toolbar (close button 16 down, 44 tall), plus a 16 gap. */
const TOP = 76

/**
 * Every Next Shift card opens this (the employee home's, and a manager's own under Your Work): just that shift, when and where, then everyone else on during it, each
 * with their role and hours. A sheet that slides up from the bottom to full height; a long crew list scrolls, with no scroll bar.
 */
export function NextShiftSheet({
  shift,
  onClosed,
}: {
  shift: { day: string; next: { start: number; end: number; loc: Location }; with: ScheduledShift[] }
  onClosed: () => void
}) {
  const p = useMotionValue(0)
  const { start, end, loc } = shift.next
  const crew = shift.with
  return (
    <HalfSheet progress={p} variant="slide" title="Next Shift" collapsed={null} onClosed={onClosed} full>
      <div className="absolute inset-0 overflow-y-auto px-4 pb-6 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingTop: TOP, touchAction: "pan-y" }}>
        <div className="flex flex-col gap-1 px-1">
          <p className="type-headline-medium text-(--db-label-vibrant-primary)">{shift.day}</p>
          <p className="type-body-large text-(--db-label-vibrant-primary)">
            {clock(start)} – {clock(end)} · {hm(end - start).replace(" 0 min", "")}
          </p>
          <p className="type-body-medium text-(--db-label-secondary)">{loc.name}</p>
        </div>
        {crew.length > 0 && (
          <>
            <h3 className="flex h-11 items-end px-1 pb-2 pt-4 type-title-large text-(--ios-label)">Working with you</h3>
            <Card className="overflow-hidden">
              {crew.map((r, i) => (
                <ListRow
                  key={r.who}
                  first={i === 0}
                  leading={<Initials name={r.who} size={32} />}
                  title={r.who}
                  subtitle={r.role}
                  trailing={<span className="type-body-medium text-(--db-label-secondary)">{clock(r.start)} – {clock(r.end)}</span>}
                />
              ))}
            </Card>
          </>
        )}
      </div>
    </HalfSheet>
  )
}
