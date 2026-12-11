import { createContext, useContext, useEffect, type ReactNode, type RefObject } from "react"
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, type MotionValue } from "motion/react"
import { SPRING_FAST } from "@/lib/motion"

/** Where the cursor is on the page, -1…1 from the centre on each axis, sprung. */
type Pointer = { x: MotionValue<number>; y: MotionValue<number> }
const DriftContext = createContext<Pointer | null>(null)

/**
 * The stage around the device leans a few pixels toward the mouse. Inside `hold` (the device) the cursor stops
 * steering: everything settles where it was heading and stays there, so working in the app is still, and entering it
 * never snaps anything back to centre. Leaving the window lets it all drift home. Mouse only; nothing moves for touch
 * or with Reduce Motion on.
 */
export function StageDriftProvider({ hold, children }: { hold: RefObject<HTMLElement | null>; children: ReactNode }) {
  const reduce = useReducedMotion()
  const tx = useMotionValue(0)
  const ty = useMotionValue(0)
  const x = useSpring(tx, SPRING_FAST.gentle)
  const y = useSpring(ty, SPRING_FAST.gentle)
  useEffect(() => {
    if (reduce) {
      tx.set(0)
      ty.set(0)
      return
    }
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return
      const r = hold.current?.getBoundingClientRect()
      if (r && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return
      tx.set((e.clientX / window.innerWidth) * 2 - 1)
      ty.set((e.clientY / window.innerHeight) * 2 - 1)
    }
    // The cursor left the window (no element to go to): ease home.
    const out = (e: MouseEvent) => {
      if (e.relatedTarget) return
      tx.set(0)
      ty.set(0)
    }
    window.addEventListener("pointermove", move)
    document.addEventListener("mouseout", out)
    return () => {
      window.removeEventListener("pointermove", move)
      document.removeEventListener("mouseout", out)
    }
  }, [reduce, hold, tx, ty])
  return <DriftContext.Provider value={{ x, y }}>{children}</DriftContext.Provider>
}

/** Moves its content up to `depth` px toward the cursor. Bigger depth reads as closer to the viewer. */
export function Drift({ depth, className, children }: { depth: number; className?: string; children: ReactNode }) {
  const p = useContext(DriftContext)
  const zero = useMotionValue(0)
  const x = useTransform(p?.x ?? zero, (v) => v * depth)
  const y = useTransform(p?.y ?? zero, (v) => v * depth)
  return (
    <motion.div className={className} style={{ x, y }}>
      {children}
    </motion.div>
  )
}
