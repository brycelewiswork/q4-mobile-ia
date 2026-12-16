import { useEffect, useRef, useState, type ReactNode } from "react"
import type { Location } from "@/data/locations"
import { compactDollars, salesPeriod, todayByHour } from "@/data/sales"
import { useNowHours } from "@/lib/useNowHours"
import { palette, staffByHour } from "@/components/ios/SalesLaborChart"

/**
 * Today, hour by hour, midnight to midnight, in three clean takes on one idea: sales first, with labor added on request.
 * Drawn from Tufte and Schwabish: every mark carries data (no boxes, grids, or double encodings), the headline figures
 * above the chart do the labeling (colors match, so there is no legend), the one thing worth noticing is annotated in words
 * on the chart, and forecast is the same mark in a quieter ink rather than a different shape.
 */

const FUTURE = "var(--db-fill-secondary)"
const AXIS_INK = "var(--db-fill-secondary)"
const hourName = (h: number) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`

/** The day's numbers: sales per hour (so far, then forecast), people on shift per hour, and the clock. */
function useDay(loc: Location) {
  const now = useNowHours()
  const day = salesPeriod(loc, "day")
  const staff = staffByHour(loc)
  const { actual, projected } = day ? todayByHour(day, now) : { actual: [] as number[], projected: [] as number[] }
  const sales = staff.map((_, h) => (actual[h] ?? 0) + (projected[h] ?? 0))
  return { now, staff, sales }
}

function useWidth() {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setW(el.clientWidth)
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return { ref, w }
}

const peakOf = (v: number[]) => v.reduce((m, x, i) => (x > v[m] ? i : m), 0)

/** Under every version: a hairline and four quiet labels, six hours apart. */
function TimeAxis({ w }: { w: number }) {
  const label = (h: number, align: "start" | "middle" | "end", x: number) => (
    <text key={h} x={x} y={11} textAnchor={align} className="fill-(--db-label-tertiary) text-[10px] font-bold tabular-nums">{hourName(h)}</text>
  )
  return (
    <svg width={w} height={16} aria-hidden className="block overflow-visible">
      <line x1={0} x2={w} y1={0.5} y2={0.5} stroke={AXIS_INK} />
      {label(0, "start", 0)}
      {label(6, "middle", w / 4)}
      {label(12, "middle", w / 2)}
      {label(18, "middle", (w * 3) / 4)}
      {label(24, "end", w)}
    </svg>
  )
}

function Frame({ children }: { children: (w: number) => ReactNode }) {
  const { ref, w } = useWidth()
  return (
    <div aria-hidden className="w-full px-4 pt-6">
      <div ref={ref} className="w-full">{w > 0 && children(w)}</div>
    </div>
  )
}

/** Labor appears or goes away with its toggle: opacity eases, nothing else about the chart moves. */
const fade = (on: boolean) => ({ opacity: on ? 1 : 0, transition: "opacity 300ms ease" })

/**
 * Lines: sales as a single line, labor (people on shift) as a step line, each scaled to its own busiest hour so their
 * shapes compare: does staffing follow the rush? A dot marks now; what's left of the day is the same line, dashed and quiet.
 * The busiest hour is annotated in plain words.
 */
export function DayLines({ loc, labor }: { loc: Location; labor: boolean }) {
  const pal = palette(labor ? undefined : "sales")
  const { now, staff, sales } = useDay(loc)
  const H = 112, TOP = 22, BASE = H - 4
  const sMax = Math.max(...sales, 1), lMax = Math.max(...staff, 1)
  const peak = peakOf(sales)
  return (
    <Frame>
      {(w) => {
        const x = (h: number) => ((h + 0.5) / 24) * w
        const ys = (v: number) => BASE - (v / sMax) * (BASE - TOP)
        const yl = (v: number) => BASE - (v / lMax) * (BASE - TOP)
        const cut = Math.min(23, Math.max(0, Math.floor(now - 0.5)))
        const hours = Array.from({ length: 24 }, (_, h) => h)
        const line = (hs: number[], y: (v: number) => number, v: number[]) => hs.map((h, i) => `${i ? "L" : "M"}${x(h).toFixed(1)} ${y(v[h]).toFixed(1)}`).join(" ")
        // Staffing changes on the hour: a step, not a slope.
        const step = (from: number, to: number) => {
          let d = ""
          for (let h = from; h <= to; h++) {
            const l = Math.max(0, (h / 24) * w), r = ((h + 1) / 24) * w, y = yl(staff[h]).toFixed(1)
            d += `${d ? `L${l.toFixed(1)} ${y}` : `M${l.toFixed(1)} ${y}`}L${r.toFixed(1)} ${y}`
          }
          return d
        }
        const nx = (now / 24) * w
        const anchor = x(peak) > w - 70 ? "end" : x(peak) < 70 ? "start" : "middle"
        return (
          <>
            <svg width={w} height={H} className="block overflow-visible">
              <line x1={nx} x2={nx} y1={TOP - 4} y2={BASE} stroke={AXIS_INK} strokeDasharray="2 3" />
              <g style={fade(labor)}>
                <path d={step(cut + 1, 23)} fill="none" stroke={FUTURE} strokeWidth={1.5} strokeDasharray="3 3" />
                <path d={step(0, cut)} fill="none" stroke={pal.labor} strokeWidth={1.75} />
              </g>
              <path d={line(hours.slice(cut), ys, sales)} fill="none" stroke={FUTURE} strokeWidth={2} strokeDasharray="3 3" strokeLinecap="round" />
              <path d={line(hours.slice(0, cut + 1), ys, sales)} fill="none" stroke={pal.sales} strokeWidth={2.25} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={x(cut)} cy={ys(sales[cut])} r={3.5} fill={pal.sales} />
              <text x={x(peak)} y={ys(sales[peak]) - 8} textAnchor={anchor} className="fill-(--db-label-secondary) text-[11px] font-semibold">
                Busiest: {hourName(peak)}, {compactDollars(sales[peak])}
              </text>
            </svg>
            <TimeAxis w={w} />
          </>
        )
      }}
    </Frame>
  )
}

/**
 * Stacked: two small panels on one shared clock instead of two series on one scale. Sales on top in dollars per hour;
 * labor (people on shift) slides in underneath on request, in its own real units. Each panel names itself and its peak,
 * so no axis numbers are needed.
 */
export function DayStacked({ loc, labor }: { loc: Location; labor: boolean }) {
  const pal = palette(labor ? undefined : "sales")
  const { now, staff, sales } = useDay(loc)
  const sMax = Math.max(...sales, 1), lMax = Math.max(...staff, 1)
  const label = (name: string, value: string) => (
    <div className="mb-1 flex items-baseline justify-between type-body-small leading-4 text-(--db-label-secondary)">
      <span className="font-semibold">{name}</span>
      <span className="tabular-nums text-(--db-label-tertiary)">{value}</span>
    </div>
  )
  const panel = (w: number, h: number, values: number[], max: number, color: string) => {
    const col = w / 24
    return (
      <svg width={w} height={h} className="block overflow-visible">
        {values.map((v, i) => {
          const bh = Math.max(v > 0 ? 1 : 0, (v / max) * h)
          return <rect key={i} x={i * col + col * 0.15} width={col * 0.7} y={h - bh} height={bh} rx={1.5} fill={i + 1 <= now ? color : FUTURE} />
        })}
      </svg>
    )
  }
  return (
    <Frame>
      {(w) => (
        <>
          {label("Sales per hour", `Busiest ${compactDollars(Math.max(...sales))}`)}
          {panel(w, 60, sales, sMax, pal.sales)}
          <div className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${labor ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}>
            <div className="overflow-hidden">
              <div className="pt-3">
                {label("People on shift", `Most ${lMax}`)}
                {panel(w, 32, staff, lMax, pal.labor)}
              </div>
            </div>
          </div>
          <div className="mt-1"><TimeAxis w={w} /></div>
        </>
      )}
    </Frame>
  )
}

/**
 * Bars and line: sales as bars (the amount sold each hour), labor as one step line across them. One scale each, scaled to
 * its own busiest hour, so the line reads as "how staffing tracks the rush". Fewer marks than paired bars: one bar and, on
 * request, one line per hour.
 */
export function DayOverlay({ loc, labor }: { loc: Location; labor: boolean }) {
  const pal = palette(labor ? undefined : "sales")
  const { now, staff, sales } = useDay(loc)
  const H = 104, BASE = H - 2
  const sMax = Math.max(...sales, 1), lMax = Math.max(...staff, 1)
  return (
    <Frame>
      {(w) => {
        const col = w / 24
        const yl = (v: number) => BASE - (v / lMax) * (BASE - 6)
        let d = ""
        staff.forEach((n, h) => {
          const y = yl(n).toFixed(1)
          d += `${h ? "L" : "M"}${(h * col).toFixed(1)} ${y}L${((h + 1) * col).toFixed(1)} ${y}`
        })
        return (
          <>
            <svg width={w} height={H} className="block overflow-visible">
              {sales.map((v, h) => {
                const bh = Math.max(v > 0 ? 1 : 0, (v / sMax) * (BASE - 6))
                return <rect key={h} x={h * col + col * 0.15} width={col * 0.7} y={BASE - bh} height={bh} rx={1.5} fill={h + 1 <= now ? pal.sales : FUTURE} />
              })}
              <path d={d} fill="none" stroke={pal.labor} strokeWidth={1.75} strokeLinejoin="round" style={fade(labor)} />
            </svg>
            <TimeAxis w={w} />
          </>
        )
      }}
    </Frame>
  )
}
