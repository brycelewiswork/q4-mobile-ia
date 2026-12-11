import { useEffect, type ReactNode } from "react"
import { motion } from "motion/react"
import { IconChevronLeft, IconX } from "@tabler/icons-react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { SkyBackground } from "./sky/SkyBackground"
import { FG, TYPE } from "./ui"

/**
 * My Shift's navigation, inside the phone screen. Every page here is always dark over the sky, as the Swift is.
 *
 * - `PushPage`: a `navigationDestination` push (Shiftmates, all shout outs). Slides in from the right over My
 *   Shift; the glass back chevron (or Escape) pops it.
 * - `CoverPage`: a `fullScreenCover` (giving a shout out, a shift's details). Slides up; the glass X closes it.
 *
 * Both lay out against `--safe-top` / `--safe-bottom`, put a 44pt glass button at the top left, an optional
 * centered title, an optional trailing control, and scroll their content under a soft top edge. Mount inside
 * `<AnimatePresence>` so the exit plays.
 */
type PageProps = {
  title?: string
  /** A second line under the title. */
  subtitle?: string
  onClose: () => void
  /** Top right, beside the title (a glass button of its own). */
  trailing?: ReactNode
  /** Pinned to the bottom over the content (a Send button); the content scrolls clear of it. */
  footer?: ReactNode
  /** Background; the sky by default. */
  background?: ReactNode
  children: ReactNode
  /** The content does its own layout and scrolling instead of the page scrolling. */
  fill?: boolean
}

function Page({ kind, title, subtitle, onClose, trailing, footer, background, children, fill }: PageProps & { kind: "push" | "cover" }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onClose])
  const from = kind === "push" ? { x: "100%" } : { y: "100%" }
  return (
    <motion.div
      initial={from}
      animate={{ x: 0, y: 0 }}
      exit={from}
      transition={{ type: "spring", ...SPRING_FAST.snappy }}
      role="dialog"
      aria-label={title}
      className="ios-force-dark absolute inset-0 z-[5] overflow-hidden bg-(--db-bg-primary)"
    >
      {background ?? <SkyBackground />}
      <div
        className={cn("[scrollbar-width:none] absolute inset-0 px-4 [&::-webkit-scrollbar]:hidden", fill ? "flex flex-col overflow-hidden" : "overflow-y-auto")}
        style={{
          paddingTop: "calc(var(--safe-top) + 60px)",
          paddingBottom: footer ? "calc(var(--safe-bottom) + 96px)" : "calc(var(--safe-bottom) + 24px)",
          maskImage: "linear-gradient(transparent calc(var(--safe-top) + 20px), #000 calc(var(--safe-top) + 64px))",
        }}
      >
        {children}
      </div>
      <div className="pointer-events-none absolute inset-x-0 flex items-center gap-3 px-4" style={{ top: "var(--safe-top)" }}>
        <IosGlass size="small" radius={999} className="pointer-events-auto flex size-11 shrink-0 items-center justify-center">
          <button onClick={onClose} aria-label={kind === "push" ? "Back" : "Close"} className={cn("flex size-11 items-center justify-center rounded-full", FG.primary)}>
            {kind === "push" ? <IconChevronLeft size={24} stroke={2.25} /> : <IconX size={20} stroke={2.25} />}
          </button>
        </IosGlass>
        <div className="min-w-0 flex-1 text-center">
          {title && <div className={cn(TYPE.body1Bold, FG.primary, "truncate")}>{title}</div>}
          {subtitle && <div className={cn(TYPE.caption, FG.secondary, "-mt-1 truncate")}>{subtitle}</div>}
        </div>
        <div className="pointer-events-auto flex min-w-11 justify-end">{trailing}</div>
      </div>
      {footer && (
        <div className="absolute inset-x-4" style={{ bottom: "calc(var(--safe-bottom) + 12px)" }}>
          {footer}
        </div>
      )}
    </motion.div>
  )
}

export const PushPage = (p: PageProps) => <Page kind="push" {...p} />
export const CoverPage = (p: PageProps) => <Page kind="cover" {...p} />

/** A solid white capsule, the page's primary button on the sky (Swift `.solidWhite()`): black label. */
export const solidWhite = "flex h-12 w-full items-center justify-center rounded-full bg-white text-black transition-transform active:scale-[0.97] disabled:opacity-40"
