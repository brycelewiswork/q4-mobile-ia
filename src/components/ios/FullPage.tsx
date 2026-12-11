import { useEffect, type ReactNode } from "react"
import { motion } from "motion/react"
import { IconChevronLeft } from "@tabler/icons-react"
import { EdgeBlur } from "@/components/ios/EdgeBlur"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * A full-screen page pushed over the app, like a navigation push (not a sheet): it slides in from the
 * right, covers the toolbar and the tab bar, and comes back with the glass back button (or Escape).
 * Its layer is above the nav (20) and below the status bar (40), so the clock and battery stay visible.
 * Mount it inside AnimatePresence so the slide-out plays.
 */
export function FullPage({ title, subtitle, fill, onBack, children, action, leadingTitle, bg = "var(--ios-page)", actionTint, footer, instant }: { /** Appears in place instead of sliding in: it replaces a look-alike already on screen (the Inbox field's rising chat). */ instant?: boolean; /** Anchored to the bottom over the scrolling content (a chat field), 28pt from the screen edges; the content scrolls clear of it. */ footer?: ReactNode; /** Tints the action's glass (a primary action). */ actionTint?: string; title: string; /** Title sits at the left beside the back button, at headline size (Figma Inbox), instead of centered. */ leadingTitle?: boolean; /** Page background: a color token such as var(--ios-page-plain), never a literal, so dark mode follows. */ bg?: string; /** A smaller line under the title (e.g. the day). */ subtitle?: string; /** The content fills the screen below the header and does its own scrolling (a chart), instead of the page scrolling. */ fill?: boolean; onBack: () => void; children: ReactNode; /** A glass button at the right of the header (e.g. a checkmark to confirm). */ action?: ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onBack()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onBack])

  return (
    <motion.div
      initial={instant ? false : { x: "100%" }}
      animate={{ x: 0 }}
      exit={{ x: "100%" }}
      transition={{ type: "spring", ...SPRING_FAST.snappy }}
      role="dialog"
      aria-label={title}
      className="absolute inset-0 z-[30]"
      // So its hairlines pick the right strength (sketch.css): white pages are cards, the rest are the gray page.
      data-surface={/secondary|card/.test(bg) ? "card" : "gray"}
      style={{ backgroundColor: bg }}
    >
      <div
        className={cn("[scrollbar-width:none] absolute inset-0 px-4 [&::-webkit-scrollbar]:hidden", fill ? "flex flex-col overflow-hidden" : "overflow-y-auto")}
        // With a footer, the last row scrolls up past its 50pt field plus 16pt of air.
        style={{ paddingTop: "calc(var(--safe-top) + 54px)", paddingBottom: footer ? "calc(var(--safe-bottom) + 66px)" : "calc(var(--safe-bottom) + 24px)" }}
      >
        {children}
      </div>

      <EdgeBlur top={{ strength: 24, steps: 6, height: "calc(var(--safe-top) + 64px)" }} bottom={footer ? { strength: 16, steps: 5, height: "calc(var(--safe-bottom) + 72px)" } : false} />
      {footer && (
        // Rests on the safe area, level with where the tab bar sits.
        <div className="absolute inset-x-[28px] z-10" style={{ bottom: "var(--safe-bottom)" }}>
          {footer}
        </div>
      )}

      <FullPageHeader title={title} subtitle={subtitle} leadingTitle={leadingTitle} onBack={onBack} action={action} actionTint={actionTint} />
    </motion.div>
  )
}

/** The page's top bar: the glass back button, the title (centered or leading) and an optional glass action. */
export function FullPageHeader({ title, subtitle, leadingTitle, onBack, action, actionTint }: { title: string; subtitle?: string; leadingTitle?: boolean; onBack: () => void; action?: ReactNode; actionTint?: string }) {
  return (
    <div className="absolute inset-x-4 z-10 flex h-11 items-center justify-center" style={{ top: "var(--safe-top)" }}>
      <IosGlass size="small" radius={999} className="absolute left-0 flex size-11 items-center justify-center">
        <button onClick={onBack} aria-label="Back" className="flex size-9 items-center justify-center rounded-full text-(--ios-label)">
          <IconChevronLeft size={24} stroke={2} />
        </button>
      </IosGlass>
      {/* Leading titles, Figma: 10pt after the 44pt back button, plus 2pt of the title frame's own inset. */}
      {leadingTitle && subtitle ? (
        // A conversation (Figma 408:44342): title/medium over label/medium, both bold.
        <div className="absolute left-14 right-14 min-w-0">
          <h2 className="truncate type-title-medium text-(--ios-label)">{title}</h2>
          <p className="-mt-1 truncate type-label-medium-emphasized text-(--db-label-secondary)">{subtitle}</p>
        </div>
      ) : leadingTitle ? (
        <h2 className="absolute left-14 type-headline-small text-(--ios-label)">{title}</h2>
      ) : (
        <div className="text-center tracking-[-0.43px]">
          <h2 className="type-body-large-emphasized text-(--ios-label)">{title}</h2>
          {subtitle && <p className="type-body-small text-(--ios-label-secondary)">{subtitle}</p>}
        </div>
      )}
      {action && (
        <IosGlass size="small" radius={999} accent={actionTint} className="absolute right-0 flex size-11 items-center justify-center">
          {action}
        </IosGlass>
      )}
    </div>
  )
}
