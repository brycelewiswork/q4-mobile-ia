import { DataCard, Figure, TrendDelta } from "@/components/ios/DataCard"
import { payrollWeeks, weekLabel } from "@/data/labor"
import type { Location } from "@/data/locations"
import { compactDollars, dollars } from "@/data/sales"
import { useTrendStore } from "@/store/useTrendStore"

const MINI_H = 96

/**
 * The last five weeks of payroll cost and this one, oldest first. Finished weeks are pale; this week is solid for what's
 * been paid out so far and a solid gray bar stacked on it for what the schedule has still to come. Last week's total,
 * when the week-over-week option asks for it, is a reference line across.
 */
function PayrollChart({ weeks, soFar, projected, last, showLast }: { weeks: { label: string; cost: number }[]; soFar: number; projected: number; last: number; showLast: boolean }) {
  const top = Math.max(projected, ...weeks.map((w) => w.cost)) * 1.08
  const h = (n: number) => (n / top) * MINI_H
  return (
    <div aria-hidden className="flex w-full flex-col gap-1.5">
      <div className="relative flex w-full gap-1.5" style={{ height: MINI_H }}>
        {weeks.map((w) => (
          <span key={w.label} className="relative h-full flex-1">
            <span className="absolute inset-x-0 bottom-0 rounded-[3px] bg-(--viz-labor) opacity-40" style={{ height: h(w.cost) }} />
          </span>
        ))}
        <span className="relative h-full flex-1">
          <span className="absolute inset-x-0 bottom-0 rounded-[3px] bg-(--viz-labor)" style={{ height: h(soFar) }} />
          <span className="absolute inset-x-0 rounded-[3px] bg-(--db-fill-secondary)" style={{ bottom: h(soFar), height: h(projected - soFar) }} />
        </span>
        {showLast && (
          <span className="absolute inset-x-0 h-px bg-(--db-label-secondary)" style={{ bottom: h(last) }}>
            <span className="absolute -top-2 left-0 rounded-sm bg-(--db-bg-grouped-secondary) px-1 type-label-small text-(--db-label-secondary)">Last week</span>
          </span>
        )}
      </div>
      <div className="flex w-full gap-1.5">
        {[...weeks.map((w) => w.label), "This wk"].map((l, i, all) => (
          <span key={l} className={`flex-1 truncate text-center type-body-small ${i === all.length - 1 ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)"}`}>{l}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * Home's Payroll card, on the data card template: what payroll is costing this week so far, with the weeks before it and
 * where the schedule has this one landing. Cost needs no sales, so it's there for a location without a POS too.
 * Tapping it opens the Payroll page, which has the weekly detail.
 */
export function PayrollCard({ loc, onOpen }: { loc: Location; onOpen?: () => void }) {
  const trend = useTrendStore((s) => s.mode)
  const { soFar, projected, history, last } = payrollWeeks(loc)
  if (!soFar) return null
  const f = projected / last - 1
  const pct = Math.abs(Math.round(f * 100))
  return (
    <DataCard
      anno="payroll"
      title="Payroll"
      onOpen={onOpen}
      chart={<PayrollChart weeks={history.map((w) => ({ label: weekLabel(w).replace(/^(\w{3}) 0?/, "$1 "), cost: w.cost }))} soFar={soFar} projected={projected} last={last} showLast={trend === "ghost" || trend === "both"} />}
      chartSize={{ w: 130, h: MINI_H }}
      wide
      headline={
        <span className="mt-0.5 flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">So far this week</span>
          <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{dollars(soFar)}</Figure></span>
          {(trend === "delta" || trend === "both") && (
            <TrendDelta up={f > 0} good={f <= 0}>{`${pct}% vs last week at this pace`}</TrendDelta>
          )}
        </span>
      }
      stats={[]}
      summary={`Payroll is on pace for ${compactDollars(projected)} this week, ${pct}% ${f > 0 ? "above" : "below"} last week's ${compactDollars(last)}.`}
    />
  )
}
