import { Card, GroupLabel } from "@/components/ios/list"
import { SalesLaborBars } from "@/components/ios/SalesLaborChart"
import { LABOR_TARGET, laborDays, laborProjection } from "@/data/labor"
import type { Location } from "@/data/locations"
import { WEEKDAYS, dollars, salesWeek } from "@/data/sales"
import { cn } from "@/lib/utils"

/**
 * Sales against labor, full page: the hero's bars, then each day of this week with what it sold, what labor cost and the
 * share between them. Days still to come are the schedule's cost against a usual day's sales, in secondary text.
 */
export function SalesLaborPage({ loc }: { loc: Location }) {
  const sales = salesWeek(loc)
  const days = laborDays(loc)
  const proj = laborProjection(loc)
  const rows = Array.from({ length: 7 }, (_, i) => {
    const past = i < days.length
    const d = past ? days[i] : proj[i - days.length]
    return { name: WEEKDAYS[i], past, sales: d.sales, cost: d.cost, pct: d.pct }
  })
  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      <Card className="py-4">
        <SalesLaborBars loc={loc} />
      </Card>
      <section>
        <GroupLabel>This week</GroupLabel>
        <Card className="overflow-hidden">
          <div className={cn("grid items-center gap-x-3 px-4 py-2 type-label-medium text-(--db-label-secondary)", sales ? "grid-cols-[1fr_auto_auto_auto]" : "grid-cols-[1fr_auto]")}>
            <span>Day</span>
            {sales && <span className="text-right">Sales</span>}
            <span className="text-right">Labor</span>
            {sales && <span className="w-12 text-right">%</span>}
          </div>
          {rows.map((r) => (
            <div
              key={r.name}
              className={cn(
                "grid min-h-11 items-center gap-x-3 border-t border-(--db-divider-non-opaque) px-4 py-3 tabular-nums",
                sales ? "grid-cols-[1fr_auto_auto_auto]" : "grid-cols-[1fr_auto]",
                r.past ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)",
              )}
            >
              <span className="type-body-large">{r.name}</span>
              {sales && <span className="type-body-large text-right">{dollars(r.sales)}</span>}
              <span className="type-body-large text-right">{dollars(r.cost)}</span>
              {sales && <span className={cn("type-body-large w-12 text-right", r.past && r.pct > LABOR_TARGET && "text-(--db-destructive)")}>{r.pct ? `${r.pct}%` : ""}</span>}
            </div>
          ))}
        </Card>
      </section>
    </div>
  )
}
