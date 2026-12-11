import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useResetState } from "@/store/useResetStore"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import NumberFlow from "@number-flow/react"
import { IconMoodPlus } from "@tabler/icons-react"
import type { Reaction } from "@/data/chats"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"

/** The reactions on offer: a work set, short enough to fit in one pill. */
const PICKS = ["👍", "❤️", "🎉", "👀", "🙏", "😂"]

const SPRING = { type: "spring", ...SPRING_FAST.smooth } as const
const FADE = { duration: DURATION.fast, ease: EASE.standard }
/** The bubble and the picker trade places through a blur, so they read as one thing changing. */
const HIDDEN = { opacity: 0, scale: 0.92, filter: "blur(6px)" }
// Settles on `filter: none`, not blur(0): any filter isolates the bubble, which breaks the assistant bubble's blend mode.
const SHOWN = { opacity: 1, scale: 1, filter: "blur(0px)", transitionEnd: { filter: "none" } }
const FLIGHT_S = 0.55

/** An element's centre inside an ancestor, from layout offsets (ignores transforms, and the phone's CSS scale). */
function centreIn(el: HTMLElement, ancestor: HTMLElement) {
  let x = 0
  let y = 0
  let n: HTMLElement | null = el
  while (n && n !== ancestor) {
    x += n.offsetLeft
    y += n.offsetTop
    n = n.offsetParent as HTMLElement | null
  }
  return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 }
}

/** Adds your reaction, or takes yours back if it's already there. `add` never takes one back. */
function toggle(list: Reaction[], emoji: string, add?: boolean): Reaction[] {
  const r = list.find((x) => x.emoji === emoji)
  if (!r) return [...list, { emoji, n: 1, mine: true }]
  if (r.mine && add) return list
  if (r.mine) return r.n > 1 ? list.map((x) => (x === r ? { ...x, n: x.n - 1, mine: false } : x)) : list.filter((x) => x !== r)
  return list.map((x) => (x === r ? { ...x, n: x.n + 1, mine: true } : x))
}

type Point = { x: number; y: number }
type Flight = { emoji: string; from: Point; to?: Point }

/**
 * Any chat bubble, made reactable. Tap the bubble (or the smiley after its reactions) and it blurs into a pill of
 * emoji in its place; pick one and the pill blurs back into the bubble while the emoji flies down into its chip,
 * whose count rolls up when it lands. Tap a chip to add or take back your own. Reactions live with the bubble
 * (not saved), so a reload starts from `initial`.
 *
 * `children` is the bubble's look; `bubbleClassName` styles the button around it (give it the bubble's radius, for
 * the focus ring). `mine` puts it on the right.
 */
export function Reactable({
  label,
  mine,
  initial,
  wrapClassName,
  bubbleClassName,
  chipsClassName,
  children,
}: {
  label: string
  mine: boolean
  initial?: Reaction[]
  wrapClassName?: string
  bubbleClassName?: string
  /** Extra room around the chip row, e.g. to clear a bubble's tail. */
  chipsClassName?: string
  children: ReactNode
}) {
  const reduced = useReducedMotion()
  const [open, setOpen] = useState(false)
  const [reactions, setReactions] = useResetState<Reaction[]>(() => initial ?? [])
  const [flight, setFlight] = useState<Flight | null>(null)
  const col = useRef<HTMLDivElement>(null)
  const glyphs = useRef(new Map<string, HTMLSpanElement>())

  const pick = (emoji: string, source: HTMLElement) => {
    setOpen(false)
    if (reactions.some((r) => r.emoji === emoji && r.mine)) return
    setReactions((list) => toggle(list, emoji, true))
    if (!reduced && col.current) setFlight({ emoji, from: centreIn(source, col.current) })
  }
  // Once the chip it's heading for is in the layout, aim the flight at that chip's emoji.
  useLayoutEffect(() => {
    if (!flight || flight.to || !col.current) return
    const target = glyphs.current.get(flight.emoji)
    if (target) setFlight({ ...flight, to: centreIn(target, col.current) })
  }, [flight])
  const landing = flight?.emoji

  return (
    <div ref={col} className={cn("relative flex w-full flex-col", mine ? "items-end" : "items-start", open && "z-20")}>
      {/* While the picker is open, a tap anywhere else closes it. */}
      {open && <button type="button" aria-label="Close reactions" onClick={() => setOpen(false)} className="fixed inset-0 -z-10 cursor-default" />}
      <div className={cn("relative", wrapClassName)}>
        <motion.button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`React to: ${label}`}
          aria-haspopup="menu"
          aria-expanded={open}
          initial={false}
          animate={open ? HIDDEN : SHOWN}
          transition={{ scale: SPRING, opacity: FADE, filter: FADE }}
          className={cn("block text-left focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus-visible:outline-none", bubbleClassName)}
        >
          {children}
        </motion.button>
        <AnimatePresence>
          {open && (
            <motion.div
              role="menu"
              aria-label="Reactions"
              initial={HIDDEN}
              animate={SHOWN}
              exit={HIDDEN}
              transition={{ scale: SPRING, opacity: FADE, filter: FADE }}
              style={{ y: "-50%", transformOrigin: mine ? "right center" : "left center" }}
              className={cn(
                "absolute top-1/2 flex h-12 items-center rounded-full bg-(--db-bg-grouped-secondary) px-1 shadow-[0_6px_20px_rgba(20,20,40,0.12),0_1px_3px_rgba(20,20,40,0.08)]",
                mine ? "right-0" : "left-0",
              )}
            >
              {PICKS.map((e) => (
                <button
                  key={e}
                  type="button"
                  role="menuitem"
                  aria-label={`React with ${e}`}
                  onClick={(ev) => pick(e, ev.currentTarget)}
                  className="flex size-11 items-center justify-center rounded-full text-[24px] leading-none transition-transform duration-150 ease-out active:scale-[0.85] focus-visible:inset-ring-2 focus-visible:inset-ring-ring focus-visible:outline-none"
                >
                  {e}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* The chips open their own height on the first reaction, so the thread never jumps. */}
      <AnimatePresence initial={false}>
        {reactions.length > 0 && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ height: SPRING, opacity: FADE }}
            className="w-full overflow-hidden"
          >
            <div className={cn("flex flex-wrap gap-1.5 px-1 pb-0.5 pt-1.5", mine && "justify-end", chipsClassName)}>
              <AnimatePresence initial={false} mode="popLayout">
                {reactions.map((r) => {
                  const waiting = landing === r.emoji
                  return (
                    <motion.button
                      key={r.emoji}
                      type="button"
                      layout="position"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{ layout: SPRING, scale: SPRING, opacity: FADE }}
                      onClick={() => setReactions((list) => toggle(list, r.emoji))}
                      aria-label={`${r.emoji} ${r.n}${r.mine ? ", including you" : ""}`}
                      aria-pressed={!!r.mine}
                      className={cn(
                        "relative flex h-7 items-center gap-1 rounded-full pl-2 pr-2.5 type-body-small-emphasized tabular-nums before:absolute before:-inset-y-2 before:inset-x-0 before:content-['']",
                        r.mine
                          ? "bg-(--db-action-secondary) text-(--db-content-secondary) inset-ring-1 inset-ring-(--db-action-brand)"
                          : "bg-(--db-fill-tertiary) text-(--db-label-vibrant-primary)",
                      )}
                    >
                      <span
                        ref={(el) => {
                          if (el) glyphs.current.set(r.emoji, el)
                          else glyphs.current.delete(r.emoji)
                        }}
                        className="type-body-medium"
                        style={{ opacity: waiting ? 0 : 1 }}
                      >
                        {r.emoji}
                      </span>
                      <NumberFlow value={waiting ? r.n - 1 : r.n} />
                    </motion.button>
                  )
                })}
                <motion.button
                  key="add"
                  type="button"
                  layout="position"
                  transition={{ layout: SPRING }}
                  onClick={() => setOpen(true)}
                  aria-label="Add a reaction"
                  className="relative flex size-7 items-center justify-center rounded-full bg-(--db-fill-tertiary) text-(--db-label-secondary) before:absolute before:-inset-2 before:content-['']"
                >
                  <IconMoodPlus size={16} stroke={2} />
                </motion.button>
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* The picked emoji on its way: up a little, then down into its chip, shrinking to the chip's size. */}
      {flight?.to && (
        <motion.span
          aria-hidden
          className="pointer-events-none absolute left-0 top-0 z-30 text-[24px] leading-none"
          initial={{ x: flight.from.x - 12, y: flight.from.y - 12, scale: 1 }}
          animate={{
            x: flight.to.x - 12,
            y: [flight.from.y - 12, Math.min(flight.from.y, flight.to.y) - 36, flight.to.y - 12],
            scale: [1, 1.2, 0.62],
          }}
          transition={{
            x: { duration: FLIGHT_S, ease: EASE.easeInOut },
            y: { duration: FLIGHT_S, times: [0, 0.4, 1], ease: [EASE.easeOut, EASE.easeIn] },
            scale: { duration: FLIGHT_S, times: [0, 0.4, 1] },
          }}
          onAnimationComplete={() => setFlight(null)}
        >
          {flight.emoji}
        </motion.span>
      )}
    </div>
  )
}
