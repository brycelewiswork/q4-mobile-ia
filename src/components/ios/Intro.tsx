import { motion } from "motion/react"
import { useEffect, useState, type ReactNode } from "react"
import { DURATION, EASE } from "@/lib/motion"
import { useIntroStore } from "@/store/useIntroStore"

/** When the first section starts, and how far apart the next ones follow. Slow on purpose: this is for presenting. */
const START = 0.25
const STEP = 0.2
/** Each section's rise: half again the slowest UI token, since this is a one-time presentation beat, not UI feedback. */
const RISE = DURATION.slower * 1.5
/** The intro's three sections: 0 the header, 1 your pay and shifts, 2 everything below. */
const INTRO_SECTIONS = 3
/** When the last section has landed, in seconds: the Inbox tip waits for it. */
const INTRO_TOTAL = START + (INTRO_SECTIONS - 1) * STEP + RISE

/**
 * One section of the first-load intro: it rises 16pt out of a blur from nothing. Only on the first open; afterwards (and
 * on any later mount) it renders as a plain block. Reduced motion keeps the fade and drops the rise (the root strips
 * transforms).
 */
export function Intro({ step, className, children }: { step: number; className?: string; children: ReactNode }) {
  // Read once: a section that mounts after the intro is over just appears.
  const [play] = useState(() => useIntroStore.getState().pending)
  if (!play) return <div className={className}>{children}</div>
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, transform: "translateY(16px)", filter: "blur(8px)" }}
      // Landed, it drops the filter and transform entirely: a leftover blur(0px) would still stop the glass Quick Actions
      // inside from seeing through (backdrop-filter can't see past a filtered parent).
      animate={{ opacity: 1, transform: "translateY(0px)", filter: "blur(0px)", transitionEnd: { filter: "none", transform: "none" } }}
      transition={{ duration: RISE, delay: START + step * STEP, ease: EASE.apple }}
    >
      {children}
    </motion.div>
  )
}

/** Ends the intro once its last section has landed (the Inbox tip waits on it). Mount once, at the app's root. */
export function useIntroTimer() {
  useEffect(() => {
    if (!useIntroStore.getState().pending) return
    const id = window.setTimeout(() => useIntroStore.getState().finish(), INTRO_TOTAL * 1000)
    return () => window.clearTimeout(id)
  }, [])
}
