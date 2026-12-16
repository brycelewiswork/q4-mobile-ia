import { Card, GroupLabel } from "@/components/ios/list"
import { TipsCard } from "@/components/ios/TipsCard"
import { laborWeeks, weekRange } from "@/data/labor"
import type { Location } from "@/data/locations"
import { dollars } from "@/data/sales"
import { tipsWeek } from "@/data/tips"
import { cn } from "@/lib/utils"

/**
 * Tips, full page: what the team has earned this week so far and where a usual week has it landing (the card Home used to
 * show), then each finished week's tips, newest first. Tips follow card sales, so a location without a POS has none.
 */
export function TipsPage({ loc }: { loc: Location }) {
  const t = tipsWeek(loc)
  const weeks = laborWeeks(loc)
  const past = t ? [...t.history].reverse().flatMap((h) => { const w = weeks.find((x) => x.start.getTime() === h.start.getTime()); return w ? [{ w, tips: h.tips }] : [] }) : []
  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      <TipsCard loc={loc} />
      {past.length > 0 && (
        <section>
          <GroupLabel>Past weeks</GroupLabel>
          <Card className="overflow-hidden">
            {past.map(({ w, tips }, i) => (
              <div key={w.start.toISOString()} className={cn("flex min-h-11 items-center justify-between gap-3 px-4 py-3", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
                <span className="type-body-large text-(--db-label-vibrant-primary)">{weekRange(w)}</span>
                <span className="type-body-large tabular-nums text-(--db-label-secondary)">{dollars(tips)}</span>
              </div>
            ))}
          </Card>
        </section>
      )}
    </div>
  )
}
