import { useResetState } from "@/store/useResetStore"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconCalendarWeekFilled, IconCashBanknoteFilled, IconClockExclamation, IconClockFilled, IconMessageCircleFilled, IconUserFilled, IconX } from "@tabler/icons-react"
import { MessageLate } from "@/components/ios/ShiftsCard"
import { clock } from "@/components/ios/formKit"
import { rightNow } from "@/data/rightNow"
import { useNowHours } from "@/lib/useNowHours"
import { Squircle } from "@/components/squircle"
import { IosGlass } from "@/components/ios/IosGlass"
import { Bar } from "@/components/wire/Wire"
import { updateNote, type InboxTarget } from "@/data/inbox"
import { shortLocationName } from "@/data/locations"
import type { Location, ScheduledShift, UpdateKind } from "@/data/locations"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import type { ShadowLayer } from "@/lib/shadows"
import { useStructure } from "@/store/useViewStore"
import { Card, HomeSectionTitle } from "@/components/ios/list"

/*
 * Apple's notification stack, as on the Lock Screen and in Notification Center:
 * - Collapsed, the newest card sits on top at full size. Up to two cards peek out under it, each one narrower and a few
 *   points lower than the one above, with their content hidden. Anything past the second sits hidden behind them.
 * - A tap on the stack fans it out: every card springs down to its own row and widens to full width while its content
 *   fades in, and the section grows with it so the page below moves rather than jumps. "Clear" then dismisses them all
 *   and the section folds away, the page below rising into its place.
 * - The stack gives a little under a finger, like a notification does.
 * - Each update is a copy of an Inbox note: once fanned out (or when it's the only one), a tap opens that note's
 *   conversation. Fanned out, each closes from its top right corner; the rest close up behind it, and the section goes with the last.
 * Figma 405:39946 fixes the first peek: 6pt in from each side and 8pt below (a 358pt plate under a 370pt card).
 */
const CARD_H = 64
const GAP = 8
const PEEK = 8
// How much darker each card behind the top one gets while the stack is folded, so the stack reads as receding: black
// at this alpha per level back. Light mode's step; dark mode sets its own, larger one as --stack-recede in ios-dark.css.
const RECEDE_DIM = 0.03
const INSET = 6
const MAX_PEEKS = 2
const SPRING = { type: "spring", ...SPRING_FAST.smooth } as const
const SHADOW: ShadowLayer[] = [{ x: 0, y: 4, blur: 12, spread: -7, color: "#000000", opacity: 25 }]

type TileKind = UpdateKind | "late"

/** How many updates the stack holds at most. */
const MAX_SHOWN = 4
// Updates share one tile color: a rainbow of tiles made the stack too busy (Chan), and the glyph tells them apart.
// The one exception is a late person, kept red so it still stands out.
const TILE = { from: "var(--ios-tile-purple-from)", to: "var(--ios-tile-purple-to)" }
const LATE_TILE = { from: "var(--ios-tile-red-from)", to: "var(--ios-tile-red-to)" }

function UpdateTile({ kind, bare, compact }: { kind: TileKind; /** No rounded square: a bigger filled glyph in the tile's color (Inverse surfaces). */ bare?: boolean; /** With bare: a 24pt box and a 20pt glyph (Gradient's list). */ compact?: boolean }) {
  const t = kind === "late" ? LATE_TILE : TILE
  if (bare) {
    const Glyph = kind === "payroll" ? IconCashBanknoteFilled : kind === "late" ? IconClockFilled : kind === "schedule" ? IconCalendarWeekFilled : IconUserFilled
    return (
      <span className={`flex shrink-0 items-center justify-center ${compact ? "size-6" : "size-10"}`} style={{ color: compact && kind !== "late" ? "var(--ios-label)" : `color-mix(in srgb, ${t.from}, ${t.to})` }}>
        <Glyph size={compact ? 20 : 28} aria-hidden />
      </span>
    )
  }
  return (
    <Squircle
      cornerRadius={10}
      className="update-tile flex size-10 shrink-0 items-center justify-center rounded-[10px] text-white"
      style={{ backgroundImage: `linear-gradient(163.82deg, ${t.from} 7.94%, ${t.to} 91.98%)` }}
    >
      {kind === "payroll" ? (
        // Figma's Money glyph carries its own drop shadow, so the file is bigger than the 27pt glyph it draws.
        <span className="relative size-[27.17px] shrink-0">
          <span className="absolute inset-[-33.68%_-36.46%_-39.24%_-36.46%]">
            <img src="/phone/update-money.svg" alt="" className="block size-full max-w-none" />
          </span>
        </span>
      ) : kind === "late" ? (
        <IconClockExclamation size={22} />
      ) : kind === "schedule" ? (
        <IconCalendarWeekFilled size={22} />
      ) : (
        <IconUserFilled size={22} />
      )}
    </Squircle>
  )
}

/** `key` is unique across locations (two locations can have the same update); `loc` is whose it is. */
type StackItem = { key: string; loc: Location; kind: TileKind; title: string; detail: string; update?: Location["updates"][number]; late?: ScheduledShift }

/** The updates worth showing, most pressing first: whoever is late, then the rest by urgency. */
function useUpdateItems(scope: Location[], onMessage?: (p: ScheduledShift) => void): StackItem[] {
  // The same late person the Schedule card counts, on top so they're seen and messaged without opening anything.
  const now = useNowHours()
  const many = scope.length > 1
  const where = (l: Location, detail: string) => (many ? `${shortLocationName(l)} · ${detail}` : detail)
  const lateAt = onMessage ? scope.map((l) => ({ l, p: rightNow(l.schedule, now).late[0] })).find((x) => x.p) : undefined
  // The most pressing few only: whoever is late, then the rest by urgency (ties keep the locations' own order). See More
  // has everything else. Capped before dismissals, so closing one doesn't pull another in.
  return [
    ...(lateAt ? [{ key: `${lateAt.l.id}-late`, loc: lateAt.l, kind: "late" as const, title: `${lateAt.p.who} is late`, detail: where(lateAt.l, `Shift started at ${clock(lateAt.p.start)}`), late: lateAt.p }] : []),
    ...scope.flatMap((l) => l.updates.map((u) => ({ key: `${l.id}-${u.title}`, loc: l, kind: u.kind, title: u.title, detail: where(l, u.detail), update: u }))),
  ]
    .map((u: StackItem, i) => ({ u, i, rank: u.late ? 0 : (u.update?.urgency ?? 3) }))
    .sort((x, y) => x.rank - y.rank || x.i - y.i)
    .slice(0, MAX_SHOWN)
    .map((x) => x.u)
}

export function UpdatesStack({ scope, onOpen, onOpenInbox, onMessage }: {
  /** One location (the OAM home), or every location (the multi-location home), each update then naming its location. */
  scope: Location[]
  /** Opens an update's Inbox note. */
  onOpen?: (t: InboxTarget) => void
  /** The See More button under the stack, to the whole Inbox. */
  onOpenInbox?: () => void
  /** Opens a conversation with whoever is late. With it, the stack leads with them: the one update that can't wait. */
  onMessage?: (p: ScheduledShift) => void
}) {
  const wire = useStructure()
  const [gone, setGone] = useResetState<string[]>(() => [])
  const all = useUpdateItems(scope, onMessage)
  const updates = all.filter((u) => !gone.includes(u.key))
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(358)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  // A new location (or set of them) starts folded, with all its updates back.
  const scopeKey = scope.map((l) => l.id).join()
  const [shownFor, setShownFor] = useState(scopeKey)
  if (shownFor !== scopeKey) {
    setShownFor(scopeKey)
    setOpen(false)
    setGone([])
  }
  const n = updates.length
  const peeks = Math.max(0, Math.min(n - 1, MAX_PEEKS))
  const height = open ? n * CARD_H + Math.max(0, n - 1) * GAP : CARD_H + peeks * PEEK
  // Folded with more than one, a tap anywhere on the stack fans it out; otherwise a tap opens the update.
  const folded = !open && n > 1

  // Where card i sits: its own row when open, otherwise its place in the stack.
  const place = (i: number) => {
    if (open) return { y: i * (CARD_H + GAP), scaleX: 1, opacity: 1 }
    const depth = Math.min(i, peeks)
    return { y: depth * PEEK, scaleX: (width - 2 * INSET * depth) / width, opacity: i > peeks ? 0 : 1 }
  }
  // Fanned out, a tap anywhere that isn't a card folds it back up, like tapping away from a notification stack: the
  // page, the gaps between cards, the Clear row and the See More row too. A click, not a pointerdown, so starting to
  // scroll the page doesn't fold it.
  const section = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!open) return
    const away = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.("[data-stack-card]")) setOpen(false)
    }
    document.addEventListener("click", away, true)
    return () => document.removeEventListener("click", away, true)
  }, [open])

  const clearAll = () => setGone(all.map((u) => u.key))
  const dismiss = (key: string) => {
    setGone((g) => [...g, key])
    if (n <= 2) setOpen(false)
  }

  return (
    // The last one closed: the section folds to nothing. Its wrapper on Home takes -16 margin, so the page gap after it
    // lives here as 16 padding and folds away with it.
    <motion.section
      ref={section}
      initial={false}
      animate={n ? { height: "auto", opacity: 1, paddingBottom: 16 } : { height: 0, opacity: 0, paddingBottom: 0 }}
      transition={{ height: SPRING, paddingBottom: SPRING, opacity: { duration: DURATION.fast, ease: EASE.standard } }}
      inert={!n}
      className="flex flex-col"
    >
          {/* The Clear row holds no space while the stack is folded. It grows open on the stack's spring as the cards fan
              out, with Clear at its right (lined up with the cards' right edge), and folds away with them. */}
          <motion.div
            initial={false}
            animate={{ height: open ? 40 : 0 }}
            transition={SPRING}
            className="flex items-start justify-end"
          >
            <div className="flex h-8 items-center">
            <AnimatePresence initial={false}>
              {open && (
                <motion.div key="clear" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={SPRING}>
                  <IosGlass size="small" radius={999}>
                    {/* Clears every update; the section folds away and the page below rises into its place. */}
                    <button onClick={clearAll} className="relative flex h-8 items-center px-3 type-title-small text-(--ios-label) active:opacity-60 after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-['']">
                      Clear
                    </button>
                  </IosGlass>
                </motion.div>
              )}
            </AnimatePresence>
            </div>
          </motion.div>

          <motion.div
            ref={box}
            initial={false}
            animate={{ height }}
            transition={SPRING}
            whileTap={folded ? { scale: 0.98 } : undefined}
            className="relative"
          >
            <AnimatePresence initial={false}>
              {updates.map((u, i) => {
                const shown = open || i === 0
                // Close buttons only once the stack is fanned out (a lone update counts: there's nothing to fan). The late card
                // has its message button there instead; Clear still clears it.
                const closableRow = open || n === 1
                const closable = closableRow && !u.late
                return (
                  <motion.div
                    key={u.key}
                    initial={false}
                    animate={place(i)}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: DURATION.fast, ease: EASE.standard } }}
                    transition={{ ...SPRING, opacity: { duration: DURATION.fast, ease: EASE.standard } }}
                    data-stack-card
                    className="absolute inset-x-0 top-0 h-16 origin-top"
                    style={{ zIndex: n - i }}
                  >
                    <Squircle cornerRadius={16} shadow={SHADOW} shadowClassName="block w-full" className="relative h-16 overflow-hidden rounded-[16px] bg-(--ios-card)">
                      {/* Folded, the cards behind the top one dim a step per level back; it lifts as the stack fans out. */}
                      <motion.span
                        aria-hidden
                        initial={false}
                        animate={{ opacity: open ? 0 : 1 }}
                        transition={{ duration: DURATION.normal, ease: EASE.standard }}
                        className="pointer-events-none absolute inset-0 z-10"
                        style={{ backgroundColor: `rgb(0 0 0 / calc(var(--stack-recede, ${RECEDE_DIM}) * ${Math.min(i, peeks)}))` }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (folded) setOpen(true)
                          else if (u.late) onMessage?.(u.late)
                          else if (u.update) onOpen?.({ kind: "note", id: updateNote(u.loc, u.update).id, note: updateNote(u.loc, u.update), location: shortLocationName(u.loc) })
                        }}
                        aria-label={folded ? `${n} updates. ${updates[0].title}. Show all` : undefined}
                        aria-expanded={folded ? false : undefined}
                        tabIndex={folded && i > 0 ? -1 : undefined}
                        className={`flex size-full items-center px-3 text-left active:bg-(--db-fill-tertiary) ${u.late && closableRow ? "pr-30" : "pr-10"}`}
                      >
                        {/* Under the top card the content is hidden; it fades in as the stack opens and out first as it closes. */}
                        <motion.span
                          initial={false}
                          animate={{ opacity: shown ? 1 : 0 }}
                          transition={{ duration: open ? DURATION.normal : DURATION.fast, delay: open && i > 0 ? 0.06 : 0, ease: EASE.standard }}
                          className="flex min-w-0 flex-1 items-center gap-2"
                        >
                          {wire ? (
                            <>
                              <Bar w={40} h={40} />
                              <span className="flex flex-1 flex-col gap-2">
                                <Bar w="70%" h={10} />
                                <Bar w="45%" h={8} />
                              </span>
                            </>
                          ) : (
                            <>
                              <UpdateTile kind={u.kind} />
                              <span className="flex min-w-0 flex-1 flex-col tracking-[-0.43px]">
                                <span className="truncate type-body-large-emphasized text-(--ios-content-primary)">{u.title}</span>
                                <span className="truncate type-body-medium text-(--db-label-secondary)">{u.detail}</span>
                              </span>
                            </>
                          )}
                        </motion.span>
                      </button>
                      {/* Close: a 24pt circle in the top right, its hit area padded to 44pt. It fades in as the stack fans out, just
                          after the content, and out first as it folds. */}
                      <motion.button
                        type="button"
                        initial={false}
                        animate={{ opacity: closable ? 1 : 0 }}
                        transition={{ duration: closable ? DURATION.normal : DURATION.fast, delay: closable && open ? 0.12 : 0, ease: EASE.standard }}
                        onClick={() => dismiss(u.key)}
                        aria-label={`Dismiss ${u.title}`}
                        tabIndex={closable ? undefined : -1}
                        aria-hidden={closable ? undefined : true}
                        className={`group absolute right-0 top-0 flex size-11 items-center justify-center ${closable ? "" : "pointer-events-none"}`}
                      >
                        <span className="flex size-6 items-center justify-center rounded-full bg-(--ios-fill) text-(--db-label-secondary) transition-transform duration-150 ease-out group-active:scale-90">
                          <IconX size={14} stroke={2.5} />
                        </span>
                      </motion.button>
                      {/* The late card's action, spelled out: only once the stack is fanned out (or the card is alone), fading
                          in with the close buttons. Folded, a tap opens the stack instead. */}
                      {u.late && onMessage && (
                        <motion.span
                          initial={false}
                          animate={{ opacity: closableRow ? 1 : 0 }}
                          transition={{ duration: closableRow ? DURATION.normal : DURATION.fast, delay: closableRow && open ? 0.12 : 0, ease: EASE.standard }}
                          aria-hidden={closableRow ? undefined : true}
                          className={`absolute inset-y-0 right-3 flex items-center ${closableRow ? "" : "pointer-events-none"}`}
                        >
                          <MessageLate person={u.late} onMessage={onMessage} label />
                        </motion.span>
                      )}
                    </Squircle>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </motion.div>

          {/* The stack always ends with a way to the whole Inbox, centered under it, folded or not. A 32pt pill in a 44pt
              hit area. */}
          <div className="flex justify-center pt-2.5">
            <button onClick={onOpenInbox} className="flex h-11 items-center active:opacity-60">
              <IosGlass size="small" radius={999}>
                <span className="flex h-8 items-center px-3 type-title-small text-(--ios-label)">See More</span>
              </IosGlass>
            </button>
          </div>
    </motion.section>
  )
}

/**
 * Gradient: the updates as a plain list in one card, under a short section title. No stack and no close buttons: it's what
 * needs a look right now, and each row opens its note (or, for whoever is late, a message).
 */
export function UpdatesList({ scope, onOpen, onOpenInbox, onMessage }: {
  scope: Location[]
  onOpen?: (t: InboxTarget) => void
  onOpenInbox?: () => void
  onMessage?: (p: ScheduledShift) => void
}) {
  const wire = useStructure()
  const items = useUpdateItems(scope, onMessage)
  if (!items.length) return null
  return (
    <section>
      <HomeSectionTitle onClick={onOpenInbox}>Right now</HomeSectionTitle>
      <Card className="overflow-hidden">
        {items.map((u, i) => (
          <div key={u.key} className="relative flex items-center">
            <button
              type="button"
              onClick={() => {
                if (u.late) onMessage?.(u.late)
                else if (u.update) onOpen?.({ kind: "note", id: updateNote(u.loc, u.update).id, note: updateNote(u.loc, u.update), location: shortLocationName(u.loc) })
              }}
              className={`flex h-16 min-w-0 flex-1 items-center gap-3 px-4 text-left active:bg-(--db-fill-tertiary) ${u.late ? "pr-28" : ""}`}
            >
              {wire ? (
                <>
                  <Bar w={40} h={40} />
                  <span className="flex flex-1 flex-col gap-2">
                    <Bar w="70%" h={10} />
                    <Bar w="45%" h={8} />
                  </span>
                </>
              ) : (
                <>
                  <UpdateTile kind={u.kind} bare compact />
                  <span className="flex min-w-0 flex-1 flex-col tracking-[-0.43px]">
                    <span className="truncate type-body-large text-(--ios-content-primary)">{u.title}</span>
                    <span className="truncate type-body-medium text-(--db-label-secondary)">{u.detail}</span>
                  </span>
                </>
              )}
            </button>
            {u.late && onMessage && (
              <span className="absolute inset-y-0 right-4 flex items-center">
                <button
                  type="button"
                  onClick={() => onMessage(u.late!)}
                  aria-label={`Message ${u.late.who}`}
                  className="relative flex size-8 items-center justify-center rounded-full bg-(--ios-fill) text-(--ios-label) active:opacity-60 after:absolute after:-inset-1.5 after:content-['']"
                >
                  <IconMessageCircleFilled size={18} aria-hidden />
                </button>
              </span>
            )}
            {i < items.length - 1 && <span aria-hidden className="absolute inset-x-3 bottom-0 h-px bg-(--db-separator,rgb(0_0_0/.08)) dark:bg-white/10" style={{ left: 52 }} />}
          </div>
        ))}
      </Card>
    </section>
  )
}
