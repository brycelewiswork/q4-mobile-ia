import { cn } from "@/lib/utils"
import { IconMessageCircleFilled } from "@tabler/icons-react"
import { DataCard, Figure } from "@/components/ios/DataCard"
import type { Location, ScheduledShift } from "@/data/locations"
import { useNowHours } from "@/lib/useNowHours"
import { rightNow } from "@/data/rightNow"
import { Avatar } from "@/components/ios/Avatar"

/*
 * The mini timeline (Figma 412:48115): the Schedule timeline shrunk to 65pt tall. One column per shift, in the same order,
 * time running down. A shift on the clock now is solid schedule blue (the timeline's); one that's done or still to come is pale. A break that has
 * started is a gap, as it's dotted on the timeline. The day runs from the first start to the last finish.
 */
const MINI_H = 96
const COL_W = 8 // the bar itself; the columns spread across the plot
const GUTTER = 66 // left of the plot: the current time's label, with 8 of air before the line
const PAD = 12 // the bars' left padding: the first bar's distance from the group's left edge
const PITCH = 16 // column to column: the bars bunch into this, anchored to the right, instead of spreading across the plot
const AIR = 8 // above and below the plot, so the bars' round ends don't touch the card's dividers

function segments(r: ScheduledShift, now: number) {
  const taken = r.breaks.filter((b) => b.start <= now).map((b) => ({ start: b.start, end: Math.min(b.end, now) }))
  const out: { start: number; end: number }[] = []
  let at = r.start
  for (const b of taken) {
    if (b.start > at) out.push({ start: at, end: b.start })
    at = Math.max(at, b.end)
  }
  if (at < r.end) out.push({ start: at, end: r.end })
  return out
}

function MiniTimeline({ shifts, now }: { shifts: ScheduledShift[]; now: number }) {
  if (!shifts.length) return null
  const from = Math.min(...shifts.map((r) => r.start))
  const to = Math.max(...shifts.map((r) => r.end))
  const y = (h: number) => ((h - from) / (to - from)) * MINI_H
  return (
    <div aria-hidden className="relative w-full" style={{ height: MINI_H + 2 * AIR, paddingBlock: AIR }}>
      <div className="relative size-full">
      {/* The plot starts after the gutter; the bars gather at its right edge. */}
      <div className="absolute inset-y-0 right-0" style={{ left: GUTTER }}>
      <div className="absolute inset-y-0 right-0" style={{ width: `min(100%, ${PAD + (shifts.length - 1) * PITCH + COL_W}px)` }}>
      {shifts.map((r, i) => {
        const on = r.start <= now && now < r.end
        // Schedule blue while on the clock, the pale blue before and after.
        const color = on ? "var(--viz-schedule)" : "var(--viz-schedule-soft)"
        // Each piece keeps a 2pt gap around a break, and is never shorter than its own round ends.
        return segments(r, now).map((sg, k, all) => {
          const top = y(sg.start) + (k > 0 ? 1 : 0)
          const bottom = y(sg.end) - (k < all.length - 1 ? 1 : 0)
          return (
            <span
              key={`${r.who}-${r.start}-${k}`}
              className="absolute rounded-full"
              style={{ width: COL_W, backgroundColor: color, left: shifts.length > 1 ? `calc(${PAD}px + (100% - ${COL_W + PAD}px) * ${i / (shifts.length - 1)})` : PAD, top, height: Math.max(4, bottom - top) }}
            />
          )
        })
      })}
      </div>
      {/* The current time, across every column. */}
      {now >= from && now <= to && <span className="absolute inset-x-0 h-[1.5px] -translate-y-1/2 rounded-full bg-(--db-label-vibrant-primary) opacity-60" style={{ top: y(now) }} />}
      </div>
      {/* Its label, on the left of the line. */}
      {now >= from && now <= to && <span className="absolute left-0 -translate-y-1/2 whitespace-nowrap type-body-small-emphasized tabular-nums text-(--db-label-vibrant-primary)" style={{ top: y(now) }}>{clock(now)}</span>}
      </div>
    </div>
  )
}

// 14 -> "2:00 PM"
function clock(h: number) {
  const hr = Math.floor(h)
  const min = Math.round((h - hr) * 60)
  return `${hr % 12 || 12}:${String(min).padStart(2, "0")} ${hr < 12 || hr === 24 ? "AM" : "PM"}`
}

/**
 * The card's takeaway, which its numbers don't say on their own: where today's rush is relative to now. Head counts come
 * from the schedule in 15-minute steps; the rush is the first stretch of the day with the most people on at once.
 */
function summary(schedule: ScheduledShift[], now: number) {
  if (!schedule.length) return "No one is scheduled today."
  const first = Math.min(...schedule.map((r) => r.start))
  const last = Math.max(...schedule.map((r) => r.end))
  if (now >= last) return "Everyone is done for today."
  const count = (t: number) => schedule.filter((r) => r.start <= t && t < r.end).length
  let peak = 0
  for (let t = first; t < last; t += 0.25) peak = Math.max(peak, count(t))
  let s = first
  while (count(s) < peak) s += 0.25
  let e = s
  while (e < last && count(e) === peak) e += 0.25
  const rush = `${clock(s).replace(/ (AM|PM)$/, s < 12 === e < 12 ? "" : " $1")}–${clock(e)}`
  // One signal per moment: when the rush is, until it starts; how long it lasts once in it; then the close.
  if (now < first) return `Today's rush is ${rush}.`
  if (now < s) return `The rush starts at ${clock(s)}.`
  if (now < e) return `You're in the rush until ${clock(e)}.`
  return `Winding down until close at ${clock(last)}.`
}

/** Up to three overlapping initials, then "+N". Keeps its height when empty, so the three columns stay level. */
function Faces({ people }: { people: ScheduledShift[] }) {
  const shown = people.slice(0, 3)
  const more = people.length - shown.length
  return (
    <span aria-label={people.map((p) => p.who).join(", ")} className="flex h-6 items-center">
      {shown.map((p, i) => (
        <Avatar key={p.who} name={p.who} size={24} label="" style={{ marginLeft: i ? -6 : 0, zIndex: shown.length - i }} />
      ))}
      {more > 0 && <span className="ml-1 type-body-small text-(--db-label-secondary)">+{more}</span>}
    </span>
  )
}

/**
 * Beside the Late count (and on the late card in the Inbox stack): message whoever is late, the quickest fix. Red like the count; it opens a conversation with
 * them. A 28pt circle in a 44pt hit area.
 */
export function MessageLate({ person, onMessage, label }: { person: ScheduledShift; onMessage: (p: ScheduledShift) => void; /** Spell it out beside the icon ("Message"), as a pill, where there's room. */ label?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => onMessage(person)}
      aria-label={`Message ${person.who}`}
      className={label ? "group -my-2 flex h-11 items-center" : "group -m-2 flex size-11 items-center justify-center"}
    >
      <span className={cn("flex h-7 items-center justify-center rounded-full bg-(--ios-bad-soft) text-(--db-destructive) transition-transform duration-150 ease-out group-active:scale-95", label ? "gap-1 pl-2 pr-3" : "w-7")}>
        <IconMessageCircleFilled size={16} aria-hidden />
        {label && <span className="text-control-sm font-semibold">Message</span>}
      </span>
    </button>
  )
}

/**
 * Home's Schedule card: who is working, late and on break right now at this location, from today's schedule. Tapping it
 * opens the day's timeline, which the mini timeline at its top right shrinks down.
 */
export function ShiftsCard({ loc, onOpen, onOpenLate, noStats }: { loc: Location; onOpen?: () => void; /** Leave out the Working headline and the On break / Late row, when the page's header already shows who's here. */ noStats?: boolean; /** Tapping Late opens its Inbox item (message them or find cover). Without it, Late is just a figure. */ onOpenLate?: () => void }) {
  const now = useNowHours()
  const { working, late, onBreak } = rightNow(loc.schedule, now)
  // Working is the card's headline, like Sales' total and Labor's share; the row under it is the two exceptions.
  const stats = [
    { people: onBreak, label: "On break" },
    // Last, on the right, and red while anyone is late: the one number here that asks you to act.
    { people: late, label: "Late", alert: late.length > 0 },
  ]
  return (
    <DataCard
      anno="shifts"
      title="Schedule"
      onOpen={onOpen}
      chart={<MiniTimeline shifts={loc.schedule} now={now} />}
      chartSize={{ w: 101, h: MINI_H + 2 * AIR }}
      wide
      // The headline row: Working, then the two exceptions beside it, all on one line.
      headline={noStats ? undefined : (
        <span className="mt-0.5 grid w-full grid-cols-3 items-start gap-2">
          <span className="flex flex-col items-start">
            <span className="type-body-small-emphasized text-(--db-label-secondary)">Working</span>
            <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)"><Figure>{working.length}</Figure></span>
          </span>
          {stats.map((s) => {
            const Col = s.alert && onOpenLate ? "button" : "div"
            return (
              <Col
                key={s.label}
                {...(s.alert && onOpenLate ? { type: "button" as const, onClick: onOpenLate } : {})}
                // A tappable figure takes its own taps and pads its hit area to 44pt without moving the row.
                className={cn("flex flex-col items-start text-left", s.alert && onOpenLate && "pointer-events-auto -my-2 py-2 active:opacity-70")}
              >
                <span className={cn("type-body-small-emphasized", s.alert ? "text-(--db-destructive)" : "text-(--db-label-secondary)")}>{s.label}</span>
                <span className="flex items-center gap-2">
                  <span className={cn("type-headline-small tabular-nums", s.alert ? "text-(--db-destructive)" : "text-(--db-label-vibrant-primary)")}><Figure>{s.people.length}</Figure></span>
                  {s.people.length > 0 && <Faces people={s.people} />}
                </span>
              </Col>
            )
          })}
        </span>
      )}
      stats={[]}
      summary={summary(loc.schedule, now)}
    />
  )
}
