import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { Squircle } from "@/components/squircle"
import { useUserTypeStore } from "@/store/useUserTypeStore"
import { useResetState } from "@/store/useResetStore"
import { AnimatePresence, animate, motion, useMotionValue, useTransform, type PanInfo } from "motion/react"
import { IconAwardFilled, IconBriefcaseFilled, IconCalendarFilled, IconCheck, IconClockFilled, IconListCheck, IconReceiptFilled, IconPlayerStopFilled, IconX, type Icon } from "@tabler/icons-react"
import { Carousel } from "@/components/ios/Carousel"
import { createPortal } from "react-dom"
import { ChatComposer } from "@/components/ios/InboxChat"
import { FullPageHeader } from "@/components/ios/FullPage"
import { useChatKeyboard } from "@/components/ios/useChatKeyboard"
import { IosGlass } from "@/components/ios/IosGlass"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { shortLocationName, type Location, type RequestItem } from "@/data/locations"
import { employeeNotes } from "@/data/notifications"
import { ASSISTANT_IDEAS, MULTI_ASSISTANT_IDEAS, ideaTargetId } from "@/data/ideas"
import { useAssistantStore } from "@/store/useAssistantStore"
import { notesFor, requestCategory, requestCopy, type InboxCategory, type InboxTarget, type NoteIcon } from "@/data/inbox"
import { requestsFor, useRequestsStore } from "@/store/useRequestsStore"
import { useInboxViewStore, type InboxDensity, type InboxLines, type InboxProperty } from "@/store/useInboxViewStore"
import { Avatar as NameAvatar } from "@/components/ios/Avatar"
import { useInboxAgentStore, type InboxAgent } from "@/store/useInboxAgentStore"

/** A single-color SVG painted through its alpha, so it takes any color. */
function MaskIcon({ src, size, color }: { src: string; size: number; color: string }) {
  return (
    <span
      aria-hidden
      className="block shrink-0"
      style={{ width: size, height: size, backgroundColor: color, maskImage: `url(${src})`, WebkitMaskImage: `url(${src})`, maskSize: "contain", WebkitMaskSize: "contain", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat", maskPosition: "center", WebkitMaskPosition: "center" }}
    />
  )
}

const CHIPS: { id: InboxCategory; label: string; icon: (color: string) => ReactNode }[] = [
  { id: "assistant", label: "Assistant", icon: (c) => <MaskIcon src="/phone/tab-assistant-fill.svg" size={16} color={c} /> },
  { id: "scheduling", label: "Scheduling", icon: (c) => <IconCalendarFilled size={16} color={c} /> },
  { id: "payroll", label: "Payroll", icon: (c) => <IconReceiptFilled size={16} color={c} /> },
  { id: "hiring", label: "Hiring", icon: (c) => <IconBriefcaseFilled size={16} color={c} /> },
]

/** Filter: three lines, each shorter than the one above (iOS Mail's filter glyph), on the 24pt grid at a 2 stroke. */
function FilterLines() {
  return (
    <svg aria-hidden width={24} height={24} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
      <path d="M4 6h16" />
      <path d="M7 12h10" />
      <path d="M10 18h4" />
    </svg>
  )
}

/**
 * Category tabs, after q4-needs-review's tabs: no backing, labels sit on the page in secondary gray. The selected one
 * sits on a glass pill that slides between them. 36pt tall, with the hit area padded to 44.
 */
function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={cn(
        "relative flex h-9 shrink-0 items-center gap-1 rounded-full px-3 text-control transition-colors duration-200 after:absolute after:inset-x-0 after:-inset-y-1 after:content-['']",
        active ? "font-bold text-(--ios-label)" : "font-semibold text-(--ios-label-secondary) active:opacity-60",
      )}
    >
      {active && (
        <motion.span layoutId="inbox-chip" transition={{ type: "spring", ...SPRING_FAST.snappy }} className="absolute inset-0">
          {/* On the white page the glass alone is white on white: a soft shadow under it gives the pill its edge. A sibling, so the glass's backdrop isn't behind a filter. */}
          <span aria-hidden className="absolute inset-0 rounded-full shadow-md" />
          <IosGlass size="small" radius={999} className="size-full" />
        </motion.span>
      )}
      <span className="relative flex items-center gap-1">{children}</span>
    </button>
  )
}

/**
 * Figma's InboxList variants (406:41547):
 * - request: bold name running into the sentence, "location • details" under it, decline / approve buttons.
 * - unread: bold line, a purple dot past the button. - attention: the line in red. - read: the line in secondary gray.
 */
type Variant = "request" | "unread" | "attention" | "read"

/** A system notification's avatar icon (pay uses the payroll glyph). */
const NOTE_ICON: Record<Exclude<NoteIcon, "pay">, Icon> = { calendar: IconCalendarFilled, clock: IconClockFilled, tasks: IconListCheck, briefcase: IconBriefcaseFilled, award: IconAwardFilled }

/** The glyph for a notification with no icon of its own; the Assistant and payroll have theirs. */
const CATEGORY_ICON: Partial<Record<InboxCategory, Icon>> = { scheduling: IconCalendarFilled, hiring: IconBriefcaseFilled }

type Row = {
  id: string
  icon?: NoteIcon
  category: InboxCategory
  variant: Variant
  name: string
  initials?: string
  text: string
  /** Request rows: what follows the location on the second line. */
  meta?: string
  location?: string
  time: string
  /** Needs the user: shows under For you. */
  open: boolean
  action?: { label: string; run: () => void }
  /** The assistant is doing the action: the step it's on, narrated on the second line, and Stop to call it off. */
  agent?: InboxAgent & { steps: string[]; doneText: string; stop: () => void }
  /** Request rows: the two icon buttons. */
  onDecide?: (d: "approved" | "declined") => void
  /** What tapping the row opens. */
  target: InboxTarget
  /** Minutes since it came in, for Newest. */
  age: number
  /** The location it's from, for the Location property. */
  place: string
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
/** "8m", "2h", "5:12 PM", "Yesterday", "Mon" → minutes ago (roughly: a clock time is today). */
function ageOf(t: string) {
  const m = t.match(/^(\d+)\s*(m|h)$/)
  if (m) return Number(m[1]) * (m[2] === "h" ? 60 : 1)
  if (/am|pm/i.test(t)) return 6 * 60
  if (/yesterday/i.test(t)) return 24 * 60
  const d = DAYS.indexOf(t.slice(0, 3))
  if (d >= 0) return ((new Date().getDay() - d + 7) % 7 || 7) * 24 * 60
  return Number.MAX_SAFE_INTEGER
}
/** Priority: going wrong first, then requests waiting on a decision, then unread, then the rest. */
const RANK: Record<Variant, number> = { attention: 0, request: 1, unread: 2, read: 3 }

/** What each chip is for, in a note under the chips that can be closed. */
const TIPS: Record<InboxCategory | "all", { title: string; body: string }> = {
  all: { title: "Inbox", body: "Requests from your team, payroll and hiring updates, and what the assistant has found, in one place." },
  assistant: { title: "Assistant", body: "Schedules it has drafted, problems it has spotted, like overtime risk, and recaps of last week." },
  scheduling: { title: "Scheduling", body: "Time-off, availability, shift swap and cover requests from your team." },
  payroll: { title: "Payroll", body: "Timesheet edits, missed clock-outs, overtime requests, and pay periods ready to submit." },
  hiring: { title: "Hiring", body: "New applicants and offer updates that are waiting on you." },
}

/**
 * Each density's avatar and row size. Default is the row as designed; Spacious is the earlier, roomier row; Dense keeps
 * the open-the-row tap target at 44pt.
 */
const DENSITY: Record<InboxDensity, { avatar: number; glyph: number; assistant: number; row: string; tap: string }> = {
  dense: { avatar: 32, glyph: 16, assistant: 17, row: "min-h-12 py-1", tap: "min-h-11" },
  default: { avatar: 40, glyph: 19, assistant: 21, row: "min-h-16 py-2", tap: "min-h-12" },
  spacious: { avatar: 56, glyph: 26, assistant: 30, row: "min-h-20 py-2", tap: "min-h-16" },
}

function Avatar({ row, density }: { row: Row; density: InboxDensity }) {
  // The shape says who it's from: a circle for a person (their own hashed avatar) or the Assistant, a rounded square
  // for a notification's icon (payroll, scheduling, hiring…).
  const d = DENSITY[density]
  if (row.initials) return <NameAvatar name={row.name} size={d.avatar} label="" />
  const pay = row.icon === "pay" || (!row.icon && row.category === "payroll")
  // A notification without its own icon takes its category's glyph.
  const Icon = row.icon && row.icon !== "pay" ? NOTE_ICON[row.icon] : row.icon ? null : CATEGORY_ICON[row.category]
  const tile = "flex shrink-0 items-center justify-center bg-gradient-to-b from-[#c7bafb] to-[#a385f8] text-white"
  if (Icon || pay) {
    const radius = d.avatar / 4
    return (
      <Squircle as="span" cornerRadius={radius} className={tile} style={{ width: d.avatar, height: d.avatar, borderRadius: radius }}>
        {Icon ? <Icon size={d.glyph} /> : <MaskIcon src="/phone/inbox-payroll.svg" size={d.glyph} color="#fff" />}
      </Squircle>
    )
  }
  return (
    <span className={cn(tile, "rounded-full")} style={{ width: d.avatar, height: d.avatar }}>
      <MaskIcon src="/phone/tab-assistant-fill.svg" size={d.assistant} color="#fff" />
    </span>
  )
}

/** The gray "•" between parts of a second line (Figma: 15pt extra-light). */
const Dot = () => <span className="shrink-0 text-[15px] font-extralight tracking-[-0.3px] text-(--ios-label-secondary)">•</span>

const CLAMP: Record<InboxLines, string> = { 1: "line-clamp-1", 2: "line-clamp-2", 3: "line-clamp-3" }

function Lines({ row, lines }: { row: Row; lines: InboxLines }) {
  if (row.variant === "request") {
    return (
      <>
        <p className={cn(CLAMP[Math.max(lines, 2) as InboxLines], "type-body-medium text-(--ios-label)")}>
          <span className="font-bold">{row.name}</span> {row.text}
        </p>
        <p className="flex items-baseline gap-[2px] whitespace-nowrap type-body-medium text-(--ios-label-secondary)">
          <span className="truncate">{row.location}</span>
          {row.meta && <><Dot /><span className="min-w-0 truncate">{row.meta}</span></>}
        </p>
      </>
    )
  }
  const line = {
    unread: "font-bold text-(--ios-label)",
    attention: "font-bold text-(--ios-danger)",
    read: "font-medium tracking-[-0.1px] text-(--ios-label-secondary)",
  }[row.variant]
  const agent = row.agent
  return (
    <>
      <p className={cn("truncate type-body-medium text-(--ios-label)", row.variant === "attention" ? "font-medium" : "font-bold")}>{row.name}</p>
      {agent ? (
        // While the assistant works, the second line narrates it: each step slides up into the next, then a check and what it did.
        <span className="relative block h-5 overflow-hidden type-body-medium" aria-live="polite">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={agent.done ? "done" : agent.step}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: DURATION.fast, ease: EASE.apple }}
              className="flex items-center gap-1 whitespace-nowrap font-medium text-(--ios-label-secondary)"
            >
              {agent.done ? <IconCheck size={15} stroke={2.5} className="shrink-0" /> : <MaskIcon src="/phone/tab-assistant.svg" size={14} color="currentColor" />}
              <span className="min-w-0 truncate">{agent.done ? agent.doneText : `${agent.steps[agent.step]}…`}</span>
            </motion.span>
          </AnimatePresence>
        </span>
      ) : lines === 1 ? (
        <p className="flex items-baseline gap-[2px] whitespace-nowrap type-body-medium">
          <span className={cn("min-w-0 truncate", line)}>{row.text}</span>
          <Dot />
          <span className="shrink-0 font-medium text-(--ios-label-secondary)">{row.time}</span>
        </p>
      ) : (
        // More than one line: the sentence wraps, and the time runs on after it.
        <p className={cn(CLAMP[lines], "type-body-medium")}>
          <span className={line}>{row.text}</span> <Dot /> <span className="font-medium text-(--ios-label-secondary)">{row.time}</span>
        </p>
      )}
    </>
  )
}

const CATEGORY_LABEL: Record<InboxCategory, string> = { assistant: "Assistant", scheduling: "Scheduling", payroll: "Payroll", hiring: "Hiring" }

/** The properties turned on in View Options, on a line under the sentence. Skips what the row already shows. */
function Properties({ row, properties }: { row: Row; properties: Record<InboxProperty, boolean> }) {
  const parts = [
    properties.location && row.variant !== "request" && row.place,
    properties.category && CATEGORY_LABEL[row.category],
    properties.time && row.variant === "request" && row.time,
  ].filter(Boolean) as string[]
  if (parts.length === 0) return null
  return (
    <p className="mt-px flex items-baseline gap-[2px] whitespace-nowrap type-body-small text-(--db-label-secondary)">
      {parts.map((p, i) => (
        <span key={p} className="flex min-w-0 items-baseline gap-[2px]">
          {i > 0 && <Dot />}
          <span className="truncate">{p}</span>
        </span>
      ))}
    </p>
  )
}

/** How far a row stays open to show Delete, and the swipe speed (px/s) that deletes it outright. */
const DELETE_W = 88
const FLICK = 900
const SNAP = { type: "spring", ...SPRING_FAST.smooth } as const

/**
 * Rows open and close their height instead of popping, so the list never jumps when one moves sections. Swipe one
 * left to delete it, as in Mail: a short swipe leaves Delete showing, a long swipe or a quick flick deletes it
 * outright. Tapping an open row closes it instead of opening the conversation.
 */
function InboxRow({ row, onOpen, onDelete }: { row: Row; onOpen: (t: InboxTarget) => void; onDelete: () => void }) {
  const photos = useInboxViewStore((v) => v.photos)
  const lines = useInboxViewStore((v) => v.lines)
  const density = useInboxViewStore((v) => v.density)
  const properties = useInboxViewStore((v) => v.properties)
  const x = useMotionValue(0)
  // The red layer behind grows with the swipe, never narrower than its button.
  const redW = useTransform(x, (v) => Math.max(0, -v))
  const box = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  // A swipe must not also count as a tap on the row under the finger.
  const dragged = useRef(false)
  const close = () => {
    setOpen(false)
    animate(x, 0, SNAP)
  }
  const remove = () => {
    const w = box.current?.offsetWidth ?? 400
    animate(x, -w, { duration: DURATION.fast, ease: EASE.decelerate }).then(onDelete)
  }
  const onDragEnd = (_: PointerEvent | MouseEvent | TouchEvent, info: PanInfo) => {
    const w = box.current?.offsetWidth ?? 400
    const at = info.offset.x + (open ? -DELETE_W : 0)
    if (at < -w * 0.55 || info.velocity.x < -FLICK) return remove()
    if (at < -DELETE_W / 2) {
      setOpen(true)
      animate(x, -DELETE_W, SNAP)
    } else close()
  }
  return (
    <motion.div
      layout="position"
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: DURATION.normal, ease: EASE.decelerate }}
      className="relative -mx-4 overflow-hidden"
      ref={box}
    >
      {/* Behind the row: Delete, pinned to the right edge, its red widening as the row slides away. */}
      <motion.div aria-hidden={!open} style={{ width: redW }} className="absolute inset-y-0 right-0 flex justify-end bg-(--ios-danger)">
        <button onClick={remove} tabIndex={open ? 0 : -1} className="flex h-full w-[88px] shrink-0 items-center justify-center type-title-small text-white">
          Delete
        </button>
      </motion.div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: -(box.current?.offsetWidth ?? 400), right: 0 }}
        // Past either end it gives a little, then less: no hard stop.
        dragElastic={{ left: 0.1, right: 0.05 }}
        dragMomentum={false}
        onPointerDown={() => (dragged.current = false)}
        onDragStart={() => (dragged.current = true)}
        onDragEnd={onDragEnd}
        style={{ x, touchAction: "pan-y" }}
        className="relative bg-(--db-bg-grouped-secondary)"
      >
        <div className={cn("flex items-center gap-3 pl-4 pr-3", DENSITY[density].row)}>
          {/* The avatar and text open the conversation; the buttons beside them act directly. */}
          <button onClick={() => (dragged.current ? undefined : open ? close() : onOpen(row.target))} aria-label={`Open ${row.target.kind === "note" ? row.target.note.title : row.target.kind === "request" ? row.target.request.title : ""} from ${row.name}`} className={cn("flex min-w-0 flex-1 items-center gap-3 text-left active:opacity-60", DENSITY[density].tap)}>
            {photos && <Avatar row={row} density={density} />}
            <div className="min-w-0 flex-1">
              <Lines row={row} lines={lines} />
              <Properties row={row} properties={properties} />
            </div>
          </button>
          <div className="flex shrink-0 items-center gap-2">
            {row.onDecide && (
              <>
                <button onClick={() => row.onDecide?.("declined")} aria-label={`Decline ${row.name}`} className="flex size-[34px] items-center justify-center rounded-full bg-(--ios-accent-soft) text-(--ios-accent-ink) active:opacity-60">
                  <IconX size={20} stroke={2} />
                </button>
                <button onClick={() => row.onDecide?.("approved")} aria-label={`Approve ${row.name}`} className="flex size-[34px] items-center justify-center rounded-full bg-(--ios-accent-strong) text-(--ios-on-accent-strong) active:opacity-80">
                  <IconCheck size={20} stroke={2} />
                </button>
              </>
            )}
            {row.action && <ActionPill action={row.action} agent={row.agent} />}
            {row.variant === "unread" && <span role="img" aria-label="Unread" className="flex size-4 items-center justify-center"><span className="size-2 rounded-full bg-(--db-purple-500)" /></span>}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

const RING = 2 * Math.PI * 16

/**
 * A row's one action button. Handing it to the assistant (q4-needs-review's style B) morphs it down to a round Stop
 * button whose outline fills as the steps go, then a green check, while the row's second line narrates the work.
 */
function ActionPill({ action, agent }: { action: { label: string; run: () => void }; agent?: Row["agent"] }) {
  const label = useRef<HTMLSpanElement>(null)
  const [w, setW] = useState<number | null>(null)
  useLayoutEffect(() => setW(label.current ? label.current.offsetWidth : null), [action.label])
  const progress = agent ? (agent.done ? 1 : (agent.step + 0.5) / agent.steps.length) : 0
  return (
    <motion.div
      initial={false}
      animate={{ width: agent ? 34 : (w ?? "auto"), backgroundColor: agent?.done ? "var(--ios-good)" : "var(--ios-fill)" }}
      transition={{ width: { type: "spring", ...SPRING_FAST.snappy, delay: agent ? 0.06 : 0 }, backgroundColor: { duration: DURATION.fast } }}
      className="relative h-[34px] shrink-0 overflow-hidden rounded-full"
    >
      {/* At rest: the label. Fades as the button shrinks. */}
      <motion.button
        type="button"
        onClick={action.run}
        inert={!!agent}
        initial={false}
        animate={{ opacity: agent ? 0 : 1, scale: agent ? 0.92 : 1 }}
        transition={agent ? { duration: DURATION.instant, ease: EASE.easeOut } : { duration: DURATION.fast, delay: 0.14 }}
        className="absolute inset-y-0 right-0 flex items-center active:opacity-60"
      >
        <span ref={label} className="px-[14px] whitespace-nowrap type-body-large-emphasized text-(--db-label-primary)">
          {action.label}
        </span>
      </motion.button>
      {/* Working: Stop, ringed by the progress. Done: a check. */}
      <motion.div
        initial={false}
        animate={{ opacity: agent ? 1 : 0, scale: agent ? 1 : 0.5 }}
        transition={agent ? { type: "spring", ...SPRING_FAST.bouncy, delay: 0.14 } : { duration: DURATION.instant }}
        className="absolute inset-y-0 right-0 flex w-[34px] items-center justify-center"
        style={{ pointerEvents: agent && !agent.done ? "auto" : "none" }}
      >
        {agent && (
          <button type="button" onClick={agent.stop} disabled={agent.done} aria-label={agent.done ? "Done" : "Stop"} className="relative flex size-[34px] items-center justify-center rounded-full after:absolute after:-inset-[5px] after:content-['']">
            {!agent.done && (
              <svg width="34" height="34" viewBox="0 0 34 34" className="absolute inset-0 -rotate-90" aria-hidden>
                <circle cx="17" cy="17" r="16" fill="none" stroke="var(--ios-label-secondary)" strokeOpacity="0.25" strokeWidth="2" />
                <motion.circle
                  cx="17"
                  cy="17"
                  r="16"
                  fill="none"
                  stroke="var(--ios-label-secondary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={RING}
                  initial={false}
                  animate={{ strokeDashoffset: RING * (1 - progress) }}
                  transition={{ duration: DURATION.slow, ease: EASE.apple }}
                />
              </svg>
            )}
            {agent.done ? (
              <motion.span initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", ...SPRING_FAST.bouncy }} className="flex text-white">
                <IconCheck size={16} stroke={3} />
              </motion.span>
            ) : (
              <IconPlayerStopFilled size={15} className="text-(--ios-label)" />
            )}
          </button>
        )}
      </motion.div>
    </motion.div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="pb-3 type-title-medium text-(--ios-label)">{title}</h3>
      {children}
    </section>
  )
}

/**
 * The bell's Inbox (Figma 406:41744): a full page of requests and notes, filtered by category chips.
 * For you holds what still needs the user; acting on a row moves it to Last 7 days, where Undo brings it back.
 */
export function InboxPage({ scope, onOpen, onQueue }: { scope: Location[]; onOpen: (t: InboxTarget) => void; /** Tapping something that still needs you works through everything that does, one at a time, from that row. */ onQueue?: (items: InboxTarget[], start: number) => void }) {
  // Employees get the same Inbox filled differently: plain scheduling notifications only. No Assistant, Payroll or
  // Hiring, so no chips either (one category needs no filter).
  const employee = useUserTypeStore((s) => s.type) === "employee"
  const assistant = useAssistantStore((s) => s.on)
  // Employees have no chips at all; with the Assistant off, managers lose its chip.
  const chips = employee ? CHIPS : assistant ? CHIPS : CHIPS.filter((c) => c.id !== "assistant")
  // A tab is always selected: the first one to start.
  const [picked, setFilter] = useState<InboxCategory>(CHIPS[0].id)
  const filter = chips.some((c) => c.id === picked) ? picked : chips[0].id
  const unique = useInboxRows(scope).filter((r) => employee || chips.some((c) => c.id === r.category))
  const grouping = useInboxViewStore((v) => v.grouping)
  const sort = useInboxViewStore((v) => v.sort)
  const shown = unique.filter((r) => employee || r.category === filter)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => (sort === "priority" ? RANK[a.r.variant] - RANK[b.r.variant] || a.i - b.i : a.r.age - b.r.age || a.i - b.i))
    .map(({ r }) => r)
  // Category and None put what still needs you first within each section.
  const openFirst = (rows: Row[]) => [...rows.filter((r) => r.open), ...rows.filter((r) => !r.open)]
  const sections: { title?: string; rows: Row[]; caughtUp?: boolean }[] =
    grouping === "status"
      ? [{ title: "For you", rows: shown.filter((r) => r.open), caughtUp: true }, { title: "Last 7 days", rows: shown.filter((r) => !r.open) }]
      : grouping === "category"
        ? chips.map((c) => ({ title: c.label, rows: openFirst(shown.filter((r) => r.category === c.id)) }))
        : [{ rows: openFirst(shown) }]
  // What still needs you: this tab's, as listed, then the other tabs' in tab order, so one pass clears everything.
  const queue = [...shown.filter((r) => r.open), ...(employee ? [] : chips).filter((c) => c.id !== filter).flatMap((c) => unique.filter((r) => r.open && r.category === c.id))].map((r) => r.target)
  const open = (t: InboxTarget) => {
    const i = queue.findIndex((q) => q.id === t.id)
    if (i >= 0 && onQueue) onQueue(queue, i)
    else onOpen(t)
  }
  return <InboxList filter={filter} setFilter={setFilter} sections={sections} onOpen={open} chipless={employee} chips={chips} />
}

/** Every inbox row in scope, requests and notes, with what's still open flagged. Shared by the list and the ask field. */
function useInboxRows(scope: Location[]): Row[] {
  const decided = useRequestsStore((s) => s.decided)
  const decide = useRequestsStore((s) => s.decide)
  const undecide = useRequestsStore((s) => s.undecide)
  const added = useRequestsStore((s) => s.added)
  const done = useRequestsStore((s) => s.done)
  const setDone = useRequestsStore((s) => s.setDone)
  const deleted = useRequestsStore((s) => s.deleted)
  const working = useInboxAgentStore((s) => s.working)
  const runAgent = useInboxAgentStore((s) => s.run)
  const stopAgent = useInboxAgentStore((s) => s.stop)
  // Employees: their own notifications and requests, never the team's or the Assistant's. Managers: everything, less
  // the Assistant's items while it's off.
  const userType = useUserTypeStore((s) => s.type)
  const employee = userType === "employee"
  const multi = userType === "multi"
  const assistant = useAssistantStore((s) => s.on)
  const notesAt = (l: Location) => (employee ? employeeNotes(l) : notesFor(l).filter((n) => assistant || !n.agentic))

  const fromRequest = (l: Location) => (r: RequestItem): Row => {
    const mine = r.scope === "mine"
    const d = decided[r.id]
    const { text, meta } = requestCopy(r)
    const target: InboxTarget = { kind: "request", id: r.id, request: r, location: shortLocationName(l) }
    const base = { id: r.id, target, category: requestCategory(r), initials: r.initials, time: d ? (d === "approved" ? "Approved" : "Declined") : r.time, age: ageOf(r.time), place: shortLocationName(l) }
    if (!mine && !d) return { ...base, variant: "request", name: r.who, text, meta, location: shortLocationName(l), open: true, onDecide: (v) => decide(r.id, v) }
    return { ...base, variant: "read", name: mine ? "You" : r.who, text, open: false, action: d ? { label: "Undo", run: () => undecide(r.id) } : undefined }
  }
  const rows: Row[] = scope.flatMap((l) => [
    ...requestsFor(l, added).filter((r) => !employee || r.scope === "mine").map(fromRequest(l)),
    ...notesAt(l).map((n): Row => {
      const open = !!n.pending && !done[n.id]
      const target: InboxTarget = { kind: "note", id: n.id, note: n, location: shortLocationName(l) }
      return {
        ...n,
        target,
        age: ageOf(n.time),
        place: shortLocationName(l),
        variant: open ? (n.attention ? "attention" : "unread") : "read",
        open,
        // Only a Fix or Submit gets a button: it hands the work to the assistant, right on the row. Anything to look over has none; tapping the row opens it.
        action: n.action && n.work
          ? done[n.id]
            ? { label: "Undo", run: () => setDone(n.id, false) }
            : { label: n.action, run: () => runAgent(n.id, n.work!.steps.length, () => setDone(n.id, true)) }
          : undefined,
        agent: n.work && working[n.id] ? { ...working[n.id], steps: n.work.steps, doneText: n.work.done, stop: () => stopAgent(n.id) } : undefined,
      }
    }),
  ])
  // Home's For You ideas, so the Inbox stays the one place everything can be found, scoped by user type as on Home:
  // the multi-location home's set or the OAM home's. They're the Assistant's, so managers only, and only while it's
  // on. Acting on one (from Home or here) moves it to Last 7 days.
  if (!employee && assistant) {
    const all = multi
    const location = all ? "each location" : shortLocationName(scope[0])
    for (const idea of all ? MULTI_ASSISTANT_IDEAS : ASSISTANT_IDEAS) {
      const target: InboxTarget = { kind: "idea", id: ideaTargetId(idea.id), idea, location }
      const open = !done[target.id]
      rows.push({ id: target.id, target, category: "assistant", variant: open ? "unread" : "read", name: idea.eyebrow, text: idea.title, time: "Today", open, age: 12 * 60, place: location })
    }
  }
  // Notes repeat per location; with several in scope, keep one of each kind.
  const seen = new Set<string>()
  const unique = rows.filter((r) => {
    if (deleted[r.id]) return false
    const key = r.id.includes("-note-") ? `${r.category}:${r.text}` : r.id
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
  return unique
}

/** The note under the chips about what the selected one holds. Each closes for good once closed. */
function InboxTip({ tab }: { tab: InboxCategory | "all" }) {
  const [closed, setClosed] = useResetState<ReadonlySet<string>>(() => new Set())
  const tip = TIPS[tab]
  return (
    // Keyed by chip: each chip's note is its own card, opening and closing whole rather than morphing into the next.
    <AnimatePresence key={`tip-${tab}`} initial={false}>
      {!closed.has(tab) && (
        <motion.div
          key={tab}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: DURATION.normal, ease: EASE.decelerate }}
          className="-mb-2 overflow-hidden"
        >
          {/* Figma's iOS popover annotation style (60561:38586): a flat fills/secondary card, no border and no shadow, title over body. */}
          <div className="mb-6 flex items-start gap-3 rounded-[16px] bg-(--db-fill-secondary) py-3 pl-4 pr-3">
            <div className="min-w-0 flex-1">
              <p className="type-body-medium-emphasized text-[#2c2935] dark:text-neutral-100">{tip.title}</p>
              <p className="pt-1 type-body-small text-[#5a5666] dark:text-neutral-400">{tip.body}</p>
            </div>
            {/* 28pt circle, 44pt hit area. */}
            <button
              onClick={() => setClosed((c) => new Set(c).add(tab))}
              aria-label={`Close note about ${tip.title}`}
              className="-m-2 flex size-11 shrink-0 items-center justify-center active:opacity-60"
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-black/5 text-[#5a5666] dark:bg-white/10 dark:text-neutral-300">
                <IconX size={15} stroke={2.5} />
              </span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function InboxList({ filter, setFilter, sections, onOpen, chipless, chips }: { filter: InboxCategory; setFilter: (f: InboxCategory) => void; sections: { title?: string; rows: Row[]; caughtUp?: boolean }[]; onOpen: (t: InboxTarget) => void; /** No category chips or their notes (the employee Inbox). */ chipless?: boolean; /** The chips to show (no Assistant while it's off). */ chips: typeof CHIPS }) {
  const remove = useRequestsStore((s) => s.remove)
  return (
    <div className="flex flex-col">
      {!chipless && <div role="tablist" aria-label="Filter" className="py-2">
        {/* Room for the selected pill's glass shadow. */}
        <Carousel label="Categories" gap={2} shadowRoom={{ top: 12, bottom: 16 }}>
          {chips.map((c) => {
            const active = filter === c.id
            return (
              <Chip key={c.id} active={active} onClick={() => setFilter(c.id)}>
                {c.icon("currentColor")}
                {c.label}
              </Chip>
            )
          })}
        </Carousel>
      </div>}

      {!chipless && <InboxTip tab={filter} />}

      {sections.map((sec, i) => {
        if (sec.rows.length === 0 && !sec.caughtUp) return null
        const rows = (
          <>
            <AnimatePresence initial={false}>
              {sec.rows.map((r) => <InboxRow key={r.id} row={r} onOpen={onOpen} onDelete={() => remove(r.id)} />)}
            </AnimatePresence>
            {sec.caughtUp && sec.rows.length === 0 && (
              <p className="flex h-14 items-center gap-2 type-body-medium text-(--ios-label-secondary)">
                <IconCheck size={18} stroke={2.5} />
                All caught up
              </p>
            )}
          </>
        )
        return (
          <div key={sec.title ?? "all"} className={cn(i > 0 && "pt-2")}>
            {sec.title ? <Section title={sec.title}>{rows}</Section> : rows}
          </div>
        )
      })}
    </div>
  )
}

/**
 * The Inbox's bottom-anchored "Ask anything" field. Sending opens a conversation with the assistant, which starts from
 * what's waiting under For you.
 */
export function InboxAskField({ scope, onOpen, onFilter }: { scope: Location[]; onOpen: (t: InboxTarget) => void; /** The button beside the field: opens View Options (grouping, order, row details). */ onFilter: () => void }) {
  const rows = useInboxRows(scope)
  const location = scope.length === 1 ? shortLocationName(scope[0]) : "All locations"
  // Tapping the field raises the keyboard, the field rides up on it, and an empty chat rises behind them to cover the
  // inbox. Sending swaps in the real chat page in place (no slide), your question on it and the keyboard still up.
  const { kb, setKb, text, setText, input, lift, keyboard, progress } = useChatKeyboard((q) => ask(q))
  const rise = useTransform(lift, (l) => `calc(-1 * ${l})`)
  const chatY = useTransform(progress, (n) => `${(1 - n) * 100}%`)
  // Rendered into the page itself (FullPage's root), so the rising chat can cover its header too.
  const [page, setPage] = useState<HTMLElement | null>(null)
  const findPage = useCallback((el: HTMLElement | null) => setPage(el?.closest<HTMLElement>("[role=dialog]") ?? null), [])
  function ask(question: string) {
    setText("")
    setKb(false)
    onOpen({
      kind: "ask",
      id: `ask-${Date.now()}`,
      question,
      location,
      waiting: rows.filter((r) => r.open).map((r) => ({ title: r.name, detail: r.text })),
      live: true,
    })
  }
  return (
    <>
      <span ref={findPage} className="block h-12" />
      {page &&
        createPortal(
          <>
            <motion.div
              aria-hidden={!kb}
              onClick={() => setKb(false)}
              className={cn("absolute inset-0 z-[11] bg-(--ios-page-plain)", !kb && "pointer-events-none")}
              style={{ y: chatY }}
            >
              <FullPageHeader title="Assistant" subtitle={location} leadingTitle onBack={() => setKb(false)} />
            </motion.div>
            <motion.div className="absolute inset-x-[28px] z-[12]" style={{ bottom: "var(--safe-bottom)", y: rise }}>
              <ChatComposer
                // In the chat it's the chat's own + (Attach); on the inbox it's Filter.
                leading={kb ? undefined : { label: "Filter", icon: <FilterLines />, onClick: onFilter }}
                value={text}
                onChange={setText}
                inputRef={input}
                onFocus={() => setKb(true)}
                showSend={kb || text.length > 0}
                onSend={ask}
                mic
              />
            </motion.div>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[13]">{keyboard}</div>
          </>,
          page,
        )}
    </>
  )
}
