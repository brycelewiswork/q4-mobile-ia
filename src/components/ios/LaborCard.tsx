import { DataCard, Figure, TrendDelta } from "@/components/ios/DataCard"
import { LABOR_TARGET, TARGET_LINE, barFill, chartAt, laborDays, laborProjection, laborShare, laborWeeks, over, type LaborDay } from "@/data/labor"
import type { Location } from "@/data/locations"
import { WEEKDAYS } from "@/data/sales"
import { useTrendStore } from "@/store/useTrendStore"

const WEEK = 7
const MINI_BAR = 14
const MINI_GAP = 5
const MINI_W = WEEK * MINI_BAR + (WEEK - 1) * MINI_GAP
const MINI_H = 96

/**
 * This week in the card: a bar for each day so far, Monday first, and a solid gray bar for each day still to come, drawn
 * from what the schedule has those days costing against a usual day's sales. The target is a dashed line; last week's
 * rate, when the week-over-week option asks for it, a solid one. Today, still in progress, is the bar at full strength.
 */
function MiniLabor({ days, proj, last }: { days: LaborDay[]; proj: LaborDay[]; /** Last week's labor percent, to draw as a reference line. */ last?: number }) {
  const all = [...days, ...proj]
  const y = (pct: number) => MINI_H - chartAt(all, pct) * MINI_H
  return (
    <div aria-hidden className="flex w-full flex-col gap-1.5">
      <div className="relative flex w-full" style={{ height: MINI_H, gap: MINI_GAP }}>
        {Array.from({ length: WEEK }, (_, i) => {
          const d = days[i]
          const p = proj[i - days.length]
          return (
            <span key={i} className="relative h-full flex-1">
              {d ? (
                <span
                  className="absolute inset-x-0 bottom-0 rounded-[3px]"
                  style={{ top: y(d.pct), opacity: i === days.length - 1 ? 1 : 0.4, ...barFill(d) }}
                />
              ) : p?.pct ? (
                <span className="absolute inset-x-0 bottom-0 rounded-[3px] bg-(--db-fill-secondary)" style={{ top: y(p.pct) }} />
              ) : (
                <span className="absolute inset-x-0 bottom-0 h-1 rounded-[3px] bg-(--db-fill-tertiary)" />
              )}
            </span>
          )
        })}
        <span className="absolute inset-x-0 h-[1.5px]" style={{ top: y(LABOR_TARGET), ...TARGET_LINE }} />
        {last !== undefined && (
          <span className="absolute inset-x-0 h-px bg-(--db-label-secondary)" style={{ top: y(last) }}>
            <span className="absolute -top-2 left-0 rounded-sm bg-(--db-bg-grouped-secondary) px-1 type-label-small text-(--db-label-secondary)">Last week</span>
          </span>
        )}
      </div>
      {/* The x-axis: each weekday under its bar, today in the stronger color. */}
      <div className="flex w-full" style={{ gap: MINI_GAP }}>
        {WEEKDAYS.map((d, i) => (
          <span key={d} className={`flex-1 text-center type-body-small ${i === days.length - 1 ? "text-(--db-label-vibrant-primary)" : "text-(--db-label-secondary)"}`}>{d[0]}</span>
        ))}
      </div>
    </div>
  )
}

/** The card's one sentence: how the week is running against target so far, and where the schedule has it ending. */
function summary(days: LaborDay[], proj: LaborDay[]) {
  const week = laborShare(days)
  const gap = Math.abs(week - LABOR_TARGET).toFixed(1)
  const run = `This week is running ${gap} points ${week > LABOR_TARGET ? "over" : "under"} target`
  const withSales = proj.filter((d) => d.sales > 0)
  if (!withSales.length) return `${run}.`
  const end = laborShare([...days, ...withSales])
  return `${run}, and the schedule has it ending at ${end}%.`
}

const note = "type-body-small text-(--db-label-secondary)"

/**
 * Home's Labor Percentage card, built on the data card template: labor as a share of sales for this week so far, day by
 * day, against the target. It needs only today's numbers to show something. Tapping it opens the full page.
 */
export function LaborCard({ loc, onOpen, detail }: { loc: Location; onOpen?: () => void; /** On a full page: the figures row shows too. */ detail?: boolean }) {
  const trend = useTrendStore((s) => s.mode)
  const days = laborDays(loc)
  if (!days.length) return null
  const today = days[days.length - 1]
  const proj = laborProjection(loc)
  const weeks = laborWeeks(loc)
  const last = weeks[weeks.length - 1].pct
  const share = laborShare(days)
  const diff = Math.round((share - last) * 10) / 10
  return (
    <DataCard
      anno="labor"
      showStats={detail}
      title="Labor Percentage"
      onOpen={onOpen}
      chart={<MiniLabor days={days} proj={proj} last={trend === "ghost" || trend === "both" ? last : undefined} />}
      chartSize={{ w: MINI_W, h: MINI_H }}
      wide
      headline={
        <span className="mt-0.5 flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">This week</span>
          <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{`${share}%`}</Figure></span>
          {(trend === "delta" || trend === "both") && (
            <TrendDelta up={diff > 0} good={diff <= 0}>{`${Math.abs(diff).toFixed(1)} pts vs last week`}</TrendDelta>
          )}
        </span>
      }
      stats={[
        { label: "Today", value: `${today.pct}%`, sub: <span className={note}>{over(today) ? "Over target" : "Under target"}</span> },
        { label: "Target", value: `${LABOR_TARGET}%`, sub: <span className={note}>Of sales</span> },
      ]}
      summary={summary(days, proj)}
    />
  )
}
