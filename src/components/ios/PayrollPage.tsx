import { Card, GroupLabel } from "@/components/ios/list"
import { PayrollCard } from "@/components/ios/PayrollCard"
import { laborWeeks, weekRange } from "@/data/labor"
import type { Location } from "@/data/locations"
import { dollars } from "@/data/sales"
import { cn } from "@/lib/utils"

/**
 * Payroll, full page: what it's costing this week and where the schedule has it landing (the card Home used to show),
 * then each finished week's cost, newest first. Cost needs no sales, so it's here for a location without a POS too.
 */
export function PayrollPage({ loc }: { loc: Location }) {
  const weeks = [...laborWeeks(loc)].reverse()
  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      <PayrollCard loc={loc} />
      <section>
        <GroupLabel>Past weeks</GroupLabel>
        <Card className="overflow-hidden">
          {weeks.map((w, i) => (
            <div key={w.start.toISOString()} className={cn("flex min-h-11 items-center justify-between gap-3 px-4 py-3", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
              <span className="type-body-large text-(--db-label-vibrant-primary)">{weekRange(w)}</span>
              <span className="type-body-large tabular-nums text-(--db-label-secondary)">{dollars(w.cost)}</span>
            </div>
          ))}
        </Card>
      </section>
    </div>
  )
}
