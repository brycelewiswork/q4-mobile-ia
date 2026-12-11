import { useState, type ReactNode } from "react"
import { AnimatePresence, motion, useTransform, type MotionValue } from "motion/react"
import { IconCheck, IconX } from "@tabler/icons-react"
import { ExpandSurface, type Box, type Rect } from "@/components/ExpandSurface"
import { clock } from "@/components/ios/formKit"
import { HomeGradient } from "@/components/ios/HomeHeader"
import { Card, ListRow } from "@/components/ios/list"
import { MonthCalendar } from "@/components/ios/MonthCalendar"
import { Squircle } from "@/components/squircle"
import { IosGlass } from "@/components/ios/IosGlass"
import { myMonthShifts, shortLocationName, type Location, type MyShift } from "@/data/locations"
import { openShiftsAt, type OpenShift } from "@/data/openShifts"
import { DEMO_TODAY, MONTHS } from "@/lib/dates"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

const DAY_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
const hours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} hr`

/**
 * My Shifts: the signed-in person's own month, opened from the Shifts card on any home. It grows out of the card, and the
 * card's calendar flies up to the top of the page and becomes the real one (a match cut); the X shrinks it all back.
 * Below the calendar: the month in three numbers, then every shift, coming up first, the ones already worked after.
 */
export function MyShiftsView({ scope, from, clone, matches, onClosed }: { scope: Location[]; from: Box; /** The card's own look: it rides along and fades as the page arrives, and settles back on close. */ clone: ReactNode; matches?: Record<string, Rect>; onClosed: () => void }) {
  const shifts = myMonthShifts(scope)
  const shiftDays = new Set(shifts.map((s) => s.date))
  const today = DEMO_TODAY.getDate()
  const month = MONTHS[DEMO_TODAY.getMonth()]
  const ahead = shifts.filter((s) => s.date >= today)
  const done = shifts.filter((s) => s.date < today)
  const locs = [...new Map(shifts.map((s) => [s.loc.id, s.loc])).values()]
  const multi = locs.length > 1
  // Open shifts only where you work, so a one-location person sees their own location's.
  const open = scope.length === 1 ? openShiftsAt(scope[0].id) : []
  return (
    <ExpandSurface
      from={from}
      clone={clone}
      radius={26}
      matches={matches}
      renderMatch={(key) => (key === "calendar" ? <MonthCalendar shiftDays={shiftDays} /> : key === "count" ? <CountFigure value={ahead.length} /> : null)}
      // Laid out at every size on the way, so the circles grow and the day numbers arrive mid-flight.
      resize={["calendar"]}
      cardClass="bg-(--db-bg-grouped-secondary)"
      pageClass="bg-(--db-bg-grouped-primary)"
      onClosed={onClosed}
      frostedToolbar
      // Outside the scroller, as on a location page: it follows the page up but stays put when you pull past the top.
      backdrop={<HomeGradient gray />}
      toolbar={(scrollY) => <ToolbarTitle scrollY={scrollY}>My Shifts</ToolbarTitle>}
      button={(close) => (
        <IosGlass size="small" radius={999} className="flex size-11 items-center justify-center">
          <button onClick={close} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
            <IconX size={24} stroke={2} />
          </button>
        </IosGlass>
      )}
    >
      {(scrollY) => (
        <>
          <div className="relative mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4" style={{ paddingTop: "calc(var(--safe-top) + 62px)", paddingBottom: "calc(var(--safe-bottom) + 32px)" }}>
            {/* The top fades in with the shape, so the match cut lands on it; the rest rises in after, one section at a time. */}
            <div data-stagger className="flex flex-col gap-4">
              <Heading scrollY={scrollY} month={month} />
              <Card className="p-4">
                <MonthCalendar shiftDays={shiftDays} match="to" />
                {multi && <LocationLegend locs={locs} />}
              </Card>
              <Card className="grid grid-cols-3 py-3">
                <Stat label="Coming up" value={<span data-match-to="count"><CountFigure value={ahead.length} /></span>} />
                <Stat label="Hours ahead" value={hours(ahead.reduce((n, s) => n + s.end - s.start, 0))} divider />
                <Stat label="Worked" value={String(done.length)} divider />
              </Card>
            </div>
            <div data-stagger-children className="flex flex-col gap-4">
              {open.length > 0 && <OpenShiftList shifts={open} />}
              {ahead.length > 0 && <ShiftList title="Coming Up" shifts={ahead} multi={multi} />}
              {done.length > 0 && <ShiftList title={`Earlier in ${month}`} shifts={done} multi={multi} muted />}
              {shifts.length === 0 && <p className="px-1 type-body-large text-(--db-label-secondary)">Nothing scheduled in {month}.</p>}
            </div>
          </div>
        </>
      )}
    </ExpandSurface>
  )
}

/** Like a large title: it hands over to the toolbar's title as the page scrolls. */
function Heading({ scrollY, month }: { scrollY: MotionValue<number>; month: string }) {
  const opacity = useTransform(scrollY, [0, 50], [1, 0])
  return (
    <motion.header style={{ opacity }} className="flex flex-col px-1">
      <h1 className="type-headline-medium text-(--db-label-vibrant-primary)">My Shifts</h1>
      <p className="type-body-large text-(--db-label-secondary)">
        {month} {DEMO_TODAY.getFullYear()}
      </p>
    </motion.header>
  )
}

function ToolbarTitle({ scrollY, children }: { scrollY: MotionValue<number>; children: ReactNode }) {
  const opacity = useTransform(scrollY, [30, 70], [0, 1])
  return (
    <motion.h2 style={{ opacity }} className="flex h-11 items-center justify-center px-16 type-body-large-emphasized text-(--db-label-vibrant-primary)">
      <span className="truncate">{children}</span>
    </motion.h2>
  )
}

/**
 * The "Coming up" figure, also what flies here from the card's count. A flying piece scales by height, so its line height
 * keeps the card's proportion (27/34 there, 21/26.44 here) and the card's number scales into this one exactly.
 */
function CountFigure({ value }: { value: number }) {
  return <span className="block type-headline-small leading-[26.44px] tabular-nums text-(--db-label-vibrant-primary)">{value}</span>
}

function Stat({ label, value, divider }: { label: string; value: ReactNode; divider?: boolean }) {
  return (
    <div className={cn("flex flex-col items-center px-2", divider && "border-l border-(--db-divider-non-opaque)")}>
      <span className="type-headline-small tabular-nums text-(--db-label-vibrant-primary)">{value}</span>
      <span className="type-body-small text-(--db-label-secondary)">{label}</span>
    </div>
  )
}

function ShiftList({ title, shifts, multi, muted }: { title: string; shifts: MyShift[]; multi: boolean; muted?: boolean }) {
  const today = DEMO_TODAY.getDate()
  return (
    <section className="flex flex-col">
      <h2 className="flex min-h-11 items-end px-1 pb-2 type-title-large text-(--ios-label)">{title}</h2>
      <Card className="overflow-hidden">
        {shifts.map((s, i) => (
          <ListRow
            key={`${s.loc.id}-${s.date}`}
            first={i === 0}
            leading={<DateTile shift={s} today={s.date === today} muted={muted} />}
            title={
              <>
                {/* Color only earns its place when there's more than one location to tell apart. */}
                {multi && <LocationDot loc={s.loc} className="mr-1.5 inline-block align-[1px]" />}
                {s.role ?? shortLocationName(s.loc)}
              </>
            }
            titleClassName={cn("type-body-large-emphasized", muted && "text-(--db-label-secondary)")}
            trailing={<TimeRange start={s.start} end={s.end} muted={muted} />}
          />
        ))}
      </Card>
    </section>
  )
}

type Open = OpenShift & { weekday: number }

/**
 * Open shifts you could pick up, each with Decline and Pick up inline. Picking one up asks the manager (it isn't yours
 * until they approve), so the row stays and says Requested; declining closes the row. The section folds away when empty.
 */
function OpenShiftList({ shifts }: { shifts: Open[] }) {
  const [declined, setDeclined] = useState<Set<string>>(new Set())
  const [requested, setRequested] = useState<Set<string>>(new Set())
  const rows = shifts.filter((s) => !declined.has(s.id))
  const fold = { duration: DURATION.normal, ease: EASE.apple }
  return (
    <AnimatePresence initial={false}>
      {rows.length > 0 && (
        <motion.section key="open" exit={{ height: 0, opacity: 0 }} transition={fold} className="flex flex-col overflow-hidden">
          <h2 className="flex min-h-11 items-end px-1 pb-2 type-title-large text-(--ios-label)">Open Shifts</h2>
          <Card className="overflow-hidden">
            <AnimatePresence initial={false}>
              {rows.map((s, i) => {
                const asked = requested.has(s.id)
                return (
                  <motion.div key={s.id} exit={{ height: 0, opacity: 0 }} transition={fold} className="overflow-hidden">
                    <ListRow
                      first={i === 0}
                      leading={<DateTile shift={s} />}
                      title={s.role}
                      titleClassName="type-body-large-emphasized"
                      subtitle={`${clock(s.start)} – ${clock(s.end)}`}
                      trailing={
                        asked ? (
                          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={fold} className="type-body-medium">
                            Requested
                          </motion.span>
                        ) : (
                          <span className="-mr-1.5 flex items-center">
                            <RowAction label={`Decline ${s.role} shift`} onClick={() => setDeclined((d) => new Set(d).add(s.id))}>
                              <span className="flex size-8 items-center justify-center rounded-full bg-(--db-fill-tertiary) text-(--db-label-secondary)">
                                <IconX size={18} stroke={2.25} />
                              </span>
                            </RowAction>
                            <RowAction label={`Pick up ${s.role} shift`} onClick={() => setRequested((r) => new Set(r).add(s.id))}>
                              <span className="flex size-8 items-center justify-center rounded-full bg-(--db-peach-500) text-white contrast-more:bg-(--db-peach-700)">
                                <IconCheck size={18} stroke={2.25} />
                              </span>
                            </RowAction>
                          </span>
                        )
                      }
                    />
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </Card>
        </motion.section>
      )}
    </AnimatePresence>
  )
}

/** A 44pt hit area around a smaller round button. */
function RowAction({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="flex size-11 items-center justify-center active:opacity-60">
      {children}
    </button>
  )
}

function LocationDot({ loc, className }: { loc: Location; className?: string }) {
  return <span aria-hidden className={cn("size-[10px] shrink-0 rounded-full", className)} style={{ backgroundColor: loc.chartColor }} />
}

/** Which color is which location, under the calendar. Only shown when the month spans more than one. */
function LocationLegend({ locs }: { locs: Location[] }) {
  return (
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-(--db-divider-non-opaque) pt-3">
      {locs.map((l) => (
        <span key={l.id} className="flex items-center gap-2 type-body-medium text-(--db-label-secondary)">
          <LocationDot loc={l} />
          {shortLocationName(l)}
        </span>
      ))}
    </div>
  )
}

/** Start over end, as the Schedule and Shifts lists set them: start in the primary color, end secondary beneath it. */
export function TimeRange({ start, end, muted }: { start: number; end: number; muted?: boolean }) {
  return (
    <span className="flex flex-col items-end text-right type-body-medium tabular-nums">
      <span className={muted ? "text-(--db-label-secondary)" : "text-(--db-label-vibrant-primary)"}>{clock(start)}</span>
      <span className="text-(--db-label-secondary)">{clock(end)}</span>
    </span>
  )
}

/** The day as a small calendar leaf: weekday over date, peach like the calendar's shift days (solid peach with white text for today; darker under Increase Contrast). */
function DateTile({ shift, today, muted }: { shift: { date: number; weekday: number }; today?: boolean; muted?: boolean }) {
  return (
    <Squircle
      as="span"
      cornerRadius={12}
      className={cn(
        "flex size-11 flex-col items-center justify-center rounded-[12px]",
        today ? "bg-(--db-peach-500) contrast-more:bg-(--db-peach-700)" : muted ? "bg-(--db-fill-tertiary)" : "bg-(--ios-peach-soft)",
      )}
    >
      {/* Today is solid peach like the calendar's coming shifts, so its text goes white the same way. */}
      <span className={cn("type-label-small", today ? "text-white" : "text-(--db-label-secondary)")}>{DAY_SHORT[shift.weekday]}</span>
      <span className={cn("type-body-large-emphasized tabular-nums", today ? "text-white" : muted ? "text-(--db-label-secondary)" : "text-(--db-label-vibrant-primary)")}>{shift.date}</span>
    </Squircle>
  )
}
