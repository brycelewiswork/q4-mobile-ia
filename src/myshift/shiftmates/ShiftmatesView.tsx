import { useEffect, useState } from "react"
import { Avatar as HashAvatar } from "@/components/ios/Avatar"
import { useResetState } from "@/store/useResetStore"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { IconX } from "@tabler/icons-react"
import { SPRING } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { ShiftmatesPerson, ShiftmatesViewState } from "../types"
import { FG, MaterialCard, SMOOTH, TYPE } from "../ui"
import { pack, type Options, type Strategy } from "./CirclePacking"
import { ShiftmateMenuButton } from "./ShiftmateMenuButton"

/** Swift `ShiftmatesViewState.others`: the people around the employee in the picture, the ones on the clock first. */
const othersOf = (s: ShiftmatesViewState) => [...s.onTheClock, ...s.later]
const isEmpty = (s: ShiftmatesViewState) => s.onTheClock.length === 0 && s.later.length === 0

/** VStack(spacing: 24). */
const SPACING = 24

/**
 * The people the employee works with on a day: a picture of them around the employee, then the employee, who is on
 * the clock, and who comes in later, each with their role and hours. Port of `ShiftmatesView.swift`.
 */
export function ShiftmatesView({ state }: { state: ShiftmatesViewState }) {
  // Swift keeps this in `@AppStorage("shiftmates.introDismissed")`; the prototype doesn't save it, so a reload brings
  // the intro back like everything else.
  const [isIntroDismissed, setIntroDismissed] = useResetState(() => false)
  const dismissIntro = () => setIntroDismissed(true)

  return (
    <div className="flex flex-col" style={{ gap: SPACING }}>
      <ShiftmatesHeader you={state.you} others={othersOf(state)} />

      <AnimatePresence initial={false}>
        {!isIntroDismissed && (
          <motion.div
            key="intro"
            className="overflow-hidden"
            // `.transition(.opacity.combined(with: .scale(scale: 0.95)))`, and the rows below close the space it leaves.
            exit={{ opacity: 0, scale: 0.95, height: 0, marginBottom: -SPACING }}
            transition={{ duration: 0.5, ease: SMOOTH }}
          >
            <Intro onDismiss={dismissIntro} />
          </motion.div>
        )}
      </AnimatePresence>

      {state.you && <Section title="You" people={[state.you]} canMessage={false} />}
      {state.onTheClock.length > 0 && <Section title="On the clock" count={state.onTheClock.length} people={state.onTheClock} canMessage={state.canMessage} />}
      {state.later.length > 0 && <Section title="Later" count={state.later.length} people={state.later} canMessage={state.canMessage} />}
      {isEmpty(state) && <p className={cn(TYPE.body1, FG.secondary, "text-center")}>No one else is working during your shift.</p>}
    </div>
  )
}

function Intro({ onDismiss }: { onDismiss: () => void }) {
  return (
    <MaterialCard className="flex items-start gap-3 p-4">
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className={cn(TYPE.body1Bold, FG.primary)}>See who you're working with</p>
        <p className={cn(TYPE.body2, FG.secondary)}>Check in with who's on the clock for today before you arrive.</p>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        // A 28pt circle, with the hit area padded out to 44.
        className={cn("relative flex size-7 shrink-0 items-center justify-center rounded-full bg-(--db-fill-tertiary) transition-opacity active:opacity-70", FG.secondary, "before:absolute before:-inset-2 before:content-['']")}
      >
        <IconX size={12} stroke={3} />
      </button>
    </MaterialCard>
  )
}

function Section({ title, count, people, canMessage }: { title: string; count?: number; people: ShiftmatesPerson[]; canMessage: boolean }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className={cn(TYPE.heading2, "flex gap-1.5 px-4")}>
        <span className={FG.primary}>{title}</span>
        {count !== undefined && <span className={cn(FG.tertiary, "tabular-nums")}>{count}</span>}
      </h2>
      <MaterialCard className="overflow-hidden">
        {people.map((person, index) => (
          <ShiftmateMenuButton key={person.id} person={person} canMessage={canMessage}>
            <ShiftmateCell person={person} showsSeparator={index > 0} />
          </ShiftmateMenuButton>
        ))}
      </MaterialCard>
    </section>
  )
}

/** One person: their avatar, name and role, and their hours on the right. */
function ShiftmateCell({ person, showsSeparator }: { person: ShiftmatesPerson; showsSeparator: boolean }) {
  return (
    <div className="flex items-center gap-3 px-4">
      <Avatar person={person} />
      <div className="relative flex min-w-0 flex-1 items-center gap-2 py-3">
        {showsSeparator && <div className="absolute inset-x-0 top-0 h-px bg-(--db-divider-non-opaque)" />}
        <div className="flex min-w-0 flex-1 flex-col">
          <span className={cn(TYPE.body1Bold, FG.primary, "truncate")}>{person.name}</span>
          {person.role && <span className={cn(TYPE.body2, FG.secondary, "truncate")}>{person.role}</span>}
        </div>
        <div className={cn(TYPE.body2, "flex shrink-0 flex-col items-end")}>
          {person.start && <span className={FG.primary}>{person.start}</span>}
          {person.end && <span className={FG.secondary}>{person.end}</span>}
        </div>
      </div>
    </div>
  )
}

// MARK: - Avatar

/** Designbase `Avatar(size: .large)`: 48pt. */
const AVATAR = 48
/**
 * `AvatarColorSet.standard` in light mode, which the Swift forces on every avatar here (its dark tokens leave the
 * initials white on white): `feedbackAccentSurface` (purple50), `actionBrand` (purple600), a 2pt `surface` (white)
 * border. Literal, since inside the always-dark page the `--db-*` tokens resolve to dark.
 */
const AVATAR_COLORS = { surface: "#DBD3FC", text: "#731FE2", border: "#FFFFFF" }

/** Up to two initials, from the first and last name, as `AvatarData.displayName()`. */
const initials = (name: string) =>
  name
    .trim()
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

function Avatar({ person }: { person: ShiftmatesPerson }) {
  const [failed, setFailed] = useState(false)
  const showsPhoto = person.avatarURL && !failed
  // Teammates without a photo get the app's hashed avatar, the same face they have on every other screen.
  if (!showsPhoto) return <HashAvatar name={person.name} size={AVATAR} label="" />
  return (
    <span
      className="relative flex shrink-0 items-center justify-center overflow-hidden rounded-full"
      style={{ width: AVATAR, height: AVATAR, background: showsPhoto ? undefined : AVATAR_COLORS.surface }}
    >
      {showsPhoto ? (
        <img src={person.avatarURL} alt="" draggable={false} onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <span className={cn(TYPE.heading2, "tracking-normal")} style={{ color: AVATAR_COLORS.text }}>
          {initials(person.name)}
        </span>
      )}
      <span aria-hidden className="absolute inset-0 rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${AVATAR_COLORS.border}` }} />
    </span>
  )
}

// MARK: - Header

type Spot = { x: number; y: number; diameter: number }

/** How the avatars are packed. `honeycomb` is all the same size in nested rows; the rest are `CirclePacking` strategies. */
type HeaderStyle = "honeycomb" | Strategy

const MAX_PEOPLE = 8
/** The space between two avatars. */
const GAP = 8
/** How long to wait between one avatar and the next. */
const STAGGER = 0.045
/** The wait before the avatars come in: at least long enough for the page to settle, at most this even when photos are slow. */
const SHORTEST_WAIT = 300
const LONGEST_WAIT = 1800
/** The largest avatar a packing can give anyone, so one or two people aren't huge. */
const LARGEST_DIAMETER = 72
/** How wide the packing's circle can be. */
const PACKING_DIAMETER = 176

/** The style that looks best for each number of people. */
function styleFor(count: number): HeaderStyle {
  if (count <= 4) return "frontChain"
  if (count === 7) return "honeycomb"
  return "concentricRings"
}

/** Rows of equal circles, nested like a honeycomb. */
function honeycomb(count: number): { spots: Spot[]; height: number } {
  // Fewer people can be larger.
  const diameter = count <= 3 ? 60 : count <= 5 ? 52 : 48
  const rows = count <= 3 ? [Math.max(count, 1)] : count === 4 ? [2, 2] : count === 5 ? [2, 3] : count === 6 ? [3, 3] : count === 7 ? [2, 3, 2] : [3, 2, 3]
  const step = diameter + GAP
  // Rows sit closer than the step, so each circle nests between two above it.
  const rowStep = (step * Math.sqrt(3)) / 2
  // Two rows of the same length shift apart by half a step, so they nest too.
  const nests = rows.length === 2 && rows[0] === rows[1]

  const centers: { x: number; y: number }[] = []
  rows.forEach((length, row) => {
    const rowY = (row - (rows.length - 1) / 2) * rowStep
    const shift = nests ? (row === 0 ? -step / 4 : step / 4) : 0
    for (let column = 0; column < length; column++) centers.push({ x: (column - (length - 1) / 2) * step + shift, y: rowY })
  })
  // The middle first, and left before right when two are as central.
  centers.sort((a, b) => {
    const l = Math.hypot(a.x, a.y)
    const r = Math.hypot(b.x, b.y)
    return Math.abs(l - r) > 0.5 ? l - r : a.x - b.x
  })
  const height = (rows.length - 1) * rowStep + diameter + 24
  return { spots: centers.map((c) => ({ ...c, diameter })), height }
}

/** Falling sizes packed into a circle, scaled so the largest stays within its limit. */
function packed(count: number, strategy: Strategy): { spots: Spot[]; height: number } {
  // Two people read as a pair, so the second is closer to the first's size.
  const options: Partial<Options> = count === 2 ? { dropoff: 0.8 } : {}
  const circles = pack(count, strategy, options)
  const largest = Math.max(0, ...circles.map((c) => c.radius))
  if (!(largest > 0)) return { spots: [], height: 0 }
  // The packing is in a circle of radius 1; this is points per unit.
  const scale = Math.min(PACKING_DIAMETER / 2, LARGEST_DIAMETER / (2 * largest))
  const spots = circles.map((c) => ({ x: c.centerX * scale, y: c.centerY * scale, diameter: c.radius * 2 * scale }))
  const top = Math.min(...spots.map((s) => s.y - s.diameter / 2))
  const bottom = Math.max(...spots.map((s) => s.y + s.diameter / 2))
  // Tall enough for the cluster either side of the middle, since it is drawn around it.
  return { spots, height: 2 * Math.max(-top, bottom) + 24 }
}

function arrangement(count: number, style: HeaderStyle) {
  return style === "honeycomb" ? honeycomb(count) : packed(count, style)
}

/** Loads the photos so each avatar comes in with its photo rather than its initials. Settles when they're done or failed. */
const preload = (url: string) =>
  new Promise<void>((resolve) => {
    const img = new Image()
    img.onload = img.onerror = () => resolve()
    img.src = url
  })

/**
 * The employee and up to seven of the people they work with, packed together with the employee in the most prominent
 * spot. Once their photos have loaded, each one grows and fades in with a light bounce, from the employee outward.
 */
function ShiftmatesHeader({ you, others, style }: { you?: ShiftmatesPerson; others: ShiftmatesPerson[]; /** Omit to pick the style that suits the number of people. */ style?: HeaderStyle }) {
  const reduce = useReducedMotion()
  const [isShown, setShown] = useState(false)

  // The employee first, so they get the most central spot.
  const people = [...(you ? [you] : []), ...others].slice(0, MAX_PEOPLE)
  const { spots, height } = arrangement(people.length, style ?? styleFor(people.length))
  const urls = people.flatMap((p) => (p.avatarURL ? [p.avatarURL] : [])).join("\n")

  useEffect(() => {
    if (reduce) {
      setShown(true)
      return
    }
    let cancelled = false
    const started = performance.now()
    const photos = Promise.all(urls ? urls.split("\n").map(preload) : [])
    // Whichever finishes first: the photos, or the longest wait. Then at least the shortest wait.
    Promise.race([photos, new Promise((r) => setTimeout(r, LONGEST_WAIT))])
      .then(() => new Promise((r) => setTimeout(r, Math.max(0, SHORTEST_WAIT - (performance.now() - started)))))
      .then(() => !cancelled && setShown(true))
    return () => {
      cancelled = true
    }
  }, [urls, reduce])

  return (
    <div aria-hidden className="relative w-full" style={{ height }}>
      {people.map((person, index) => {
        const spot = spots[index]
        if (!spot) return null
        // Drawn larger from the 48pt avatar, since there are no sizes in between: scaled from its own middle.
        const k = spot.diameter / AVATAR
        return (
          <motion.div
            key={person.id}
            className="absolute"
            style={{ left: `calc(50% + ${spot.x - AVATAR / 2}px)`, top: `calc(50% + ${spot.y - AVATAR / 2}px)` }}
            initial={{ scale: k * 0.6, opacity: 0 }}
            animate={isShown ? { scale: k, opacity: 1 } : { scale: k * 0.6, opacity: 0 }}
            // `.spring(response: 0.45, dampingFraction: 0.72)`: SPRING.smooth is response 0.44, damping 0.71.
            transition={reduce ? { duration: 0 } : { type: "spring", ...SPRING.smooth, delay: index * STAGGER }}
          >
            <Avatar person={person} />
          </motion.div>
        )
      })}
    </div>
  )
}
