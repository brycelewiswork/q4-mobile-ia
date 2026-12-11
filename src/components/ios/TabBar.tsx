import { Fragment, useEffect, useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { IconSettings } from "@tabler/icons-react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { MORPH_EASE, morphLine, morphRow } from "@/lib/morph"
import { isTabItem } from "@/store/useMoreMenuStore"
import { cn } from "@/lib/utils"
import { Initials, SELF_TINT } from "@/components/ios/list"
import { ANON, useStructure } from "@/store/useViewStore"

const BRAND = "var(--db-content-secondary)"
const LABEL_VIBRANT = "var(--db-label-vibrant-primary)"

export const TABS = [
  { id: "home", label: "Home", icon: "/phone/tab-home.svg", fill: "/phone/tab-home-fill.svg" },
  { id: "money", label: "Money", icon: "/phone/tab-money.svg", fill: "/phone/tab-money-fill.svg" },
  { id: "shifts", label: "Shifts", icon: "/phone/tab-shifts.svg", fill: "/phone/tab-shifts-fill.svg" },
  { id: "time", label: "Time", icon: "/phone/tab-time.svg", fill: "/phone/tab-time-fill.svg" },
  { id: "chat", label: "Messages", icon: "/phone/tab-chat.svg", fill: "/phone/tab-chat-fill.svg" },
] as const
export type TabId = (typeof TABS)[number]["id"]

function Mask({ src, color, w, h }: { src: string; color: string; w: number; h: number }) {
  return (
    <span
      aria-hidden
      className="block shrink-0 transition-colors duration-200"
      style={{
        width: w,
        height: h,
        backgroundColor: color,
        maskImage: `url(${src})`,
        WebkitMaskImage: `url(${src})`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }}
    />
  )
}

/**
 * The tab label (Figma 59710:6036, labeled tab bar): Plus Jakarta Sans SemiBold 10px, 1% tracking,
 * 13pt line, right under the 28pt icon with no gap. Takes the icon's color, so the selected tab's
 * label is brand too. Figma blends it hard-light over the glass; that blend can't see what the
 * glass draws, so it's left at normal.
 */
function TabLabel({ color, children }: { color: string; children: ReactNode }) {
  return (
    <span aria-hidden className="block whitespace-nowrap text-center text-[10px] font-semibold leading-[13px] tracking-[0.1px] transition-colors duration-200" style={{ color }}>
      {children}
    </span>
  )
}

/** Figma tab-bar `BG`: the glass sits 4px OUTSIDE the content box on every side. */
const GlassBacking = () => <IosGlass size="small" radius={999} className="absolute -inset-1" />

/**
 * Mirrors SwiftUI's `tabViewBottomAccessoryPlacement`: `expanded` floats above
 * the tab bar, `inline` sits inside the minimized tab bar.
 */
type AccessoryPlacement = "expanded" | "inline"

/** The accessory's inner row — shared by the glass bar and the half sheet's collapsed state. */
export function AccessoryContent({
  title,
  subtitle,
  inline,
  active,
  onOpen,
}: {
  title: string
  subtitle: string
  inline?: boolean
  /** Clocked in: shows the green active dot on the icon. */
  active?: boolean
  onOpen?: () => void
}) {
  return (
    <>
      {/* Icon + text open the half sheet; the trailing actions stay their own buttons. */}
      <button
        onClick={onOpen}
        aria-haspopup="dialog"
        aria-label={`${title}. ${subtitle}`}
        className="flex min-w-0 flex-1 items-center gap-2 text-left"
      >
        <span className="relative size-5 shrink-0">
          <img src="/phone/clock-stroke.svg" alt="" className="size-5" />
          {active && (
            <span
              aria-hidden
              data-active-dot
              className="absolute -right-[3px] -top-[3px] size-[9px] rounded-full bg-(--db-green-500) ring-[1.5px] ring-(--db-bg-grouped-secondary)"
            />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col tracking-[-0.43px]">
          <span className="truncate type-title-small text-(--db-label-vibrant-primary)">{title}</span>
          {!inline && <span className="truncate type-body-small text-(--db-label-secondary)">{subtitle}</span>}
        </span>
      </button>
      {!inline && (
        <div className="flex items-center gap-4">
          <button aria-label="Start break" className="active:opacity-60">
            <img src="/phone/break-solid.svg" alt="" className="size-6" />
          </button>
          <button aria-label="Start meal break" className="active:opacity-60">
            <img src="/phone/meal.svg" alt="" className="size-6 p-[2px]" />
          </button>
        </div>
      )}
    </>
  )
}

export function BottomAccessory({
  placement,
  title,
  subtitle,
  active,
  onOpen,
  className,
}: {
  placement: AccessoryPlacement
  title: string
  subtitle: string
  active?: boolean
  onOpen?: () => void
  className?: string
}) {
  const inline = placement === "inline"
  return (
    <IosGlass
      size="small"
      radius={999}
      className={cn(
        "flex h-12 items-center gap-2 pl-3 pr-4",
        inline && "h-[54px] min-w-0 flex-1",
        className,
      )}
    >
      <AccessoryContent title={title} subtitle={subtitle} inline={inline} active={active} onOpen={onOpen} />
    </IosGlass>
  )
}

export type MoreItem = { id: string; label: string; icon: ReactNode; /** A count of what is waiting, in a quiet pill at the end of the row. */ badge?: number; /** Its page is the one showing: the More item takes the selected look. */ active?: boolean; /** The icon More wears while this item's page is showing (28px, takes the brand color). */ activeIcon?: ReactNode; /** The page showing right now: tinted in the menu, without selecting More itself. */ current?: boolean; }

const MORE_ROW = 40
const MORE_HEAD = 48
/** The menu stops growing here and scrolls: it has to clear the status bar and the Dynamic Island. */
const MORE_MAX = 640
const MORE_PAD = 8
/** The air between the bar's glass and the menu above it. */
const MORE_GAP = 12

export function TabBar({
  tabs,
  dots,
  tab,
  onTab,
  minimized,
  onExpand,
  inlineAccessory,
  onAssistant,
  more,
  clock,
  faded,
}: {
  /** Which tabs this kind of user gets, in order. */
  tabs: readonly TabId[]
  /** A simple unread dot on a tab's icon. */
  dots?: Partial<Record<TabId, boolean>>
  /** Null when a page opened from More is showing: no tab is selected. */
  tab: TabId | null
  onTab: (t: TabId) => void
  minimized: boolean
  onExpand: () => void
  inlineAccessory: ReactNode
  onAssistant?: () => void
  /** The last item in the bar: opens a menu that the bar's own glass grows into. */
  /** Fades the whole bar out (the side menu is opening) and takes it out of reach. */
  faded?: boolean
  /** Employees: the Time Clock button, beside the bar. */
  clock?: { active: boolean; onOpen: () => void }
  more?: {
    items: MoreItem[]
    onSelect: (id: string) => void
    /** The top row: the profile avatar and name on the left (opens Account), the Settings gear on the right. */
    header?: { onProfile: () => void; onSettings: () => void }
  }
}) {
  const wire = useStructure()
  const [moreOpen, setMoreOpen] = useState(false)
  const lastTab = more?.items.reduce((n, m, i) => (isTabItem(m.id) ? i : n), -1) ?? -1
  const rowCount = (more?.items.length ?? 0) + (more?.header ? 2 : 0) + (lastTab >= 0 ? 1 : 0) + 1
  useEffect(() => {
    if (!moreOpen) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMoreOpen(false)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [moreOpen])
  const moreActive = !!more?.items.some((m) => m.active)
  const shown = tabs.map((id) => TABS.find((t) => t.id === id)!)
  const current = TABS.find((t) => t.id === tab) ?? TABS[0]
  return (
    <motion.div
      initial={false}
      animate={{ opacity: faded ? 0 : 1 }}
      transition={{ duration: 0.2 }}
      className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-4 px-[25px] pt-4"
      style={{ paddingBottom: "var(--safe-bottom)", pointerEvents: faded ? "none" : undefined }}
    >
      {minimized ? (
        <>
          <div className="relative size-[54px] shrink-0">
            <GlassBacking />
            <button
              onClick={onExpand}
              aria-label={`${current.label} tab, expand tab bar`}
              className="relative flex size-full items-center justify-center"
            >
              <Mask src={current.fill} color={BRAND} w={28} h={28} />
            </button>
          </div>
          {inlineAccessory}
        </>
      ) : (
        <div data-anno="tab-bar" className="relative flex min-w-0 flex-1 items-center px-[2px]">
          {/* Tapping anywhere outside the open menu puts it away. */}
          {moreOpen && <button aria-label="Close menu" tabIndex={-1} onClick={() => setMoreOpen(false)} className="absolute bottom-0 left-[-40px] -z-10 h-[1400px] w-[600px] cursor-default" />}
          <GlassBacking />
          {more && (
            // The menu opens in the space just above the bar, which stays as it is. Its glass never fades (that would make it refract nothing until the end of the fade): it grows from the More button's corner and is hidden by visibility once it has shrunk away.
            <motion.div
              initial={false}
              animate={{ scale: moreOpen ? 1 : 0.92, y: moreOpen ? 0 : 10 }}
              transition={{ duration: moreOpen ? 0.32 : 0.2, ease: MORPH_EASE }}
              className="absolute inset-x-[-4px] z-10"
              style={{ bottom: `calc(100% + ${MORE_GAP + 4}px)`, transformOrigin: "100% 100%", pointerEvents: moreOpen ? "auto" : "none", visibility: moreOpen ? "visible" : "hidden", transition: `visibility 0s linear ${moreOpen ? 0 : 0.2}s` }}
            >
              <IosGlass size="small" radius={28} className="absolute inset-0" />
              {/* The menu needs more body than the bar: a wash over the glass. */}
              <div aria-hidden className="absolute inset-0 rounded-[28px]" style={{ backgroundColor: "var(--ios-menu-wash, rgba(255,255,255,0.65))" }} />
              <ul
                role="menu"
                aria-label="More"
                className="relative flex flex-col overflow-y-auto overscroll-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                style={{ maxHeight: MORE_MAX, padding: MORE_PAD }}
              >
                {more.header && (
                  <motion.li initial={false} {...morphRow(moreOpen, 0, rowCount)} role="none" className="flex shrink-0 items-center justify-between pl-1" style={{ height: MORE_HEAD }}>
                    <button
                      onClick={() => {
                        setMoreOpen(false)
                        more.header?.onProfile()
                      }}
                      aria-haspopup="dialog"
                      aria-label="Account"
                      tabIndex={moreOpen ? 0 : -1}
                      className="flex h-10 min-w-0 items-center gap-2 rounded-full pl-1 pr-3 active:bg-(--db-fill-primary)"
                    >
                      {wire ? <Initials name={ANON.name} size={32} tint={SELF_TINT} /> : <img src="/phone/avatar.jpg" alt="" className="size-8 shrink-0 rounded-full object-cover" />}
                      <span className="truncate type-title-small text-(--db-label-vibrant-primary)">{wire ? ANON.name : "Bryce Lewis"}</span>
                    </button>
                    <button
                      onClick={() => {
                        setMoreOpen(false)
                        more.header?.onSettings()
                      }}
                      aria-haspopup="dialog"
                      aria-label="Settings"
                      tabIndex={moreOpen ? 0 : -1}
                      className="flex size-10 shrink-0 items-center justify-center rounded-full text-(--db-label-vibrant-primary) active:bg-(--db-fill-primary)"
                    >
                      <IconSettings size={24} stroke={1.75} />
                    </button>
                  </motion.li>
                )}
                {more.header && <motion.li initial={false} {...morphLine(moreOpen, 1, rowCount)} role="separator" className="mx-3 my-1 h-px shrink-0 bg-(--db-divider-non-opaque)" />}
                {more.items.map((m, i) => {
                  const at = i + (more.header ? 2 : 0) + (i > lastTab && lastTab >= 0 ? 1 : 0)
                  return (
                  <Fragment key={m.id}>
                  <motion.li initial={false} {...morphRow(moreOpen, at, rowCount)} role="none" className="shrink-0">
                    <button
                      role="menuitem"
                      tabIndex={moreOpen ? 0 : -1}
                      onClick={() => {
                        setMoreOpen(false)
                        more.onSelect(m.id)
                      }}
                      aria-current={m.current ? "page" : undefined}
                      className={cn("flex w-full items-center gap-3 rounded-full px-3 text-left type-body-medium text-(--db-label-vibrant-primary) active:bg-(--db-fill-primary)", (m.current || m.active) && "bg-(--db-fill-primary)")}
                      style={{ height: MORE_ROW }}
                    >
                      <span className="relative flex size-6 shrink-0 items-center justify-center">{m.icon}</span>
                      {m.label}
                      {!!m.badge && <span aria-label={`${m.badge} unread`} className="ml-auto flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-(--db-action-primary) px-1.5 type-label-medium tabular-nums text-(--db-content-on-primary)">{m.badge}</span>}
                    </button>
                  </motion.li>
                  {i === lastTab && <motion.li initial={false} {...morphLine(moreOpen, at + 1, rowCount)} role="separator" className="mx-3 my-1 h-px shrink-0 bg-(--db-divider-non-opaque)" />}
                  </Fragment>
                  )
                })}
                {/* The PIN panel: the clock-in PIN and the benefits link, in a container at the foot of the menu. */}
                <motion.li initial={false} {...morphRow(moreOpen, rowCount - 1, rowCount)} role="none" className="mt-3 shrink-0">
                  <div className="flex flex-col overflow-hidden rounded-[22px] bg-(--db-fill-tertiary)">
                    <div className="flex h-10 items-center justify-between px-4 type-body-medium text-(--db-label-vibrant-primary)">
                      <span>PIN</span>
                      <span className="font-[590] tabular-nums">3205</span>
                    </div>
                    <div aria-hidden className="mx-4 h-px bg-(--db-divider-non-opaque)" />
                    <button tabIndex={moreOpen ? 0 : -1} className="flex h-10 items-center px-4 text-left type-body-medium text-(--db-content-secondary) active:opacity-60">
                      Health insurance
                    </button>
                  </div>
                </motion.li>
              </ul>
            </motion.div>
          )}
          <div className="relative flex min-w-0 flex-1 items-center">
          {shown.map((t) => {
            // While the menu is open, More takes the selection and the current tab lets go of it (the page doesn't change).
            const active = tab === t.id && !moreOpen
            const color = active ? BRAND : LABEL_VIBRANT
            return (
              <button
                key={t.id}
                onClick={() => {
                  setMoreOpen(false)
                  onTab(t.id)
                }}
                aria-label={dots?.[t.id] ? `${t.label}, unread` : t.label}
                aria-current={active}
                className="relative flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center"
              >
                {active && (
                  <motion.span
                    layoutId="tab-selection"
                    transition={SPRING_FAST.snappy}
                    className="absolute -inset-x-[2px] inset-y-0 rounded-full bg-(--db-fill-primary)"
                  />
                )}
                <span className="relative flex flex-col items-center">
                  <span className="relative">
                    {/* Filled whether or not selected; the color marks the selected tab. */}
                    <Mask src={t.fill} color={color} w={28} h={28} />
                    {dots?.[t.id] && (
                      <span aria-hidden data-unread-dot className="absolute -right-[1px] top-[1px] size-[9px] rounded-full bg-(--db-destructive) ring-[1.5px] ring-(--db-bg-grouped-secondary)/80" />
                    )}
                  </span>
                  <TabLabel color={color}>{t.label}</TabLabel>
                </span>
              </button>
            )
          })}
          {more && (
            <button
              onClick={() => setMoreOpen((o) => !o)}
              aria-haspopup="menu"
              aria-expanded={moreOpen}
              aria-label="More"
              className="relative flex h-[54px] min-w-0 flex-1 flex-col items-center justify-center"
            >
              {(moreActive || moreOpen) && (
                <motion.span layoutId="tab-selection" transition={SPRING_FAST.snappy} className="absolute -inset-x-[2px] inset-y-0 rounded-full bg-(--db-fill-primary)" />
              )}
              <span className="relative flex flex-col items-center">
                <Mask src="/phone/tab-more-fill.svg" color={moreActive || moreOpen ? BRAND : LABEL_VIBRANT} w={28} h={28} />
                <TabLabel color={moreActive || moreOpen ? BRAND : LABEL_VIBRANT}>More</TabLabel>
              </span>
            </button>
          )}
          </div>
        </div>
      )}
      {/* Employees: the Time Clock button, a button of its own beside the bar (where managers have the assistant). */}
      {clock && (
        <div className="relative flex size-[54px] shrink-0 items-center justify-center">
          <GlassBacking />
          <button onClick={clock.onOpen} aria-haspopup="dialog" aria-label={clock.active ? "Time clock, clocked in" : "Time clock"} className="relative flex size-full items-center justify-center">
            <span className="relative size-7">
              <Mask src="/phone/clock-stroke.svg" color={LABEL_VIBRANT} w={28} h={28} />
              {clock.active && <span aria-hidden className="absolute -right-[1px] top-[1px] size-[9px] rounded-full bg-(--db-green-500) ring-[1.5px] ring-(--db-bg-grouped-secondary)/80" />}
            </span>
          </button>
        </div>
      )}
      {/* Employees don't get the assistant: no handler, no button. */}
      {onAssistant && (
        <div className="relative flex size-[54px] shrink-0 items-center justify-center">
          <GlassBacking />
          <button onClick={onAssistant} aria-haspopup="dialog" className="relative flex size-full items-center justify-center" aria-label="Assistant">
            <img src="/phone/tab-assistant-fill.svg" alt="" className="size-7" />
          </button>
        </div>
      )}
    </motion.div>
  )
}

