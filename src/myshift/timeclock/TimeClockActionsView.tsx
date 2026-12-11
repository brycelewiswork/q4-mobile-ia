import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, motion, useReducedMotion, type Transition } from "motion/react"
import { IconX } from "@tabler/icons-react"
import { useSquircle } from "@/components/squircle"
import { cn } from "@/lib/utils"
import type { Action, ActionIcon, Completion, Confirmation } from "../types"
import { ActionIconView, SMOOTH, TYPE, useMyShiftHandler } from "../ui"

/**
 * Swift `TimeClockActionsView`: the actions side by side, sharing the row, the main one solid, the others on
 * a thin material. An action waiting to be confirmed takes the row on its own, with a small button to back out.
 *
 * Every button stays in the row for good. Leaving the row is the button getting narrower until it is gone,
 * and taking the row is the button getting wider, so the one that stays is a single button changing shape.
 * Its fill, its icon and its words change in place instead of swapping.
 */

const SPACING = 8
const CANCEL_WIDTH = 64
/** One curve for the whole row (`.smooth(duration: 0.5)`), so the widths, fills and words move together. */
const ROW: Transition = { duration: 0.5, ease: SMOOTH }
/** Words leave quickly, before the button is narrow enough to wrap them, and arrive gently. */
const fade = (isShown: boolean): Transition => (isShown ? { duration: 0.4, ease: SMOOTH } : { duration: 0.18, ease: SMOOTH })

type Slot = { id: number; title: string; icon: ActionIcon; isPrimary: boolean; isShown: boolean; isDisabled: boolean }
/** Swift `.rowSlot(weight:fixedWidth:)`. */
type RowItem = { weight: number; fixedWidth?: number }

export function TimeClockActionsView({ actions, confirmation, completion }: { actions: Action[]; confirmation?: Confirmation; completion?: Completion }) {
  const handler = useMyShiftHandler()
  const row = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  // The first measured layout lands in place; only later changes animate.
  const [settled, setSettled] = useState(false)

  useLayoutEffect(() => {
    const el = row.current
    if (!el) return
    setWidth(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    ro.observe(el)
    const id = requestAnimationFrame(() => setSettled(true))
    return () => {
      ro.disconnect()
      cancelAnimationFrame(id)
    }
  }, [])

  const isConfirming = confirmation != null
  // One slot for each action, keyed by its id so a button keeps its identity from the action being offered,
  // to its confirmation, to what comes next in the same place.
  const slots: Slot[] = actions.map((action) => {
    const isConfirmingThis = confirmation?.actionID === action.id
    return {
      id: action.id,
      title: isConfirmingThis ? confirmation.title : action.title,
      icon: isConfirmingThis ? confirmation.icon : action.icon,
      isPrimary: isConfirmingThis || action.isPrimary,
      isShown: confirmation ? confirmation.actionID === action.id : true,
      isDisabled: action.isEnabled === false,
    }
  })

  const items: RowItem[] = [...slots.map((s) => ({ weight: s.isShown ? 1 : 0 })), { weight: 1, fixedWidth: isConfirming ? CANCEL_WIDTH : 0 }]
  const frames = weightedRow(width, items)
  const move = settled ? ROW : { duration: 0 }

  return (
    <div
      ref={row}
      className="flex w-full items-stretch"
      // The buttons hold while what comes next loads, and can't be tapped again.
      style={{ pointerEvents: completion ? "none" : undefined }}
    >
      {slots.map((slot, i) => (
        <motion.div
          key={slot.id}
          className="flex shrink-0 overflow-hidden"
          initial={false}
          animate={{ width: frames[i].width, marginLeft: frames[i].gap, opacity: slot.isShown ? 1 : 0 }}
          transition={{ width: move, marginLeft: move, opacity: fade(slot.isShown) }}
          style={{ pointerEvents: slot.isShown ? undefined : "none" }}
          aria-hidden={!slot.isShown}
        >
          <ActionButton isPrimary={slot.isPrimary} disabled={slot.isDisabled} tabIndex={slot.isShown ? undefined : -1} onClick={() => handler.perform(slot.id)}>
            <BlurFadeSwap id={JSON.stringify(slot.icon)} className="h-6">
              <BouncingIcon icon={slot.icon} />
            </BlurFadeSwap>
            {/* The words trade places in the spot they were in, rather than the button. */}
            <BlurFadeSwap id={slot.title} className={cn(TYPE.captionBold, "text-center")}>
              <span className="line-clamp-2">{slot.title}</span>
            </BlurFadeSwap>
          </ActionButton>
        </motion.div>
      ))}
      <motion.div
        className="flex shrink-0 overflow-hidden"
        initial={false}
        animate={{ width: frames[slots.length].width, marginLeft: frames[slots.length].gap, opacity: isConfirming ? 1 : 0 }}
        transition={{ width: move, marginLeft: move, opacity: fade(isConfirming) }}
        style={{ pointerEvents: isConfirming ? undefined : "none" }}
        aria-hidden={!isConfirming}
      >
        <ActionButton isPrimary={false} aria-label="Cancel" tabIndex={isConfirming ? undefined : -1} onClick={() => handler.cancelConfirmation()}>
          <IconX size={19} stroke={2.5} />
        </ActionButton>
      </motion.div>
    </div>
  )
}

/**
 * Swift `WeightedRowLayout`: every child keeps its place and the row decides how wide each one is. A child
 * with a weight of 0 and no fixed width collapses to nothing, taking no gap with it.
 */
function weightedRow(total: number, items: RowItem[]): { width: number; gap: number }[] {
  const visible = items.filter((it) => (it.fixedWidth ?? 0) > 0 || it.weight > 0).length
  const gaps = Math.max(visible - 1, 0) * SPACING
  const fixedTotal = items.reduce((sum, it) => sum + (it.fixedWidth ?? 0), 0)
  const weightTotal = items.reduce((sum, it) => sum + (it.fixedWidth == null ? it.weight : 0), 0)
  const available = Math.max(total - gaps - fixedTotal, 0)
  let placedVisible = false
  return items.map((it) => {
    const width = it.fixedWidth ?? (weightTotal > 0 ? (available * it.weight) / weightTotal : 0)
    const gap = width > 0 && placedVisible ? SPACING : 0
    if (width > 0) placedVisible = true
    return { width, gap }
  })
}

/**
 * Swift `TimeClockActionButtonStyle`: both fills are always there and the solid one fades in over the
 * material, and the words are a color rather than a style, so a button turning primary animates instead of
 * swapping. The label is laid out no narrower than its longest word and stays centered (`FlooredWidthLayout`),
 * so a button shrinking away is clipped by its own edges instead of re-wrapping its words on the way out.
 */
function ActionButton({
  isPrimary,
  disabled,
  onClick,
  children,
  tabIndex,
  "aria-label": ariaLabel,
}: {
  isPrimary: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
  tabIndex?: number
  "aria-label"?: string
}) {
  const ref = useRef<HTMLButtonElement>(null)
  useSquircle(ref, { cornerRadius: 16 })
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      disabled={disabled}
      tabIndex={tabIndex}
      aria-label={ariaLabel}
      className={cn(
        "relative flex min-h-16 w-full items-center justify-center overflow-hidden rounded-[16px] bg-white/[0.08] px-2 backdrop-blur-xl transition-opacity",
        "enabled:active:opacity-70 disabled:opacity-40",
        "focus-visible:inset-ring-2 focus-visible:inset-ring-white focus-visible:outline-none",
      )}
    >
      <motion.span
        aria-hidden
        className="absolute inset-0 bg-(--db-label-vibrant-primary)"
        initial={false}
        animate={{ opacity: isPrimary ? 1 : 0 }}
        transition={ROW}
      />
      <span
        className={cn("relative flex w-full min-w-min shrink-0 flex-col items-center gap-1", isPrimary ? "text-black" : "text-(--db-label-vibrant-primary)")}
        style={{ transition: "color 500ms cubic-bezier(0.22, 1, 0.36, 1)" }}
      >
        {children}
      </span>
    </button>
  )
}

/**
 * Swift `.transition(.blurFade)` on an `.id`'d view: the old content blurs away and the new blurs in, in the
 * same place, the new one waiting a beat so the two never sit on top of each other as one smear.
 */
function BlurFadeSwap({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  return (
    <span className={cn("grid place-items-center", className)}>
      <AnimatePresence initial={false}>
        <motion.span
          key={id}
          className="col-start-1 row-start-1 flex items-center justify-center"
          initial={{ opacity: 0, filter: "blur(7px)", scale: 0.9 }}
          animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transition: { duration: 0.32, delay: 0.1, ease: SMOOTH } }}
          exit={{ opacity: 0, filter: "blur(7px)", scale: 0.9, transition: { duration: 0.2, ease: SMOOTH } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/**
 * The icon above an action's name. A symbol that bounces does it as it lands (`.symbolEffect(.bounce)`), so
 * the check after an action goes through reads as a confirmation. Designbase images are `.medium` (20pt);
 * symbols 20pt semibold.
 */
function BouncingIcon({ icon }: { icon: ActionIcon }) {
  const reduce = useReducedMotion()
  const bounces = "symbol" in icon && icon.bounces && !reduce
  return (
    <motion.span
      className="flex"
      initial={bounces ? { scale: 1 } : false}
      animate={bounces ? { scale: [1, 1.28, 0.92, 1] } : { scale: 1 }}
      transition={bounces ? { duration: 0.5, delay: 0.1, times: [0, 0.35, 0.7, 1], ease: SMOOTH } : undefined}
    >
      <ActionIconView icon={icon} size={20} stroke={2.25} />
    </motion.span>
  )
}
