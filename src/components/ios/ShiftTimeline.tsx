import { IconDoorEnter, IconDoorExit, IconLogin, IconLogout, IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react"
import { motion, useMotionValue, useTransform, type TargetAndTransition } from "motion/react"
import { Fragment, type RefObject, useEffect, useRef, useState } from "react"
import { Squircle } from "@/components/squircle"
import { roleColor, roleInk, roleTint } from "@/lib/roleColor"
import { cn } from "@/lib/utils"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { Avatar as NameAvatar } from "@/components/ios/Avatar"

/**
 * The day as a vertical timeline: one column per shift, the 24 hours running down. Tap a column to focus it: the day
 * trims to that shift and its clock-ins, breaks and clock-out show as markers with their times in the axis.
 * Ported from q4-dashboard-exploration's Schedule page.
 */

export type TimelineShift = {
  who: string
  role: string
  start: number
  end: number
  /** Breaks as planned. Only the ones that have started show: breaks aren't scheduled ahead. */
  breaks?: { start: number; end: number }[]
  open?: boolean
}

// ia-e's palette: the page, hairlines, text and the purple avatar.
const PAGE = "var(--db-bg-grouped-secondary)"
const HAIRLINE = "var(--db-divider-non-opaque)"
const SECONDARY = "var(--db-label-secondary)"
const NOW_RED = "#e5372f"
const BODY_SMALL = "type-body-small"
const BODY = "type-body-medium"

const DAY_START = 0
const DAY_END = 24
// Columns never get narrower than a 44pt tap target; past that the chart scrolls sideways.
const MIN_COL = 44
const COL_GAP = 8
const AXIS_W = 44
// Pinned strips over the axis column (reaching the screen edge) and the right edge, so scrolled content dissolves before
// it reaches the times. The shifts keep 40px of right padding, so at the end of the scroll the fade covers nothing.
const AXIS_FADE = `linear-gradient(to right, ${PAGE} 0, ${PAGE} 50px, transparent 60px)`
const EDGE_FADE = `linear-gradient(to left, ${PAGE} 0, ${PAGE} 16px, transparent 40px)`
const HASH = "repeating-linear-gradient(135deg, var(--db-fill-primary) 0 1px, transparent 1px 7px)"

const isOnClock = (sh: TimelineShift, now: number) => !sh.open && sh.start <= now && now < sh.end
// Only breaks that have started; one still under way runs up to now.
const takenBreaks = (sh: TimelineShift, now: number) =>
  sh.open ? [] : (sh.breaks ?? []).filter((br) => br.start <= now).map((br) => ({ start: br.start, end: Math.min(br.end, now), over: br.end <= now }))

// 6 -> "6a", 11.5 -> "11:30a", 24 -> "12a"
function hourLabel(h: number) {
  const whole = Math.floor(h)
  const mins = Math.round((h - whole) * 60)
  const n = whole % 12 === 0 ? 12 : whole % 12
  return `${n}${mins ? `:${String(mins).padStart(2, "0")}` : ""}${whole % 24 < 12 ? "a" : "p"}`
}
// With role colors off, every shift takes the Schedule widget's color (viz-colors.css) and anyone off the clock goes grey.
const BRAND = "var(--viz-schedule-bar)"
// Every bar darkens slightly toward its end and carries a 1px light edge, blended into the bar's own color.
// Bars stay narrower than their 44pt column; the whole column is still the tap target.
const BAR_MAX_W = 34
const BAR_SHADE = "linear-gradient(to bottom, rgb(0 0 0 / 0), rgb(0 0 0 / 0.18))"
const BAR_STROKE = "inset 0 0 0 1px rgb(255 255 255 / 0.5)"
const BRAND_TINT = "var(--viz-schedule-tint)"
const BRAND_INK = "var(--viz-schedule-ink)"
const OFF_CLOCK = `color-mix(in srgb, var(--db-label-vibrant-secondary) 30%, ${PAGE})`
// Block view: the day cut into 30-minute rounded rectangles with 2px between them; hours nobody works stay faint.
const SLOT = 0.5
const SLOTS = Array.from({ length: (DAY_END - DAY_START) / SLOT }, (_, k) => DAY_START + k * SLOT)
const EMPTY_SLOT = "var(--db-fill-tertiary)"
const slotOnDay = (s: number) => ({ top: `calc(${pct(s)} + 1px)`, height: `calc(${SLOT} / (var(--w1) - var(--w0)) * 100% - 2px)` })

function Avatar({ sh }: { sh: TimelineShift }) {
  return (
    sh.open ? (
      <span aria-label="Open shift" className="flex size-11 items-center justify-center rounded-full bg-(--db-action-secondary) text-[15px] font-[590] leading-none text-(--db-content-secondary)">?</span>
    ) : (
      <NameAvatar name={sh.who} size={44} />
    )
  )
}

// An avatar in the top row. As it scrolls into the pinned time column it shrinks, blurs, fades and turns to -90 degrees,
// reaching zero over the middle of the hour labels. Driven by a motion value, so nothing re-renders. Off while someone
// is focused: that avatar is slid to the edge on purpose.
function ScrollAvatar({ sh, scroller, active }: { sh: TimelineShift; scroller: RefObject<HTMLDivElement | null>; active: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const progress = useMotionValue(1)
  const rotate = useTransform(progress, [0, 1], [-90, 0])
  const blur = useTransform(progress, [0, 1], ["blur(8px)", "blur(0px)"])
  useEffect(() => {
    const el = scroller.current
    // The untransformed parent, so the avatar's own scale doesn't feed back into its position.
    const anchor = ref.current?.parentElement
    if (!el || !anchor) return
    const update = () => {
      const x = anchor.getBoundingClientRect().left - el.getBoundingClientRect().left
      progress.set(Math.min(1, Math.max(0, (x - 2) / 58)))
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    return () => el.removeEventListener("scroll", update)
  }, [scroller, progress])
  return (
    <motion.div ref={ref} style={active ? { opacity: progress, scale: progress, rotate, filter: blur } : { opacity: 1, scale: 1, rotate: 0, filter: "blur(0px)" }}>
      <Avatar sh={sh} />
    </motion.div>
  )
}

// Position on the day axis as a percentage. --w0 / --w1 are the hours at the top and bottom of the window; they animate
// from the full day to the hours around a focused shift.
const pct = (h: number) => `calc((${h} - var(--w0)) / (var(--w1) - var(--w0)) * 100%)`

function TimelineMarker({ visible, color, label, icon: Icon, top = "0%" }: { visible: boolean; color: string; label: string; icon: typeof IconLogin; top?: string }) {
  return (
    <span className="pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2" style={{ top }}>
      <motion.span
        className="flex size-6 items-center justify-center rounded-full text-white"
        style={{ background: color }}
        initial={false}
        animate={
          visible
            ? { opacity: 1, scale: 1, transition: { duration: DURATION.normal, ease: EASE.apple, delay: 0.15 } }
            : { opacity: 0, scale: 0.6, transition: { duration: DURATION.fast, ease: EASE.apple } }
        }
      >
        <Icon size={14} stroke={2} aria-hidden />
      </motion.span>
      <motion.span
        aria-hidden={!visible}
        className={`absolute top-1/2 left-full ml-2 -translate-y-1/2 whitespace-nowrap text-(--db-label-vibrant-primary) ${BODY}`}
        initial={false}
        animate={
          visible
            ? { opacity: 1, filter: "blur(0px)", transition: { duration: DURATION.normal, ease: EASE.apple, delay: 0.2 } }
            : { opacity: 0, filter: "blur(6px)", transition: { duration: DURATION.fast, ease: EASE.apple } }
        }
      >
        {label}
      </motion.span>
    </span>
  )
}

// Turns the line dotted between each break's start and end: the whole line minus a striped layer per break. --gap
// animates (0px solid, 4px dotted), so the line breaks up as it thins.
function breakMask(sh: TimelineShift, breaks: { start: number; end: number }[]) {
  if (!breaks.length) return undefined
  const f = (h: number) => ((h - sh.start) / (sh.end - sh.start)) * 100
  const stripes = "repeating-linear-gradient(to bottom, transparent 0 calc(8px - var(--gap)), #000 calc(8px - var(--gap)) 8px)"
  const stripe = breaks.map((br) => ({ size: f(br.end) - f(br.start), from: f(br.start) }))
  const pos = (l: { size: number; from: number }) => (l.size >= 100 ? 0 : (l.from / (100 - l.size)) * 100)
  return {
    maskImage: ["linear-gradient(#000, #000)", ...stripe.map(() => stripes)].join(", "),
    maskSize: ["100% 100%", ...stripe.map((l) => `100% ${l.size}%`)].join(", "),
    maskPosition: ["0 0", ...stripe.map((l) => `0 ${pos(l)}%`)].join(", "),
    maskRepeat: "no-repeat",
    maskComposite: ["subtract", ...stripe.map(() => "add")].join(", "),
    WebkitMaskComposite: ["source-out", ...stripe.map(() => "source-over")].join(", "),
  } as React.CSSProperties
}

export function ShiftTimeline({
  shifts,
  now,
  showNow,
  storeHours,
  roleColors = true,
  blocks = false,
  onFocus,
}: {
  shifts: TimelineShift[]
  /** Hours since midnight on the day shown. A past day passes 24 or more, a future one less than 0. */
  now: number
  /** The red current-time line: only on today. */
  showNow: boolean
  storeHours: { open: number; close: number }
  /** Each bar in its role's color. Off: schedule blue on the clock, grey otherwise. */
  roleColors?: boolean
  /** Draw the day as 30-minute blocks, with now as a selection around the current block instead of a line. */
  blocks?: boolean
  onFocus?: (focused: boolean) => void
}) {
  // Label every third hour, including the closing midnight.
  const hours = Array.from({ length: (DAY_END - DAY_START) / 3 + 1 }, (_, i) => DAY_START + i * 3)
  const [selected, setSelected] = useState<number | null>(null)
  const [offsets, setOffsets] = useState<number[]>([])
  useEffect(() => {
    onFocus?.(selected !== null)
    return () => onFocus?.(false)
  }, [selected, onFocus])
  // The column sliding back; the others stay hidden until it is almost home, so columns never cross.
  const [returning, setReturning] = useState<number | null>(null)
  const barRefs = useRef<(HTMLButtonElement | null)[]>([])
  const scrollRef = useRef<HTMLDivElement>(null)
  // Focused: trim the day so the shift starts at 12.5% of the height and ends at 87.5%.
  const sel = selected === null ? null : shifts[selected]
  const span = sel ? (sel.end - sel.start) / 0.75 : DAY_END - DAY_START
  const w0 = sel ? sel.start - 0.125 * span : DAY_START
  const w1 = w0 + span
  const [colWidth, setColWidth] = useState(0)
  // Focused, the avatar and line sit against the axis (inside 8px of padding) instead of centered in the old column.
  const detailShift = -(colWidth / 2 - 30)

  useEffect(() => {
    if (returning === null) return
    const id = window.setTimeout(() => setReturning(null), 260)
    return () => window.clearTimeout(id)
  }, [returning])

  // A different day or location is a different set of columns: drop the focus.
  const key = shifts.map((s) => `${s.who}${s.start}`).join()
  useEffect(() => setSelected(null), [key])

  function toggle(i: number) {
    if (returning !== null) return
    if (selected === i) {
      if (offsets[i]) setReturning(i)
      return setSelected(null)
    }
    // Slide to the left edge of what's on screen, wherever the chart is scrolled, so the column travels in a straight
    // line. The chart stays put and locks while someone is focused.
    const left = scrollRef.current?.scrollLeft ?? 0
    const first = barRefs.current[0]?.offsetLeft ?? 0
    setOffsets(barRefs.current.map((el) => left + first - (el?.offsetLeft ?? 0)))
    setColWidth(barRefs.current[0]?.offsetWidth ?? 0)
    setSelected(i)
  }

  const elapsed = (sh: TimelineShift) => Math.min(1, Math.max(0, (now - sh.start) / (sh.end - sh.start)))
  const tappable = (i: number) => !((selected !== null && selected !== i) || returning !== null)

  // Bars are opaque so the closed-hours hash never shows through. On the clock: the role's color (or schedule blue with
  // role colors off); otherwise a pale mix of it with the page (or grey). Open shifts stay grey.
  // A shift that's over goes grey either way, like an open one: role color is for who's on now or still to come.
  const isDone = (sh: TimelineShift) => !sh.open && now >= sh.end
  const solid = (sh: TimelineShift) => (sh.open || isDone(sh) ? SECONDARY : roleColors ? roleColor(sh.role) : BRAND)
  const fill = (sh: TimelineShift) =>
    isOnClock(sh, now)
      ? solid(sh)
      : sh.open
        ? `color-mix(in srgb, ${SECONDARY} 30%, ${PAGE})`
        : roleColors && !isDone(sh)
          ? `color-mix(in srgb, ${roleColor(sh.role)} 40%, ${PAGE})`
          : OFF_CLOCK
  const markerColor = (sh: TimelineShift) => (now >= sh.start ? solid(sh) : fill(sh))
  const textColor = (sh: TimelineShift) => (isOnClock(sh, now) ? solid(sh) : SECONDARY)

  const stateFor = (i: number) =>
    selected === null
      ? { x: 0, opacity: returning === null || returning === i ? 1 : 0 }
      : selected === i
        ? { x: offsets[i] ?? 0, opacity: 1 }
        : { x: 0, opacity: 0 }
  const transition = {
    x: { type: "spring" as const, ...SPRING_FAST.smooth },
    opacity: { duration: DURATION.fast, ease: EASE.apple },
  }
  // Re-sorting the shifts slides each column (and its avatar) to its new place.
  const withReorder = { ...transition, layout: { type: "spring" as const, ...SPRING_FAST.smooth } }

  return (
    <div
      ref={scrollRef}
      // Focused, a tap anywhere else in the chart goes back to the whole day. The focused column toggles itself (its own
      // click), and the other columns ignore taps while one is focused, so their taps land here.
      onClick={(e) => {
        if (selected !== null && !(e.target as Element).closest("[aria-pressed='true']")) toggle(selected)
      }}
      className="-mx-4 h-full [container-type:inline-size] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      style={{ overflowX: selected === null ? "auto" : "hidden", overflowY: "hidden" }}
    >
      <div className="flex h-full flex-col gap-2 pr-10 pl-4" style={{ minWidth: 56 + AXIS_W + shifts.length * MIN_COL + (shifts.length - 1) * COL_GAP }}>
        <div className="flex gap-2 pl-11 [overflow-x:clip]">
          {shifts.map((sh, i) => (
            <motion.div
              key={`${sh.who}-${sh.start}`}
              layout="position"
              className="flex min-w-11 flex-1 cursor-pointer justify-center"
              style={{ pointerEvents: tappable(i) ? "auto" : "none" }}
              onClick={() => toggle(i)}
              animate={stateFor(i)}
              transition={withReorder}
            >
              <motion.div className="relative" initial={false} animate={{ x: selected === i ? detailShift : 0 }} transition={{ type: "spring", ...SPRING_FAST.smooth }}>
                <ScrollAvatar sh={sh} scroller={scrollRef} active={selected === null} />
                <motion.span
                  aria-hidden={selected !== i}
                  className={`pointer-events-none absolute top-1/2 left-full ml-2 flex -translate-y-1/2 flex-col items-start gap-1 whitespace-nowrap font-[590] text-(--db-label-vibrant-primary) ${BODY}`}
                  initial={false}
                  animate={
                    selected === i
                      ? { opacity: 1, filter: "blur(0px)", transition: { duration: DURATION.normal, ease: EASE.apple, delay: 0.15 } }
                      : { opacity: 0, filter: "blur(6px)", transition: { duration: DURATION.fast, ease: EASE.apple } }
                  }
                >
                  {sh.who}
                  <span className="rounded-full px-[6px] py-px type-label-small" style={roleColors ? { background: roleTint(sh.role), color: roleInk(sh.role) } : { background: BRAND_TINT, color: BRAND_INK }}>
                    {sh.role}
                  </span>
                </motion.span>
              </motion.div>
            </motion.div>
          ))}
        </div>
        <div className="relative min-h-64 flex-1" style={{ overflowY: "clip" }}>
          <motion.div
            className="absolute inset-x-0 inset-y-2.5"
            style={{ "--w0": DAY_START, "--w1": DAY_END } as React.CSSProperties}
            animate={{ "--w0": w0, "--w1": w1 } as TargetAndTransition}
            transition={{ type: "spring", ...SPRING_FAST.smooth }}
          >
            {/* Closed hours: a hash before the store opens and after it closes. */}
            <div aria-hidden className="pointer-events-none absolute -right-10 left-0 top-0 opacity-50" style={{ height: `max(0px, ${pct(storeHours.open)})`, background: HASH }} />
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 left-0 bottom-0 opacity-50"
              style={{ height: `max(0px, calc(100% - ${pct(storeHours.close)}))`, background: HASH }}
            />
            {/* Pinned axis column: the fade, with the hour labels on top so nothing paints over them. */}
            <div aria-hidden className="pointer-events-none sticky left-0 z-10 -ml-4 h-full w-[60px]" style={{ background: AXIS_FADE }}>
              <motion.div className="absolute inset-0" initial={false} animate={{ opacity: selected === null ? 1 : 0 }} transition={{ duration: DURATION.fast, ease: EASE.apple }}>
                {hours.map((h) => (
                  <span key={h} className={`absolute left-4 flex h-5 -translate-y-1/2 items-center ${BODY_SMALL}`} style={{ top: pct(h), color: SECONDARY }}>
                    {hourLabel(h)}
                  </span>
                ))}
                {[
                  { label: "Opens", Icon: IconDoorEnter, at: storeHours.open },
                  { label: "Closes", Icon: IconDoorExit, at: storeHours.close },
                ].map(({ label, Icon, at }) => (
                  <span key={label} role="img" aria-label={`${label} ${hourLabel(at)}`} className="absolute left-4 -translate-y-1/2" style={{ top: pct(at), color: SECONDARY }}>
                    <Icon size={20} stroke={1.75} aria-hidden />
                  </span>
                ))}
              </motion.div>
            </div>
            {hours.map((h) => (
              <div key={h} className="absolute -right-10 left-0 flex h-5 -translate-y-1/2 items-center" style={{ top: pct(h) }}>
                <div className="w-11 shrink-0" />
                <div className="h-px flex-1" style={{ background: HAIRLINE }} />
              </div>
            ))}
            {/* Focused: each event's time sits in the axis column, level with its marker. */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 -left-4 -right-10 z-10">
              <div className="sticky left-0 h-full w-[100cqw]">
                {shifts.map((sh, i) => {
                  const events = [
                    { t: sh.start, top: pct(sh.start) },
                    ...takenBreaks(sh, now).flatMap((br) => [
                      { t: br.start, top: pct(br.start) },
                      ...(br.over ? [{ t: br.end, top: `max(${pct(br.end)}, ${pct(br.start)} + 28px)` }] : []),
                    ]),
                    { t: sh.end, top: pct(sh.end) },
                  ]
                  return events.map((ev) => (
                    <motion.span
                      key={`${sh.who}-${sh.start}-${ev.t}`}
                      aria-hidden={selected !== i}
                      className={`absolute left-4 flex w-8 -translate-y-1/2 justify-start whitespace-nowrap text-(--db-label-vibrant-primary) ${BODY_SMALL}`}
                      style={{ top: ev.top }}
                      initial={false}
                      animate={
                        selected === i
                          ? { opacity: 1, transition: { duration: DURATION.normal, ease: EASE.apple, delay: 0.2 } }
                          : { opacity: 0, transition: { duration: DURATION.fast, ease: EASE.apple } }
                      }
                    >
                      {hourLabel(ev.t)}
                    </motion.span>
                  ))
                })}
              </div>
            </div>
            {/* Right-edge fade, pinned to the visible area. */}
            <div aria-hidden className="pointer-events-none absolute inset-y-0 -left-4 -right-10 z-10">
              <div className="sticky left-0 h-full w-[100cqw]">
                <div className="absolute inset-y-0 right-0 w-10" style={{ background: EDGE_FADE }} />
              </div>
            </div>
            {/* Now: pinned to the screen. The line sits behind the shifts; the time and the dot stay on top. */}
            {showNow && (
              <>
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute -left-4 -right-10 z-[4] h-0"
                  style={{ top: pct(now) }}
                  initial={false}
                  animate={{ opacity: blocks ? 0 : 1 }}
                  transition={{ duration: DURATION.fast, ease: EASE.apple }}
                >
                  <div className="sticky left-0 h-0 w-[100cqw]">
                    <div className="absolute top-0 right-4 left-14 h-0.5 -translate-y-1/2" style={{ background: NOW_RED }} />
                  </div>
                </motion.div>
                {/* Blocks: a selection around the half hour we're in, over the shifts, sliding down as the clock moves on. */}
                <motion.div
                  aria-hidden
                  className="pointer-events-none absolute -left-4 -right-10 z-30 transition-[top] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ top: `calc(${pct(Math.floor(now / SLOT) * SLOT)} - 2px)`, height: `calc(${SLOT} / (var(--w1) - var(--w0)) * 100% + 4px)` }}
                  initial={false}
                  animate={{ opacity: blocks ? 1 : 0, scale: blocks ? 1 : 0.98 }}
                  transition={{ duration: DURATION.fast, ease: EASE.apple }}
                >
                  <div className="sticky left-0 h-full w-[100cqw]">
                    <Squircle cornerRadius={8} className="absolute inset-y-0 right-3 left-14 rounded-[8px] inset-ring-2" style={{ "--tw-inset-ring-color": NOW_RED } as React.CSSProperties} />
                  </div>
                </motion.div>
                <div aria-hidden className="pointer-events-none absolute -left-4 -right-10 z-30 h-0" style={{ top: pct(now) }}>
                  <div className="sticky left-0 h-0 w-[100cqw]">
                    <motion.div
                      className="absolute top-0 right-4 size-2.5 -translate-y-1/2 rounded-full"
                      style={{ background: NOW_RED }}
                      initial={false}
                      animate={{ opacity: blocks ? 0 : 1 }}
                      transition={{ duration: DURATION.fast, ease: EASE.apple }}
                    />
                    <span className={`absolute top-0 left-3 -translate-y-1/2 rounded px-1 whitespace-nowrap ${BODY_SMALL}`} style={{ background: PAGE, color: NOW_RED }}>
                      {hourLabel(now)}
                    </span>
                  </div>
                </div>
              </>
            )}
            <div className="absolute inset-y-0 right-0 left-11 z-[5] flex gap-2 [overflow-x:clip]">
              {shifts.map((sh, i) => (
                <motion.button
                  key={`${sh.who}-${sh.start}`}
                  layout="position"
                  ref={(el) => {
                    barRefs.current[i] = el
                  }}
                  type="button"
                  aria-label={`${sh.who}, ${sh.role}, ${hourLabel(sh.start)} to ${hourLabel(sh.end)}`}
                  aria-pressed={selected === i}
                  onClick={() => toggle(i)}
                  className="relative flex min-w-11 flex-1 items-start justify-center"
                  style={{ pointerEvents: tappable(i) ? "auto" : "none" }}
                  animate={stateFor(i)}
                  transition={withReorder}
                >
                  {/* Focused: a soft pill behind the column, the avatar plus 8px each side. */}
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-y-0 left-0 w-[60px]"
                    initial={false}
                    animate={{ opacity: selected === i ? 1 : 0 }}
                    transition={{ duration: DURATION.normal, ease: EASE.apple }}
                  >
                    <Squircle as="span" cornerRadius={8} className="block size-full rounded-[8px] bg-(--db-fill-tertiary)" />
                  </motion.span>
                  {/* Blocks: the half hours outside this shift, faint. */}
                  <motion.span
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    initial={false}
                    animate={{ opacity: blocks && selected !== i ? 1 : 0 }}
                    transition={{ duration: DURATION.normal, ease: EASE.apple }}
                  >
                    {SLOTS.filter((t) => t < sh.start || t >= sh.end).map((t) => (
                      <span key={t} className="absolute inset-x-0 rounded-[4px]" style={{ ...slotOnDay(t), background: EMPTY_SLOT }} />
                    ))}
                  </motion.span>
                  <motion.span
                    className="absolute inset-x-0 flex justify-center"
                    style={{ top: pct(sh.start), height: `calc(${sh.end - sh.start} / (var(--w1) - var(--w0)) * 100%)` }}
                    initial={false}
                    animate={{ x: selected === i ? detailShift : 0 }}
                    transition={{ type: "spring", ...SPRING_FAST.smooth }}
                  >
                    {[
                      { at: "bottom-full mb-1", t: sh.start },
                      { at: "top-full mt-1", t: sh.end },
                    ].map(({ at, t }) => (
                      <motion.span
                        key={at}
                        aria-hidden
                        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 whitespace-nowrap ${at} ${BODY_SMALL}`}
                        style={{ color: textColor(sh) }}
                        initial={false}
                        animate={{ opacity: selected === null ? 1 : 0 }}
                        transition={{ duration: DURATION.fast, ease: EASE.apple }}
                      >
                        {hourLabel(t)}
                      </motion.span>
                    ))}
                    {/* The bar thins to a line when focused. */}
                    <motion.span
                      className={cn("relative block h-full overflow-hidden transition-colors duration-200", !blocks && "rounded-[8px]")}
                      style={{ maxWidth: BAR_MAX_W, background: blocks ? "transparent" : fill(sh), ...(blocks ? {} : breakMask(sh, takenBreaks(sh, now))), "--gap": "0px" } as React.CSSProperties}
                      initial={false}
                      animate={{ width: selected === i ? 4 : "100%", "--gap": selected === i ? "4px" : "0px" } as TargetAndTransition}
                      transition={{ type: "spring", ...SPRING_FAST.smooth }}
                    >
                      {/* Focused: full color for the time worked so far, the pale version for the rest. */}
                      <motion.span
                        aria-hidden
                        className="absolute inset-0"
                        style={{ background: `linear-gradient(to bottom, ${solid(sh)} ${elapsed(sh) * 100}%, ${fill(sh)} ${elapsed(sh) * 100}%)` }}
                        initial={false}
                        animate={{ opacity: selected === i && !blocks ? 1 : 0 }}
                        transition={{ duration: DURATION.normal, ease: EASE.apple }}
                      />
                      {/* Blocks: one per half hour of the shift. Breaks go pale; focused, the half hours already worked fill in. */}
                      <motion.span
                        aria-hidden
                        className="absolute inset-0"
                        initial={false}
                        animate={{ opacity: blocks ? 1 : 0 }}
                        transition={{ duration: DURATION.normal, ease: EASE.apple }}
                      >
                        {SLOTS.filter((t) => t >= sh.start && t < sh.end).map((t) => {
                          const len = sh.end - sh.start
                          // Breaks only stand out on a shift under way; elsewhere the bar is pale already.
                          const onBreak = isOnClock(sh, now) && takenBreaks(sh, now).some((br) => t < br.end && t + SLOT > br.start)
                          const bg = onBreak ? `color-mix(in srgb, ${solid(sh)} 40%, ${PAGE})` : selected === i && t < now ? solid(sh) : fill(sh)
                          return (
                            <span
                              key={t}
                              className="absolute inset-x-0 rounded-[4px] transition-colors duration-200"
                              style={{ top: `calc(${((t - sh.start) / len) * 100}% + 1px)`, height: `calc(${(SLOT / len) * 100}% - 2px)`, background: bg }}
                            />
                          )
                        })}
                      </motion.span>
                      {!blocks && (
                        <>
                          <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: BAR_SHADE }} />
                          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[8px] mix-blend-overlay" style={{ boxShadow: BAR_STROKE }} />
                        </>
                      )}
                    </motion.span>
                    <TimelineMarker icon={IconLogin} visible={selected === i} color={markerColor(sh)} label={sh.open ? "Starts" : now >= sh.start ? "Clocked in" : "Starts"} />
                    {takenBreaks(sh, now).map((br) => (
                      <Fragment key={br.start}>
                        <TimelineMarker
                          icon={IconPlayerPause}
                          visible={selected === i}
                          color={markerColor(sh)}
                          label="Break started"
                          top={`${((br.start - sh.start) / (sh.end - sh.start)) * 100}%`}
                        />
                        {br.over && (
                          <TimelineMarker
                            icon={IconPlayerPlay}
                            visible={selected === i}
                            color={markerColor(sh)}
                            label="Break ended"
                            top={`max(${((br.end - sh.start) / (sh.end - sh.start)) * 100}%, calc(${((br.start - sh.start) / (sh.end - sh.start)) * 100}% + 28px))`}
                          />
                        )}
                      </Fragment>
                    ))}
                    <TimelineMarker icon={IconLogout} visible={selected === i} color={markerColor(sh)} label={sh.open ? "Ends" : now >= sh.end ? "Clocked out" : "Ends"} top="100%" />
                  </motion.span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
