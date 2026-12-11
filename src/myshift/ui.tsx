import { createContext, useContext, useEffect, useState, type CSSProperties, type ReactNode } from "react"
import { motion, useReducedMotion } from "motion/react"
import { IconArmchair, IconCheck, IconClockCheck, IconClockPause, IconClockPlay, IconCoffee, IconToolsKitchen2 } from "@tabler/icons-react"
import { EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { ActionIcon, MyShiftEventHandler } from "./types"

/**
 * Shared pieces for My Shift's views, ported from `mobile/Screens/MyShift/Components/`.
 *
 * The page is always dark (its background is the sky), so everything inside the cover sits in
 * `.ios-force-dark`: the `--db-*` tokens resolve to iOS Dark there in either theme. SwiftUI's
 * `.primary` / `.secondary` / `.tertiary` foregrounds are `--db-label-vibrant-primary` /
 * `--db-label-secondary` / `--db-label-tertiary`.
 */

// MARK: - Type

/**
 * The app's ThemeV2 type roles (`scaledFont(typography: .body1Bold)` → `TYPE.body1Bold`), mapped onto the
 * Designbase Next styles in `src/designbase-type.css` so My Shift reads like the rest of the phone.
 */
export const TYPE = {
  display1: "type-display-medium",
  display2: "type-display-small",
  heading1: "type-headline-small",
  heading2: "type-title-large",
  body1: "type-body-large",
  body1Tight: "type-body-large",
  body1Bold: "type-body-large-emphasized",
  body1BoldTight: "type-body-large-emphasized",
  body2: "type-body-medium",
  body2Tight: "type-body-medium",
  body2Bold: "type-body-medium-emphasized",
  body2BoldTight: "type-body-medium-emphasized",
  caption: "type-label-medium",
  captionBold: "type-label-medium-emphasized",
} as const

/** SwiftUI's hierarchical foregrounds, on the always-dark page. */
export const FG = {
  primary: "text-(--db-label-vibrant-primary)",
  secondary: "text-(--db-label-secondary)",
  tertiary: "text-(--db-label-tertiary)",
} as const

/** `.defaultPadding`: the page's side and top/bottom inset. */
export const DEFAULT_PADDING = 16

// MARK: - Events

const HandlerContext = createContext<MyShiftEventHandler | null>(null)
export const MyShiftHandlerProvider = HandlerContext.Provider
/** Swift `@Environment(\.myShiftEventHandler)`. */
export function useMyShiftHandler(): MyShiftEventHandler {
  const h = useContext(HandlerContext)
  if (!h) throw new Error("useMyShiftHandler outside <MyShiftHandlerProvider>")
  return h
}

// MARK: - Materials and buttons

/**
 * SwiftUI `.ultraThinMaterial` over the sky: the page's cards ("thin material cards").
 * Squircled at the Swift's corner radius (26 by default).
 */
export function MaterialCard({ children, className, radius = 26, style, as: As = "div" }: { children: ReactNode; className?: string; radius?: number; style?: CSSProperties; as?: "div" | "section" | "button" }) {
  return (
    <As className={cn("bg-white/[0.08] backdrop-blur-xl", className)} style={{ borderRadius: radius, ...style }}>
      {children}
    </As>
  )
}

/** Swift `VibrantFillButtonStyle`: a capsule on `.fill.secondary`, primary label, 7pt vertical padding, 0.7 while pressed. */
export const vibrantFill = "rounded-full bg-(--db-fill-secondary) py-[7px] text-(--db-label-vibrant-primary) transition-opacity active:opacity-70"

/** Swift `RoleDotView`: the role's color under a 22% white wash, 14pt. */
export function RoleDot({ color, size = 14 }: { color: string; size?: number }) {
  return (
    <span aria-hidden className="relative inline-block shrink-0 rounded-full" style={{ width: size, height: size, background: color }}>
      <span className="absolute inset-0 rounded-full bg-white/[0.22]" />
    </span>
  )
}

// MARK: - Icons

/**
 * SF Symbols and Designbase images, as Tabler. Unknown names fall back to a dot so a missed mapping is
 * visible, never blank.
 */
const SYMBOLS: Record<string, (p: { size: number; stroke: number }) => ReactNode> = {
  "fork.knife": (p) => <IconToolsKitchen2 {...p} />,
  "cup.and.saucer.fill": (p) => <IconCoffee {...p} />,
  checkmark: (p) => <IconCheck {...p} />,
  "figure.seated.side": (p) => <IconArmchair {...p} />,
  "pause.fill": (p) => <IconClockPause {...p} />,
  "play.fill": (p) => <IconClockPlay {...p} />,
}
export function ActionIconView({ icon, size = 20, stroke = 2 }: { icon: ActionIcon; size?: number; stroke?: number }) {
  if ("image" in icon) return icon.image === "dbClockOut" ? <IconClockCheck size={size} stroke={stroke} /> : <TimeClockGlyph size={size} />
  const draw = SYMBOLS[icon.symbol]
  return draw ? <>{draw({ size, stroke })}</> : <span className="inline-block size-1.5 rounded-full bg-current" />
}
/** Designbase `dbTimeClock`, drawn in the current color. */
export function TimeClockGlyph({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l2 2M9 2h6M12 2v3" />
    </svg>
  )
}
export const stopSymbol = (kind: "rest" | "meal") => (kind === "meal" ? "fork.knife" : "cup.and.saucer.fill")

// MARK: - Staggered appear

const StaggerContext = createContext(true)
/** Swift `isStaggerRevealed`: flipped once by the page; sections outside a staged page simply show. */
export const StaggerRevealProvider = StaggerContext.Provider

/**
 * Swift `.staggeredAppear(index, after:)`: fades the section in with a 14pt rise, 0.14s after the one above.
 * Leaving doesn't wait its turn. Reduced motion: opacity only, 0.2s.
 */
export function StaggeredAppear({ index, delay = 0, children, className }: { index: number; delay?: number; children: ReactNode; className?: string }) {
  const revealed = useContext(StaggerContext)
  const reduce = useReducedMotion()
  const [appeared, setAppeared] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setAppeared(true))
    return () => cancelAnimationFrame(id)
  }, [])
  const shown = revealed && appeared
  return (
    <motion.div
      className={className}
      initial={false}
      animate={{ opacity: shown ? 1 : 0, y: shown || reduce ? 0 : 14 }}
      transition={
        reduce
          ? { duration: 0.2, ease: "easeOut" }
          : shown
            ? { duration: 0.7, ease: SMOOTH, delay: delay + index * 0.14 }
            : { duration: 0.25, ease: SMOOTH }
      }
      style={{ opacity: 0 }}
    >
      {children}
    </motion.div>
  )
}

/**
 * SwiftUI `.smooth`: a critically damped spring. As a duration curve it's the Apple ease-out token;
 * pass `{ duration, ease: SMOOTH }` where the Swift says `.smooth(duration:)` (default 0.5).
 */
export const SMOOTH = EASE.apple
