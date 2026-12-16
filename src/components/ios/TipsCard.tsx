import { DataCard, Figure, TrendDelta } from "@/components/ios/DataCard"
import type { Location } from "@/data/locations"
import { compactDollars, dollars, WEEKDAYS } from "@/data/sales"
import { tipsWeek } from "@/data/tips"
import { useTrendStore } from "@/store/useTrendStore"

const MINI_H = 96

/** This week's tips a day at a time, Monday first: solid for the days so far, gray for the days the usual week has still to come. */
function TipsChart({ actual, ahead }: { actual: number[]; ahead: number[] }) {
  const top = Math.max(...actual, ...ahead) * 1.08
  return (
    <div aria-hidden className="flex w-full flex-col gap-1.5">
      <div className="flex w-full items-end gap-[5px]" style={{ height: MINI_H }}>
        {WEEKDAYS.map((d, i) => {
          const v = actual[i] ?? ahead[i - actual.length] ?? 0
          const done = i < actual.length
          return (
            <span key={d} className="relative h-full flex-1">
              <span
                className={`absolute inset-x-0 bottom-0 rounded-[3px] ${done ? "bg-(--viz-series-8)" : "bg-(--db-fill-secondary)"}`}
                style={{ height: `${(v / top) * 100}%` }}
              />
            </span>
          )
        })}
      </div>
      <div className="flex w-full gap-[5px]">
        {WEEKDAYS.map((d, i) => (
          <span key={d} className={`flex-1 text-center type-body-small ${i === actual.length - 1 ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)"}`}>{d[0]}</span>
        ))}
      </div>
    </div>
  )
}

/**
 * Home's Tips card, on the data card template: what the team has earned in tips this week so far, day by day, and where a
 * usual week has it landing. Tapping it opens the Tips page, which has the numbers behind it.
 */
export function TipsCard({ loc, onOpen }: { loc: Location; onOpen?: () => void }) {
  const trend = useTrendStore((s) => s.mode)
  const t = tipsWeek(loc)
  if (!t || !t.soFar) return null
  const f = t.projected / t.last - 1
  const pct = Math.abs(Math.round(f * 100))
  return (
    <DataCard
      anno="tips"
      title="Tips"
      onOpen={onOpen}
      chart={<TipsChart actual={t.actual} ahead={t.ahead} />}
      chartSize={{ w: 130, h: MINI_H }}
      wide
      headline={
        <span className="mt-0.5 flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">So far this week</span>
          <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{dollars(t.soFar)}</Figure></span>
          {(trend === "delta" || trend === "both") && <TrendDelta up={f > 0} good={f >= 0}>{`${pct}% vs last week at this pace`}</TrendDelta>}
        </span>
      }
      stats={[]}
      summary={`Tips are on pace for ${compactDollars(t.projected)} this week, ${pct}% ${f > 0 ? "above" : "below"} last week's ${compactDollars(t.last)}.`}
    />
  )
}
