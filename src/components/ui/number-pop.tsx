import { useMemo, useRef } from "react"
import { AnimatePresence, motion } from "motion/react"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A number whose changed digits pop in: the old digit lifts away, shrinking and
 * blurring, and the new one rises from below, overshoots a touch and settles.
 * Unchanged digits and punctuation stay still.
 *
 * The motion was rebuilt by eye from transitions.dev's "Number pop-in" demo
 * (its library can't be redistributed in this template). Timing comes from our
 * motion tokens.
 *
 * Under reduced motion the root MotionConfig drops the movement and scale; the
 * swap becomes a short cross-fade.
 */

type NumberPopProps = {
  value: number
  /** Passed to Intl.NumberFormat, e.g. `{ minimumFractionDigits: 2 }`. */
  format?: Intl.NumberFormatOptions
  locales?: Intl.LocalesArgument
  /** Delay between changed digits, left to right, in seconds. */
  stagger?: number
  className?: string
}

// Distances in em so the motion scales with the type.
const ENTER = { y: "0.5em", scale: 0.7, opacity: 0, filter: "blur(0.1em)" }
const EXIT = { y: "-0.5em", scale: 0.7, opacity: 0, filter: "blur(0.1em)" }
const REST = { y: "0em", scale: 1, opacity: 1, filter: "blur(0em)" }

export function NumberPop({ value, format, locales, stagger = 0.04, className }: NumberPopProps) {
  const formatter = useMemo(() => new Intl.NumberFormat(locales, format), [locales, format])
  const text = formatter.format(value)
  const chars = [...text]

  // Slots are keyed from the right, so digits stay in their column as the
  // number grows or shrinks on the left. Each changed slot gets its stagger
  // order (left to right) for this update.
  const prev = useRef(text)
  const order = useMemo(() => {
    const before = [...prev.current]
    const map = new Map<number, number>()
    let n = 0
    chars.forEach((ch, i) => {
      const fromRight = chars.length - 1 - i
      const old = before[before.length - 1 - fromRight]
      if (old !== ch && /\d/.test(ch)) map.set(fromRight, n++)
    })
    prev.current = text
    return map
    // `text` is the only input that changes the result.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text])

  return (
    <span data-slot="number-pop" className={cn("inline-flex tabular-nums", className)}>
      <span className="sr-only">{text}</span>
      {chars.map((ch, i) => {
        const fromRight = chars.length - 1 - i
        const delay = (order.get(fromRight) ?? 0) * stagger
        return (
          // Digit slots are a fixed 1ch (the 0's width) with the digit centred,
          // so a slot never resizes when its digit changes. Inter's tabular
          // figures would cover this, but /typography can swap in a font
          // without them.
          <span
            key={fromRight}
            aria-hidden
            className={cn("relative inline-block", /\d/.test(ch) && "w-[1ch] text-center")}
          >
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={ch}
                className="inline-block"
                initial={ENTER}
                animate={REST}
                // Opacity has its own timing on both sides so the swap reads as a
                // hand-off, not two half-faded digits stacked in one slot: the old
                // digit stays opaque while it lifts, shrinks and blurs, and only
                // vanishes in the second half of its exit; the new one starts
                // fading in at that midpoint.
                exit={{
                  ...EXIT,
                  opacity: [1, 1, 0],
                  transition: {
                    default: { duration: DURATION.fast, ease: EASE.accelerate, delay },
                    opacity: { duration: DURATION.fast, times: [0, 0.5, 1], ease: EASE.linear, delay },
                  },
                }}
                transition={{
                  y: { ...SPRING_FAST.bouncy, delay: delay + 0.05 },
                  scale: { ...SPRING_FAST.bouncy, delay: delay + 0.05 },
                  opacity: { duration: DURATION.fast, ease: EASE.easeOut, delay: delay + DURATION.fast / 2 },
                  filter: { duration: DURATION.normal, ease: EASE.easeOut, delay: delay + 0.05 },
                }}
              >
                {ch}
              </motion.span>
            </AnimatePresence>
          </span>
        )
      })}
    </span>
  )
}
