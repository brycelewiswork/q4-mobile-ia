import { DataCard, Figure } from "@/components/ios/DataCard"
import { LABOR_TARGET, TARGET_LINE, barFill, chartAt, laborDays, laborShare, over, type LaborDay } from "@/data/labor"
import type { Location } from "@/data/locations"

const WEEK = 7
const MINI_BAR = 10
const MINI_GAP = 4
const MINI_W = WEEK * MINI_BAR + (WEEK - 1) * MINI_GAP
const MINI_H = 64

/**
 * This week in the card's corner: a bar for each day so far, Monday first, with empty slots for the days still to come
 * and the target as a dashed line. Today, still in progress, is the bar at full strength.
 */
function MiniLabor({ days }: { days: LaborDay[] }) {
  const step = MINI_BAR + MINI_GAP
  const y = (pct: number) => MINI_H - chartAt(days, pct) * MINI_H
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: MINI_W, height: MINI_H }}>
      {Array.from({ length: WEEK }, (_, i) => {
        const d = days[i]
        return d ? (
          <span
            key={i}
            className="absolute bottom-0 rounded-[2px]"
            style={{ left: i * step, width: MINI_BAR, top: y(d.pct), opacity: i === days.length - 1 ? 1 : 0.4, ...barFill(d) }}
          />
        ) : (
          <span key={i} className="absolute bottom-0 h-1 rounded-[2px] bg-(--db-fill-tertiary)" style={{ left: i * step, width: MINI_BAR }} />
        )
      })}
      <span className="absolute inset-x-0 h-[1.5px]" style={{ top: y(LABOR_TARGET), ...TARGET_LINE }} />
    </div>
  )
}

/** The card's one sentence: how the week is running against target so far, and its heaviest day. */
function summary(days: LaborDay[]) {
  const week = laborShare(days)
  const gap = Math.abs(week - LABOR_TARGET).toFixed(1)
  return `This week is running ${gap} points ${week > LABOR_TARGET ? "over" : "under"} target.`
}

const note = "type-body-small text-(--db-label-secondary)"

/**
 * Home's Labor Percentage card, built on the data card template: labor as a share of sales for this week so far, day by
 * day, against the target. It needs only today's numbers to show something. Tapping it opens the full page.
 */
export function LaborCard({ loc, onOpen }: { loc: Location; onOpen?: () => void }) {
  const days = laborDays(loc)
  if (!days.length) return null
  const today = days[days.length - 1]
  return (
    <DataCard
      anno="labor"
      title="Labor Percentage"
      onOpen={onOpen}
      chart={<MiniLabor days={days} />}
      chartSize={{ w: MINI_W, h: MINI_H }}
      headline={<span className="mt-0.5 type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{`${laborShare(days)}%`}</Figure></span>}
      stats={[
        { label: "Today", value: `${today.pct}%`, sub: <span className={note}>{over(today) ? "Over target" : "Under target"}</span> },
        { label: "Target", value: `${LABOR_TARGET}%`, sub: <span className={note}>Of sales</span> },
      ]}
      summary={summary(days)}
    />
  )
}
