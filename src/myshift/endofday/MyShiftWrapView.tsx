import { motion, useReducedMotion } from "motion/react"
import { IconCheck } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { FG, SMOOTH, TYPE } from "../ui"

/**
 * Swift `MyShiftWrapView`: "That's a wrap", once Done is tapped, before the page closes. A black check on a
 * white 92pt circle that bounces once as it appears (`.symbolEffect(.bounce)`), over the heading. Fills its
 * container and centers.
 *
 * The host swaps it in with `.transition(.opacity.combined(with: .scale(scale: 0.95)))` under
 * `.smooth(duration: 0.5)`; that transition belongs to whoever mounts it.
 */
export function MyShiftWrapView() {
  const reduce = useReducedMotion()
  return (
    <div className="flex size-full flex-col items-center justify-center gap-5">
      <div aria-hidden className="flex size-[92px] items-center justify-center rounded-full bg-white text-black/85">
        {/* The bounce: a quick squash, then a little past full size, then settle. */}
        <motion.span
          className="flex"
          animate={reduce ? undefined : { scale: [1, 0.82, 1.12, 1] }}
          transition={{ duration: 0.6, times: [0, 0.3, 0.65, 1], ease: SMOOTH, delay: 0.15 }}
        >
          <IconCheck size={44} stroke={3} />
        </motion.span>
      </div>
      <h2 className={cn(TYPE.heading1, FG.primary)}>That's a wrap</h2>
    </div>
  )
}
