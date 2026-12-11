import { IconCircleFilled, IconList } from "@tabler/icons-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"
import { ContextMenu, type MenuEntry } from "@/components/ios/ContextMenu"
import { FullPage } from "@/components/ios/FullPage"
import { Card, SectionHeader } from "@/components/ios/list"
import { ShiftTimeline } from "@/components/ios/ShiftTimeline"
import { IosGlass } from "@/components/ios/IosGlass"
import type { Location, ScheduledShift } from "@/data/locations"
import { DEMO_TODAY, MONTHS, WEEKDAYS, weekdayIndex } from "@/lib/dates"
import { DURATION, EASE } from "@/lib/motion"
import { roleInk, roleTint } from "@/lib/roleColor"
import { useNowHours } from "@/lib/useNowHours"
import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ios/Avatar"

type View = "timeline" | "list"
type Sort = "time" | "role"

/** "Today", "Tomorrow", "Yesterday", otherwise "Tuesday, December 6th". Relative to the demo's today. */
function relativeDay(d: Date) {
  const day = (x: Date) => Date.UTC(x.getFullYear(), x.getMonth(), x.getDate())
  const diff = Math.round((day(d) - day(DEMO_TODAY)) / 86_400_000)
  if (diff === 0) return "Today"
  if (diff === 1) return "Tomorrow"
  if (diff === -1) return "Yesterday"
  const n = d.getDate()
  const ord = n % 100 >= 11 && n % 100 <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"
  return `${WEEKDAYS[weekdayIndex(d)]}, ${MONTHS[d.getMonth()]} ${n}${ord}`
}

// 13.5 -> "1:30 pm"
function clock(h: number) {
  const whole = Math.floor(h)
  const m = Math.round((h - whole) * 60)
  return `${whole % 12 === 0 ? 12 : whole % 12}:${String(m).padStart(2, "0")} ${whole % 24 >= 12 ? "pm" : "am"}`
}
type Phase = "done" | "on" | "later"
const SECTIONS: { id: Phase; label: string }[] = [
  { id: "done", label: "Worked earlier" },
  { id: "on", label: "On the clock" },
  { id: "later", label: "Coming in later" },
]
const phaseOf = (r: { start: number; end: number }, now: number): Phase => (now >= r.end ? "done" : now >= r.start ? "on" : "later")

/** "12 am", "1 pm": the hour a bar starts at. */
const hourLabel = (h: number) => `${h % 12 === 0 ? 12 : h % 12} ${h % 24 >= 12 ? "pm" : "am"}`

/** People on the clock in each hour of the day, midnight to midnight: anyone working any part of it, breaks left out. */
function peopleByHour(shifts: ScheduledShift[]) {
  return Array.from({ length: 24 }, (_, h) =>
    shifts.filter((s) => {
      // The shift's worked stretches: its span with the breaks cut out.
      const cuts = [...s.breaks].sort((a, b) => a.start - b.start)
      let from = s.start
      for (const b of [...cuts, { start: s.end, end: s.end }]) {
        if (Math.min(b.start, h + 1) > Math.max(from, h)) return true
        from = b.end
      }
      return false
    }).length,
  )
}

/**
 * The day's staffing at a glance, above the list and on the page itself (no card): a bar per hour from midnight to
 * midnight, as tall as the number of people on the clock, read against a people axis. No title or summary: the page
 * already says what it is.
 */
function StaffingByHour({ shifts }: { shifts: ScheduledShift[] }) {
  const counts = peopleByHour(shifts)
  const max = Math.max(1, ...counts)
  // A round top for the axis: the next multiple of 5 (or of 2 for a small crew), with a tick halfway.
  const step = max > 4 ? 5 : 2
  const top = Math.ceil(max / step) * step
  const ticks = [top, top / 2, 0]
  return (
    <section className="mb-2 pt-2">
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <div
            role="img"
            aria-label={`People on the clock by hour. ${counts.map((c, h) => `${hourLabel(h)}: ${c}`).join(", ")}`}
            className="relative flex h-16 items-end gap-[2px]"
          >
            {ticks.map((t) => (
              <span key={t} aria-hidden className="absolute inset-x-0 h-px bg-(--db-divider-non-opaque) opacity-50" style={{ top: `${100 - (t / top) * 100}%` }} />
            ))}
            {counts.map((c, h) => (
              <span
                key={h}
                className="relative flex-1 rounded-t-[4px] bg-(--db-purple-600)"
                style={{ height: `${(c / top) * 100}%` }}
              />
            ))}
          </div>
          {/* Every six hours, each label centered on the hour it names; 12a ends the day at the right edge. */}
          <div aria-hidden className="relative mt-1.5 h-4 type-body-small text-(--db-label-secondary)">
            {[
              { at: 6, label: "6a" },
              { at: 12, label: "12p" },
              { at: 18, label: "6p" },
            ].map(({ at, label }) => (
              <span key={at} className="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: `${(at / 24) * 100}%` }}>
                {label}
              </span>
            ))}
            <span className="absolute right-0 top-0 whitespace-nowrap">12a</span>
          </div>
        </div>
        {/* People: the y-axis, on the right, labels level with their gridlines. */}
        <div aria-hidden className="relative h-16 w-4 shrink-0 type-body-small tabular-nums text-(--db-label-secondary)">
          {ticks.map((t) => (
            <span key={t} className="absolute left-0 -translate-y-1/2 leading-none" style={{ top: `${100 - (t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

/**
 * The day's schedule at a location, pushed over the app from Home's Shifts card: a timeline with a column per shift
 * (or a list, from the menu). Focusing a shift brings up a glass toolbar of placeholder actions.
 */
export function SchedulePage({ loc, date = DEMO_TODAY, onBack }: { loc: Location; date?: Date; onBack: () => void }) {
  const [view, setView] = useState<View>("timeline")
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  const [focused, setFocused] = useState(false)
  const [roleColors, setRoleColors] = useState(false)
  const [blocks, setBlocks] = useState(false)
  const [sort, setSort] = useState<Sort>("time")
  // Pick a view, then a sort (both views), then the timeline's colors.
  const menuItems: MenuEntry[] = [
    { id: "timeline", label: "Timeline" },
    { id: "list", label: "List" },
    { separator: true },
    { id: "sort:time", label: "Sort by time", checked: sort === "time", radio: true },
    { id: "sort:role", label: "Sort by role", checked: sort === "role", radio: true },
    ...(view === "timeline" ? [{ separator: true } as const, { id: "roleColors", label: "Role colors", checked: roleColors }, { id: "blocks", label: "30-minute blocks", checked: blocks }] : []),
  ]
  const onMenu = (id: string) => {
    if (id === "roleColors") setRoleColors((on) => !on)
    else if (id === "blocks") setBlocks((on) => !on)
    else if (id.startsWith("sort:")) setSort(id.slice(5) as Sort)
    else setView(id as View)
  }
  const clockNow = useNowHours()
  const isToday = relativeDay(date) === "Today"
  // A past day has run its course; a future one hasn't started.
  const now = isToday ? clockNow : date < DEMO_TODAY ? 25 : -1
  const roles = [...new Set(loc.schedule.map((r) => r.role))]
  // By role: grouped in the order roles first start, by start time within a role.
  const rows = sort === "role" ? roles.flatMap((role) => loc.schedule.filter((r) => r.role === role)) : loc.schedule
  // The list's sections. By time: who's done, who's on, who's next. By role: one per role.
  const sections =
    sort === "time"
      ? SECTIONS.map(({ id, label }) => ({ id: id as string, label, rows: rows.filter((r) => phaseOf(r, now) === id) }))
      : roles.map((role) => ({ id: role, label: role, rows: rows.filter((r) => r.role === role) }))

  return (
    <FullPage
      title="Schedule"
      subtitle={relativeDay(date)}
      fill
      // The timeline sits on the plain white page; the list keeps the gray one so its cards stand out.
      bg={view === "timeline" ? "var(--db-bg-grouped-secondary)" : undefined}
      onBack={onBack}
      action={
        <button aria-label="View options" aria-haspopup="menu" onClick={(e) => setMenu(e.currentTarget)} className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
          <IconList size={22} stroke={2} />
        </button>
      }
    >
      <ContextMenu anchor={menu} items={menuItems} selectedId={view} onSelect={onMenu} onClose={() => setMenu(null)} />
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={view}
          className={cn("min-h-0 flex-1 pt-2", view === "list" && "-mx-4 overflow-y-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden")}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: DURATION.fast, ease: EASE.apple }}
        >
          {view === "timeline" ? (
            <ShiftTimeline shifts={rows} now={now} showNow={isToday} storeHours={loc.storeHours} roleColors={roleColors} blocks={blocks} onFocus={setFocused} />
          ) : (
            <div className="pb-6">
              <StaffingByHour shifts={loc.schedule} />
              {sections.map(({ id, label, rows: group }) => {
                if (!group.length) return null
                return (
                  <section key={id}>
                    <SectionHeader>{label}</SectionHeader>
                    <Card className="overflow-hidden">
                      {group.map((r, i) => (
                        <div key={`${r.who}-${i}`} className="px-4">
                          <div className={cn("flex items-center gap-3 py-3 tracking-[-0.43px]", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
                            <Avatar name={r.who} size={40} label="" />
                            <span className="flex min-w-0 flex-1 flex-col">
                              <span className="truncate type-body-large-emphasized text-(--db-label-vibrant-primary)">{r.who}</span>
                              <span className="mt-1 max-w-full self-start truncate rounded-full px-2 py-0.5 type-body-small-emphasized" style={{ color: roleInk(r.role), backgroundColor: roleTint(r.role) }}>{r.role}</span>
                            </span>
                            <span className="flex shrink-0 flex-col items-end type-body-medium">
                              <span className="text-(--db-label-vibrant-primary)">{clock(r.start)}</span>
                              <span className="text-(--db-label-secondary)">{clock(r.end)}</span>
                            </span>
                          </div>
                        </div>
                      ))}
                    </Card>
                  </section>
                )
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      {/* A glass toolbar, centered at the bottom, while a shift is focused. Placeholder actions. */}
      <AnimatePresence>
        {focused && view === "timeline" && (
          <motion.div
            className="pointer-events-none absolute inset-x-0 z-40 flex justify-center"
            style={{ bottom: "calc(var(--safe-bottom) + 12px)" }}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            transition={{ duration: DURATION.normal, ease: EASE.apple }}
          >
            <div role="toolbar" aria-label="Shift actions" className="pointer-events-auto">
              <IosGlass size="small" radius={999} className="flex h-14 items-center gap-1 px-1.5">
                {["Action 1", "Action 2", "Action 3"].map((label) => (
                  <button key={label} type="button" aria-label={label} className="flex size-11 items-center justify-center rounded-full text-(--db-label-vibrant-primary) active:opacity-60">
                    <IconCircleFilled size={16} aria-hidden />
                  </button>
                ))}
              </IosGlass>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </FullPage>
  )
}
