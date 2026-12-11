import { useEffect, useState } from "react"
import { byWeekHours, shortLocationName, type Location } from "@/data/locations"
import { MONTHS, WEEKDAYS, addDays, mondayOf, weekdayIndex } from "@/lib/dates"
import { streamText } from "@/lib/anthropic"
import { useStructure } from "@/store/useViewStore"
import { Bar } from "@/components/wire/Wire"
import { useNowHours } from "@/lib/useNowHours"

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"]
/** Figma 401:35848: the bar area is 132px tall. */
const CHART_H = 132

/**
 * This week, Monday to Sunday, on the real calendar (like the clock and My Shift): past days have their full hours,
 * today has the share of its hours worked so far (how far the clock is through that location's store hours), later
 * days are empty. The demo's seven days of hours (`lastWeekHours`) stand in for this week's.
 */
function thisWeek(now = new Date()) {
  const start = mondayOf(now)
  const today = weekdayIndex(now)
  const clock = now.getHours() + now.getMinutes() / 60
  /** How far through its store hours a location is right now, 0 before it opens, 1 after it closes. */
  const done = (l: Location) => Math.min(1, Math.max(0, (clock - l.storeHours.open) / (l.storeHours.close - l.storeHours.open)))
  const dateOf = (i: number) => addDays(start, i)
  const a = dateOf(0)
  const b = dateOf(6)
  const end = a.getMonth() === b.getMonth() ? `${b.getDate()}` : `${MONTHS[b.getMonth()].slice(0, 3)} ${b.getDate()}`
  return {
    today,
    dateOf,
    label: `${MONTHS[a.getMonth()].slice(0, 3)} ${a.getDate()}–${end}, ${b.getFullYear()}`,
    /** A location's hours on day `d` (Monday = 0): full for past days, so far for today, nothing for later days. */
    hours: (l: Location, d: number) => {
      const full = l.lastWeekHours[d] ?? 0
      return d < today ? full : d === today ? Math.round(full * done(l)) : 0
    },
  }
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

/**
 * The Locations page hero (Figma 401:35848): this week's hours so far, one stacked bar per day split by location, each
 * in that location's color (the dots on the rows below are its legend).
 */
export function LocationsHoursChart({ scope }: { scope: Location[] }) {
  const wire = useStructure()
  const ordered = byWeekHours(scope)
  useNowHours() // re-render each minute, so today's bar grows through the day
  const week = thisWeek()
  const days = DAY_LETTERS.map((_, d) => ordered.map((l) => week.hours(l, d)))
  const total = sum(days.map(sum))
  // Axis top: the busiest day rounded up to the next 20, so the tallest bar nearly fills the chart.
  const top = Math.max(20, Math.ceil(Math.max(...days.map(sum)) / 20) * 20)
  const px = CHART_H / top
  return (
    <div className="flex w-full flex-col pt-2" data-anno="locations-hours">
      <div className="flex flex-col whitespace-nowrap tracking-[-0.45px]">
        <span className="type-label-small text-(--db-label-tertiary)">Total hours</span>
        {wire ? (
          <Bar w={80} h={22} className="my-1" />
        ) : (
          <span className="flex items-baseline gap-[2px] font-bold">
            <span className="type-headline-small text-(--db-label-vibrant-primary)">{total}</span>
            <span className="type-body-medium-emphasized text-(--db-label-secondary)">hrs</span>
          </span>
        )}
        <span className="type-label-medium-emphasized text-(--db-label-secondary)">{week.label}</span>
      </div>
      <div className="flex w-full items-end gap-[2px]">
        <div className="flex min-w-0 flex-1 flex-col gap-1 pb-2">
          <div className="flex w-full items-end border-b border-(--db-divider-non-opaque)" style={{ height: CHART_H }} role="img" aria-label={`${total} hours so far this week across ${scope.length} locations`}>
            {days.map((stack, d) => (
              <div key={d} className="flex min-w-0 flex-1 flex-col-reverse gap-px px-[10px]">
                {stack.map((h, i) =>
                  h > 0 ? <div key={ordered[i].id} className="w-full rounded-[2px]" style={{ height: h * px - 1, backgroundColor: wire ? "var(--db-fill-primary)" : ordered[i].chartColor }} /> : null,
                )}
              </div>
            ))}
          </div>
          <div className="flex w-full">
            {DAY_LETTERS.map((d, i) => (
              <span key={i} className="flex-1 text-center type-label-small text-(--db-label-tertiary)">
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="flex flex-col justify-between self-stretch pb-[15px] type-label-small text-(--db-label-tertiary)" style={{ height: CHART_H + 15 }} aria-hidden>
          <span className="-translate-y-1/2">{top}</span>
          <span>{top / 2}</span>
          <span className="translate-y-1/2">0</span>
        </div>
      </div>
    </div>
  )
}

/** The biggest single-day jump against a location's own average: the fallback insight, and a hint for the model. */
function biggestOutlier(scope: Location[], week: ReturnType<typeof thisWeek>) {
  let best = { loc: scope[0], day: 0, ratio: 0 }
  for (const l of scope) {
    const worked = DAY_LETTERS.slice(0, week.today + 1).map((_, d) => week.hours(l, d))
    const avg = sum(worked) / worked.length
    worked.forEach((h, d) => {
      if (avg > 0 && h / avg > best.ratio) best = { loc: l, day: d, ratio: h / avg }
    })
  }
  return best
}

const dayName = (week: ReturnType<typeof thisWeek>, i: number) => {
  const d = week.dateOf(i)
  return `${WEEKDAYS[i]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`
}

const fallbackSentence = (scope: Location[], week: ReturnType<typeof thisWeek>) => {
  const o = biggestOutlier(scope, week)
  return `${shortLocationName(o.loc)} ran unusually high hours on ${dayName(week, o.day)}.`
}

/** One generated sentence per set of locations for the session, so reopening the page doesn't regenerate it. */
const cache = new Map<string, string>()

/**
 * A one-sentence read of the chart, written by Claude from the same numbers (through the dev proxy in
 * `@/lib/anthropic`). Without a key, or offline, it falls back to a sentence computed from the data.
 */
export function LocationsSummary({ scope }: { scope: Location[] }) {
  const wire = useStructure()
  const week = thisWeek()
  // Today's date is in the key, so a new day writes a new sentence.
  const key = `${week.dateOf(week.today).toDateString()}:${scope.map((l) => l.id).join(",")}`
  const [text, setText] = useState(() => cache.get(key) ?? "")
  const [done, setDone] = useState(() => cache.has(key))

  useEffect(() => {
    if (cache.has(key)) return
    let cancelled = false
    const data = scope.map((l) => ({
      location: shortLocationName(l),
      hours: Object.fromEntries(DAY_LETTERS.slice(0, week.today + 1).map((_, d) => [dayName(week, d), week.hours(l, d)])),
    }))
    const prompt = `Hours worked so far this week by location. Today is ${dayName(week, week.today)} and still in progress, so its hours are partial; don't call today low.\n${JSON.stringify(data, null, 2)}\n\nWrite the single most useful observation for the manager.`
    ;(async () => {
      let out = ""
      try {
        for await (const chunk of streamText(prompt, {
          maxTokens: 80,
          system:
            "You write the one-sentence insight under a chart in a shift-scheduling app for multi-location managers. One plain sentence with one idea, under 16 words: the location and the day (with its date) that stands out most. No second clause about other locations or days. No preamble, quotes, emoji, or hedging.",
        })) {
          if (cancelled) return
          out += chunk
          setText(out)
        }
        out = out.trim()
        if (!out) throw new Error("empty")
      } catch {
        out = fallbackSentence(scope, week)
      }
      if (cancelled) return
      cache.set(key, out)
      setText(out)
      setDone(true)
    })()
    return () => {
      cancelled = true
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `week` is derived from the date in `key`
  }, [key, scope])

  return (
    <div className="flex min-h-[64px] w-full items-center py-3" aria-live="polite" aria-busy={!done}>
      {wire || !text ? (
        <span className="flex w-full flex-col gap-[6px]" aria-hidden>
          <Bar w="92%" h={14} />
          <Bar w="55%" h={14} />
        </span>
      ) : (
        <p className="type-body-large-emphasized text-(--db-label-vibrant-primary)">{text}</p>
      )}
    </div>
  )
}
