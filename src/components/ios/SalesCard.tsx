import { useId } from "react"
import { DataCard, Figure } from "@/components/ios/DataCard"
import type { Location } from "@/data/locations"
import { SALES_FILL, WEEKDAYS, compactDollars, dollars, percent, salesPeriod, salesWeek, type SalesWeek } from "@/data/sales"

const MINI_W = 101
const MINI_H = 65

/**
 * Today hour by hour in the card's corner, the Sales page's default chart in small. Just the hours themselves: at this
 * size a usual-hour bar behind each is too small to read, so the comparison lives in the summary and on the page.
 */
function MiniBars({ w }: { w: SalesWeek }) {
  const top = Math.max(...w.actual)
  // Start at the first hour with a sale, so the hours before opening don't take up the chart's width.
  const first = Math.max(0, w.actual.findIndex((v) => v > 0))
  return (
    <span aria-hidden className="flex items-end gap-[3px]" style={{ width: MINI_W, height: MINI_H }}>
      {w.usual.map((_, i) => i < first ? null : (
        <span key={i} className="relative h-full flex-1">
          {i < w.actual.length && (
            <span className="absolute inset-x-0 bottom-0 rounded-t-[2px]" style={{ height: `${(w.actual[i] / top) * 100}%`, backgroundImage: SALES_FILL }} />
          )}
        </span>
      ))}
    </span>
  )
}

/**
 * The week's pace: the running total since Monday as a line, ending at a dot for now, over a gray band where the last
 * four weeks stood at each point. The band runs the whole week, so what's still to come shows too. Drawn small in the
 * card's corner and large on the Sales page; `top` lines it up with an axis, and `bleed` runs the fill past the baseline.
 */
export function PaceChart({ w, width = MINI_W, height = MINI_H, top: fixedTop, bleed = 10, stroke = 2.5, dot = 3.5 }: { w: SalesWeek; width?: number; height?: number; top?: number; bleed?: number; stroke?: number; dot?: number }) {
  // The band is drawn twice as wide as the last four weeks' spread, about its middle, so it reads at this size.
  const hi = w.bandHigh.map((v, i) => v + (v - w.bandLow[i]) / 2)
  const lo = w.bandLow.map((v, i) => Math.max(0, v - (w.bandHigh[i] - v) / 2))
  const top = fixedTop ?? Math.max(...hi, ...w.actualCum) * 1.04
  const pad = 2
  const n = w.usualCum.length - 1
  const x = (i: number) => (i / n) * (width - pad * 2) + pad
  const y = (v: number) => height - pad - (v / top) * (height - pad * 2)
  const band = [...hi.map((v, i) => `${x(i)},${y(v)}`), ...lo.map((v, i) => `${x(i)},${y(v)}`).reverse()].join(" ")
  const line = w.actualCum.map((v, i) => `${x(i)},${y(v)}`).join(" ")
  const end = w.actualCum.length - 1
  // The fill can run past the baseline into the card, so even Monday's corner, where the total starts at nothing, has some color under it.
  const base = height - pad + bleed
  const area = `${x(0)},${base} ${line} ${x(end)},${base}`
  const id = `pace${useId().replace(/[^a-zA-Z0-9]/g, "")}`
  return (
    <svg aria-hidden width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block shrink-0 overflow-visible">
      <defs>
        {/* Across the whole period, so the color at a day stays put as it fills in: teal at the start, blue midway, purple at the end. Cool hues only: no red or green, so the color never reads as bad or good. The line, its dot and the fill share it. */}
        <linearGradient id={`${id}-hue`} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={width} y2={0}>
          <stop offset="0" stopColor="color-mix(in oklch, var(--db-blue-500) 70%, var(--db-green-500))" />
          <stop offset="0.5" stopColor="var(--db-blue-500)" />
          <stop offset="1" stopColor="var(--db-purple-500)" />
        </linearGradient>
        {/* Fades the fill from the line's high point out to nothing at the bottom. */}
        <linearGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" x1={0} y1={y(w.actualCum[end])} x2={0} y2={base}>
          <stop offset="0" stopColor="#fff" stopOpacity={0.5} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
        <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={base}>
          <rect width={width} height={base} fill={`url(#${id}-fade)`} />
        </mask>
      </defs>
      <polygon points={band} fill="var(--db-fill-secondary)" />
      <polygon points={area} fill={`url(#${id}-hue)`} mask={`url(#${id}-mask)`} />
      <polyline points={line} fill="none" stroke={`url(#${id}-hue)`} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(end)} cy={y(w.actualCum[end])} r={dot} fill={`url(#${id}-hue)`} />
    </svg>
  )
}

/** Ahead or behind, with its arrow: green ahead, red behind, so red always means look. */
export function Change({ f, className }: { f: number; className?: string }) {
  const up = f >= 0
  return (
    <span className={className} style={{ color: up ? "var(--ios-good-ink)" : "var(--ios-bad-ink)" }}>
      {up ? "▲" : "▼"} {percent(f)}
    </span>
  )
}

const note = "type-body-small text-(--db-label-secondary)"

const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`

/**
 * Sales, on the data card template: today hour by hour against a usual day (the last four of today's weekday), the same
 * chart the Sales page opens on. The headline is today so far with a usual day labelled under it; the row has the
 * busiest hour and the week so far.
 */
export function SalesCard({ loc, onOpen }: { loc: Location; onOpen?: () => void }) {
  const day = salesPeriod(loc, "day")
  const week = salesWeek(loc)
  if (!day || !week) return null
  const ahead = day.vsUsual >= 0
  const gap = Math.abs(day.weekToDate - day.usualByNow)
  const weekday = WEEKDAYS[week.today]
  const busiest = day.actual.indexOf(Math.max(...day.actual))
  return (
    <DataCard
      anno="sales"
      title="Sales"
      onOpen={onOpen}
      chart={<MiniBars w={day} />}
      chartSize={{ w: MINI_W, h: MINI_H }}
      headline={
        <span className="mt-0.5 flex flex-col items-start">
          <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{dollars(day.weekToDate)}</Figure></span>
          {/* Labelled like a row figure, as Apple Health's Range line is under its headline. */}
          <span className="mt-2 type-body-small-emphasized text-(--db-label-secondary)">Usual {weekday}</span>
          <span className="type-body-large font-bold tabular-nums text-(--db-label-vibrant-primary)"><Figure>{compactDollars(day.usualCum[day.usualCum.length - 1])}</Figure></span>
        </span>
      }
      stats={[
        { label: "Busiest hour", value: hourName(busiest), sub: <span className={note}>{dollars(day.actual[busiest])}</span> },
        { label: "This week", value: compactDollars(week.weekToDate), sub: <span className={note}><Change f={week.vsUsual} /> vs usual</span> },
      ]}
      summary={`Today is running ${percent(day.vsUsual)} ${ahead ? "ahead of" : "behind"} a usual ${weekday}, about ${compactDollars(gap)} ${ahead ? "more" : "less"} by now.`}
    />
  )
}
