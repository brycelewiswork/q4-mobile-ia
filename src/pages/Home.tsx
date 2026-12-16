import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { useFollowDeviceOnce } from "@/lib/theme"
import { useElasticScroll } from "@/hooks/useElasticScroll"
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "motion/react"
import { IconCheck, IconChevronRight, IconX, IconCurrencyDollar, IconCalendarEvent, IconCalendarPlus, IconCalendarCheck, IconDots, IconCalendarWeekFilled, IconCoinFilled, IconChecklist, IconPigMoney, IconChevronLeft, IconSettings, IconCoin, IconCalendarClock, IconHeadset, IconStar, IconNotebook, IconReportMoney, IconUserPlus, IconPlus, IconSearch, IconUsers, IconSelector, IconUser, IconWalk, IconCashBanknoteFilled, IconUserSearch, IconAdjustments } from "@tabler/icons-react"
import { IosFrame } from "@/components/ios/IosFrame"
import { HalfSheet, OverlayRoot } from "@/components/ios/HalfSheet"
import { NextShiftSheet } from "@/components/ios/NextShiftSheet"
import { EventSheet } from "@/components/ios/EventSheet"
import { PrototypeSheet } from "@/components/ios/PrototypeSheet"
import { useEventSheetStore } from "@/store/useEventSheetStore"
import { MonthCalendar } from "@/components/ios/MonthCalendar"
import { MyShiftsView, TimeRange } from "@/components/ios/MyShiftsPage"
import { ClockLocationStep } from "@/components/ios/ClockLocationStep"
import { PrototypeFooter } from "@/components/ios/PrototypeFooter"
import { UserTypeToggle } from "@/components/ios/UserTypeToggle"
import { canSwitchLocation, useUserTypeStore } from "@/store/useUserTypeStore"
import { AddEventSheet } from "@/components/ios/AddEventSheet"
import { AddShiftSheet } from "@/components/ios/AddShiftSheet"
import { AssistantSheet } from "@/components/ios/AssistantSheet"
import { ContextMenu } from "@/components/ios/ContextMenu"
import { TextMorph } from "torph/react"
import { ExpandSurface, boxOf, rectOf, type Box, type Rect } from "@/components/ExpandSurface"
import { LocationMenu } from "@/components/ios/LocationMenu"
import { TimeClockContent, sheetHeightFor } from "@/components/ios/TimeClockContent"
import { FullPage } from "@/components/ios/FullPage"
import { TimeCardSheet } from "@/components/ios/TimeCardSheet"
import { HOME_PAGE_TITLES, HomePage, ManagerLogSearch, TaskTick, doneByLine, type HomePageId } from "@/pages/HomePages"
import { taskKey, useTasksStore } from "@/store/useTasksStore"
import { ProfileSheet } from "@/components/ios/ProfileSheet"
import { CustomizeMenuSheet } from "@/components/ios/CustomizeMenuSheet"
import { inMenuOrder, useMoreMenuStore } from "@/store/useMoreMenuStore"
import { InboxAskField, InboxPage } from "@/components/ios/InboxPage"
import { TipPopover } from "@/components/ios/TipPopover"
import { GetMoreCards } from "@/components/ios/GetMoreCards"
import { SalesLaborChart } from "@/components/ios/SalesLaborChart"
import { LABOR_TARGET, laborDays, laborProjection, laborShare } from "@/data/labor"
import { salesWeek } from "@/data/sales"
import { TeamHealthCard } from "@/components/ios/TeamHealthCard"
import { AssistantIdeas } from "@/components/ios/AssistantIdeas"
import { InboxTopCard } from "@/components/ios/InboxTopCard"
import { useHomeStyleStore } from "@/store/useHomeStyleStore"
import { Intro, useIntroTimer } from "@/components/ios/Intro"
import { useIntroStore } from "@/store/useIntroStore"
import { useAssistantStore } from "@/store/useAssistantStore"
import { ASSISTANT_IDEAS, MULTI_ASSISTANT_IDEAS } from "@/data/ideas"
import { InboxViewSheet } from "@/components/ios/InboxViewSheet"
import { useInboxViewStore } from "@/store/useInboxViewStore"
import { InboxChat } from "@/components/ios/InboxChat"
import { InboxTasks } from "@/components/ios/InboxTasks"
import { inboxConvo } from "@/data/inboxChat"
import { notesFor, type InboxTarget } from "@/data/inbox"
import { PAGES } from "@/components/ios/ProfilePages"
import { SearchBar } from "@/components/ios/SearchBar"
import { TABS, TabBar, type TabId } from "@/components/ios/TabBar"
import { IpadSidebar, SIDEBAR_SPRING, SIDEBAR_W, SidebarLocationBody, SidebarToggle } from "@/components/ios/IpadSidebar"
import { Squircle } from "@/components/squircle"
import { UpdatesList, UpdatesStack } from "@/components/ios/UpdatesStack"
import { VersionedSection } from "@/components/ios/VersionedSection"
import { useHeroChartStore, HERO_CHARTS } from "@/store/useHeroChartStore"
import { HomeSectionTitle } from "@/components/ios/list"
import { EdgeBlur } from "@/components/ios/EdgeBlur"
import { IosGlass } from "@/components/ios/IosGlass"
import { DEMO_TODAY, MONTHS } from "@/lib/dates"
import { useNowHours } from "@/lib/useNowHours"
import { presence, presenceLabel } from "@/data/presence"
import { initialsOf } from "@/lib/avatar"
import { Avatar } from "@/components/ios/Avatar"
import { MorphIcon } from "@/components/ui/morph-icon"
import { ICON_NODES } from "@/lib/icon-nodes"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { NO_FILTERS, TimeFilterSheet, type FilterKind, type TimeFilters } from "@/components/ios/TimeFilterSheet"
import { DashboardEditContext, DashboardWidget } from "@/components/DashboardEdit"
import { ShiftsCard } from "@/components/ios/ShiftsCard"
import { Carousel } from "@/components/ios/Carousel"
import { SchedulePage } from "@/components/ios/SchedulePage"
import { HomeGradient, HomeHeader } from "@/components/ios/HomeHeader"
import { GET_MORE_OAM, posItem, type GetMoreItem } from "@/data/getMore"
import { useGetMoreStore } from "@/store/useGetMoreStore"
import { AddWidgetsSheet } from "@/components/ios/AddWidgetsSheet"
import { ChatPage, ConversationPage, MessagesSplit, MoneyPage, ShiftsPage, TimePage, type ConvoRow } from "@/pages/TabPages"
import { HOUR_LABELS, LOCATIONS, MULTI_HEADER, nextShiftAnywhere, nextShiftCard, myMonthShifts, shortLocationName, eventsByDay, recentLog, upcomingTasks, type Location, type ScheduledShift, type SegmentId } from "@/data/locations"
import { OpenLocationContext, ScopeContext, useLocation, useLocationStore, useScope } from "@/store/useLocationStore"
import { Initials, ListRow, SELF_TINT, UpDownChevron } from "@/components/ios/list"
import { ANON, useLocName, useLocTitle, useStructure, useViewStore } from "@/store/useViewStore"
import { Bar, WireCard, WireList } from "@/components/wire/Wire"
import { seedClock, useClock, useTimeClockStore } from "@/store/useTimeClockStore"
import { useResetState } from "@/store/useResetStore"
import { useScrollTopStore } from "@/store/useScrollTopStore"
import { pendingFor, useRequestsStore } from "@/store/useRequestsStore"
import { MyShiftScreen } from "@/myshift/MyShiftScreen"
import { TimeClockAccessory } from "@/myshift/TimeClockAccessory"
import { useMyShiftStore } from "@/myshift/store"

type View = "employee" | "manager"
type ScrollHandler = (e: React.UIEvent<HTMLDivElement>) => void

const money = (n: number) => `$${n.toLocaleString("en-US")}`

function Card({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <Squircle as="div" cornerRadius={26} className={cn("bg-(--db-bg-grouped-secondary)", className)}>
      {children}
    </Squircle>
  )
}

/** Grouped-list card: rows with inset dividers, or an empty message. */
function ListCard({
  rows,
  empty,
  title,
}: {
  rows: { key: string; title: string; detail: string; /** A small line under the title, e.g. the location it belongs to. */ tag?: string; /** A second line under the title, in gray. */ sub?: string }[]
  empty: ReactNode
  /** The card's own title, inside it at the top left (as Task Manager and Manager Log carry theirs), for a section that is just this one card. */
  title?: string
}) {
  const head = title && <p className={cn(CARD_TITLE, "min-h-11 px-4 pb-1 pt-3")}>{title}</p>
  if (rows.length === 0) {
    if (head) return <Card className="overflow-hidden">{head}<p className="flex h-[62px] items-center justify-center gap-2 text-(--db-label-secondary)">{empty}</p></Card>
    return <Card className="flex h-[62px] items-center justify-center gap-2 text-(--db-label-secondary)">{empty}</Card>
  }
  return (
    <Card className="overflow-hidden">
      {head}
      {rows.map((r, i) => (
        <div
          key={r.key}
          className={cn(
            "flex min-h-[52px] items-center justify-between gap-3 px-4 py-2",
            i > 0 && "border-t border-(--db-divider-non-opaque)",
          )}
        >
          <span className="min-w-0">
            {/* Designbase iOS Body for the line itself, Subheadline for everything under and beside it. */}
            <span className="type-body-large block text-(--db-label-vibrant-primary)">{r.title}</span>
            {r.sub && <span className="type-body-medium block truncate text-(--db-label-secondary)">{r.sub}</span>}
            {r.tag && <span className="type-body-medium block truncate text-(--db-label-secondary)">{r.tag}</span>}
          </span>
          {r.detail && <span className="type-body-medium shrink-0 text-(--db-label-secondary)">{r.detail}</span>}
        </div>
      ))}
    </Card>
  )
}

/** Manager log, moved here from Settings: a full-width widget of the latest notes, newest first. */
/** A list card's own title, at its top left: tapping it opens the whole list (in place of a See all). */
function CardTitleButton({ title, onOpen }: { title: string; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className={cn(CARD_TITLE, "min-h-11 w-full px-4 pb-1 pt-3 text-left active:opacity-60")}>
      {title}
    </button>
  )
}

/** Skeleton rows for a list card in the structure cut, under its real title. */
function WireRows({ rows, trailing }: { rows: number; trailing?: boolean }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="px-4" aria-hidden>
          <div className={cn("flex items-center gap-3 py-3", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
            <span className="flex min-w-0 flex-1 flex-col gap-[7px]">
              <Bar w="55%" h={12} />
              <Bar w="35%" h={10} />
            </span>
            {trailing && <Bar w={44} h={12} />}
          </div>
        </div>
      ))}
    </>
  )
}

/** The dashboard's Task Manager: the first few tasks, tickable, under a title that opens the whole list. */
function TaskManagerWidget({ scope, onOpen }: { scope: Location[]; onOpen: () => void }) {
  const wire = useStructure()
  const locName = useLocName()
  const doneMap = useTasksStore((s) => s.done)
  const toggle = useTasksStore((s) => s.toggle)
  const all = scope.length > 1
  // Several locations: one list of what is due soonest, each task tagged with its location. One location: its first few.
  const shown = all ? upcomingTasks(scope, 4) : scope[0].tasks.slice(0, 3).map((t) => ({ ...t, loc: scope[0] }))
  return (
    <section>
      <Card className="overflow-hidden">
        <CardTitleButton title="Task Manager" onOpen={onOpen} />
        {wire ? (
          <WireRows rows={3} trailing />
        ) : (
          shown.map((t, i) => {
            const done = doneMap[taskKey(t.loc, t.id)] ?? t.done
            return (
              <ListRow key={`${t.loc.id}:${t.id}`} first={i === 0} onClick={() => toggle(taskKey(t.loc, t.id), done)} leading={<TaskTick done={done} />} title={t.title} subtitle={[all ? locName(t.loc) : null, doneByLine(t, done)].filter(Boolean).join(" · ") || undefined} titleClassName={done ? "text-(--db-label-secondary) line-through" : undefined} trailing={<span className="type-body-medium">{t.due}</span>} />
            )
          })
        )}
      </Card>
    </section>
  )
}

function ManagerLogWidget({ scope, onOpen }: { scope: Location[]; onOpen: () => void }) {
  const wire = useStructure()
  const locName = useLocName()
  const all = scope.length > 1
  // The three newest notes; with several locations, each is tagged with where it is.
  const notes = recentLog(scope, 3)
  return (
    <section>
      <Card className="overflow-hidden">
        <CardTitleButton title="Manager Log" onOpen={onOpen} />
        {wire ? (
          <WireRows rows={2} />
        ) : notes.length === 0 ? (
          <p className="flex h-[62px] items-center justify-center type-body-large text-(--db-label-secondary)">No notes yet</p>
        ) : (
          <button onClick={onOpen} aria-label="Open the manager log" className="block w-full text-left active:bg-(--db-fill-tertiary)">
            {notes.map((e, i) => (
              <div key={`${e.loc.id}:${e.when}${e.author}`} className={cn("px-4 py-3 tracking-[-0.43px]", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate type-title-small text-(--db-label-vibrant-primary)">{e.author}</span>
                  <span className="shrink-0 type-body-small text-(--db-label-secondary)">{e.when}</span>
                </div>
                <p className="line-clamp-2 pt-[2px] type-body-medium text-(--db-label-vibrant-primary)">{e.note}</p>
                {all && <p className="truncate pt-[2px] type-body-small text-(--db-label-secondary)">{locName(e.loc)}</p>}
              </div>
            ))}
          </button>
        )}
      </Card>
    </section>
  )
}

const EventsSection = ({ scope, className }: { scope: Location[]; className?: string }) => {
  const wire = useStructure()
  const locName = useLocName()
  const all = scope.length > 1
  return (
  <section className={className}>
    {/* The section is this one card, so its title sits inside it, like Task Manager's and Manager Log's. */}
    {wire && <HomeSectionTitle>Events</HomeSectionTitle>}
    {wire ? <WireList rows={3} avatar={false} trailing /> : <EventsCard scope={scope} all={all} locName={locName} />}
  </section>
  )
}

/**
 * The week's events grouped under their day, each with its start over its end on the right, as the Schedule and My
 * Shifts lists set them. Several locations: just the next four, each tagged with where it is.
 */
function EventsCard({ scope, all, locName }: { scope: Location[]; all: boolean; locName: (l: Location) => string }) {
  const days = eventsByDay(scope, all ? 4 : Infinity)
  const openEvent = useEventSheetStore((st) => st.open)
  if (days.length === 0) return <ListCard title="Events" rows={[]} empty={<span className="type-body-large">No events this week</span>} />
  return (
    <Card className="overflow-hidden pb-1">
      <p className={cn(CARD_TITLE, "min-h-11 px-4 pb-1 pt-3")}>Events</p>
      {days.map((d) => (
        <div key={d.label}>
          <p className="px-4 pb-1 pt-2 type-body-medium-emphasized text-(--db-label-secondary)">{d.label}</p>
          {d.events.map((e, i) => (
            // The whole row opens the event's sheet; the press fill runs edge to edge, the divider stays inset.
            <button
              type="button"
              key={`${e.loc.id}:${e.title}`}
              onClick={() => openEvent({ ...e, dayLabel: d.label })}
              className="block w-full px-4 text-left active:bg-(--db-fill-tertiary)"
            >
              <span className={cn("flex min-h-[52px] items-start justify-between gap-3 py-2", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
                <span className="min-w-0">
                  <span className="block truncate type-body-large text-(--db-label-vibrant-primary)">{e.title}</span>
                  {all && <span className="block truncate type-body-medium text-(--db-label-secondary)">{locName(e.loc)}</span>}
                </span>
                <TimeRange start={e.start} end={e.end} />
              </span>
            </button>
          ))}
        </div>
      ))}
    </Card>
  )
}

// ---------------------------------------------------------------------------
// Toolbar
// ---------------------------------------------------------------------------

/** The status dot on a toolbar icon (the bell's unread, the clock's clocked-in): the same 8pt dot in the same spot on
 *  both 24pt icons, centred 4pt from the top and right, so the two line up side by side. */
function ToolbarBadge({ className }: { className: string }) {
  return <span aria-hidden className={cn("absolute right-0 top-0 size-2 rounded-full", className)} />
}

/** The Inbox: an outline tray seen from slightly above (like Apple Calendar's), drawn on the 24pt grid at the toolbar's
 *  1.75 stroke so it sits with the other outline icons. */
function TrayIcon({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg aria-hidden width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" className={className}>
      <path d="M7.2 5h9.6l4.2 6v5.5a2.5 2.5 0 0 1-2.5 2.5H5.5A2.5 2.5 0 0 1 3 16.5V11z" />
      <path d="M3 11h5.5a3.5 2.5 0 0 0 7 0H21" />
    </svg>
  )
}

function BellButton({ unread, onClick, ref }: { unread: number; onClick: () => void; ref?: (el: HTMLButtonElement | null) => void }) {
  return (
    <button
      ref={ref}
      onClick={onClick}
      aria-haspopup="dialog"
      className="flex size-9 items-center justify-center rounded-full"
      aria-label={unread ? `Inbox, ${unread} unread` : "Inbox"}
    >
      <span className="relative size-6">
        <TrayIcon className="text-(--db-label-vibrant-primary)" />
        {unread > 0 && (
          <ToolbarBadge className="bg-(--db-destructive)" />
        )}
      </span>
    </button>
  )
}

/**
 * The location title: wraps to two lines, then shrinks its box to the widest line. That leaves the
 * chevron parked right after the text and vertically centered on the whole title, however it wraps.
 */
function TitleText({ text, centered = true }: { text: string; centered?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.width = ""
      const range = document.createRange()
      range.selectNodeContents(el)
      const rects = [...range.getClientRects()]
      if (!rects.length) return
      const scale = el.getBoundingClientRect().width / el.offsetWidth || 1
      const w = Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left))
      el.style.width = `${Math.ceil(w / scale) + 1}px`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el.parentElement!)
    return () => ro.disconnect()
  }, [text])
  return (
    <span ref={ref} className={cn("line-clamp-2 min-w-0 type-title-large", centered ? "text-center" : "text-left")}>
      {text}
    </span>
  )
}

function Toolbar({ editDone, title: titleOverride, subtitle, loc, unread, actions, hideBell, leading, hideProfile, canSwitch, onClock, clockActive, showClock, onTitle, onProfile, onBell, bellRef }: { /** The bell, for the popover that points at it. */ bellRef?: (el: HTMLButtonElement | null) => void; /** Replaces the location title (Home is an overview, so it names its scope instead). */ /** Customize Dashboard is on: the whole right side becomes one check button that finishes it. */ editDone?: () => void; title?: string; /** The location, under the title, for pages scoped to one: tapping it switches. */ subtitle?: string; view?: View; loc: Location; unread: number; /** Per-tab actions, shown at the left of the top-right cluster. */ actions?: ReactNode; /** Drop the bell on tabs that don't want it (Chat). */ hideBell?: boolean; /** Shown before the title (iPad: the sidebar toggle once the sidebar is hidden). */ leading?: ReactNode; /** The avatar lives in the sidebar instead (iPad). */ hideProfile?: boolean; /** Only users with several locations get the location switcher. */ canSwitch?: boolean; /** Show the owner/manager time clock button (Home only). */ showClock?: boolean; /** Owner/manager time clock button: opens the same half sheet the accessory does. */ onClock?: () => void; clockActive?: boolean; onTitle: () => void; onProfile: () => void; onBell: () => void }) {
  const wire = useStructure()
  const storeTitle = useLocTitle(loc)
  const title = titleOverride ?? storeTitle
  // The title is centered between a leading button and the actions; with no button at the left (employees) it takes that place instead.
  const centered = !!leading
  return (
    <div
      className={cn("absolute inset-x-4 z-20 grid items-start gap-3 pb-[10px]", centered ? "grid-cols-[1fr_minmax(0,auto)_1fr]" : "grid-cols-[minmax(0,1fr)_auto]")}
      style={{ top: "var(--safe-top)" }}
    >
      {centered && (
        <div className="flex min-w-0 items-center justify-start gap-3">
          {leading}
        </div>
      )}
      <div className={cn("flex min-w-0", centered ? "justify-center" : "justify-start")}>
        <button
          onClick={canSwitch ? onTitle : undefined}
          aria-haspopup={canSwitch ? "menu" : undefined}
          data-anno="location-title"
          disabled={!canSwitch}
          className={cn("flex h-11 min-w-0 items-center tracking-[-0.43px] text-(--db-label-vibrant-primary)", centered ? "justify-center" : "justify-start")}
        >
          {subtitle ? (
            <span className={cn("flex min-w-0 flex-col justify-center", centered ? "items-center" : "items-start")}>
              <span className="max-w-full truncate type-title-large">{title}</span>
              <span className="flex max-w-full items-center type-body-small text-(--db-label-secondary)">
                <span className="truncate">{subtitle}</span>
                {canSwitch && <IconSelector size={14} stroke={2.5} className="ml-[2px] shrink-0" />}
              </span>
            </span>
          ) : (
            <>
              <TitleText text={title} centered={centered} />
              {canSwitch && <IconSelector size={17} stroke={2.5} className="ml-[3px] shrink-0 text-(--db-label-secondary)" />}
            </>
          )}
        </button>
      </div>
      <div className="flex shrink-0 items-center justify-end gap-[10px]">
        {editDone ? (
          <button onClick={editDone} aria-label="Done customizing" className="flex size-11 items-center justify-center rounded-full bg-(--db-action-primary) text-(--db-content-on-primary) shadow-[0_6px_16px_rgba(143,85,229,0.4),0_2px_4px_rgba(0,0,0,0.12)] active:opacity-85">
            <IconCheck size={24} stroke={2.5} />
          </button>
        ) : (<>
        {/* Like iOS: every action beside the bell shares ONE glass container. Buttons are 36pt on an 8pt gap, so icons sit 44pt apart (the Figma 18pt gap read wide for a group). */}
        {(actions || showClock || !hideBell) && (
        <IosGlass size="small" radius={999} className="flex h-11 items-center justify-center gap-2 px-1">
          {actions}
          {/* The time clock up here (owners and managers on a phone, everyone on a tablet): the clock icon, with the green dot while clocked in. */}
          {showClock && (
            <button onClick={onClock} aria-haspopup="dialog" className="flex size-9 items-center justify-center rounded-full active:opacity-60" aria-label="Time clock">
              <span className="relative size-6">
                <img src="/phone/clock-stroke.svg" alt="" className="size-6" />
                {clockActive && <ToolbarBadge className="bg-(--db-green-500)" />}
              </span>
            </button>
          )}
          {!hideBell && <BellButton ref={bellRef} unread={unread} onClick={onBell} />}
        </IosGlass>
        )}
        </>)}
        {!editDone && !hideProfile && (
          <IosGlass size="small" radius={999} className="flex size-11 items-center justify-center">
            <button onClick={onProfile} aria-label="Profile and settings" aria-haspopup="dialog" data-anno="profile" className="size-[42px] rounded-full">
              {wire ? <Initials name={ANON.name} size={42} tint={SELF_TINT} /> : <img src="/phone/avatar.jpg" alt="" className="size-full rounded-full object-cover" />}
            </button>
          </IosGlass>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Scroll container shared by both dashboards. Re-keyed per location so the
// content cross-fades when the switcher changes.
// ---------------------------------------------------------------------------

function ScreenScroll({
  locationId,
  onScroll,
  top,
  className,
  fade = true,
  backdrop,
  scrollToTop,
  children,
}: {
  /** A counter: each time it moves on, the scroller glides back to the top (a repeat tap on its tab). */
  scrollToTop?: number
  /**
   * Drawn behind the scroller, not in it (Home's gradient). It scrolls away with the page but never follows a pull past
   * the top, whether the prototype's rubber band or the browser's own: only the content stretches.
   */
  backdrop?: ReactNode
  locationId: string
  onScroll: ScrollHandler
  top: number
  className?: string
  /** Cross-fade in on mount. Off for pages with glass: an opacity < 1 ancestor stops it refracting until the fade ends. */
  fade?: boolean
  children: ReactNode
}) {
  // Room for the floating tab bar on a phone (the bar minimizes on scroll down, and the clock accessory folds into it, so the end of the page only clears the bar): the last card ends about 22pt above it. An iPad has neither.
  const tablet = useViewStore((s) => s.device === "tablet")
  const back = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const lastTopSignal = useRef(scrollToTop)
  useEffect(() => {
    if (scrollToTop === lastTopSignal.current) return
    lastTopSignal.current = scrollToTop
    box.current?.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
  }, [scrollToTop, reduced])
  const scroller = (
    <motion.div
      ref={box}
      key={locationId}
      initial={fade ? { opacity: 0 } : false}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.2 }}
      onScroll={(e) => {
        // Follows scrolling down only: an overscroll at the top (negative scrollTop on iOS) leaves it in place.
        if (back.current) back.current.style.translate = `0 ${-Math.max(0, e.currentTarget.scrollTop)}px`
        onScroll(e)
      }}
      className={cn(
        "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 absolute inset-0 flex flex-col overflow-y-auto px-4",
        className,
      )}
      style={{
        paddingTop: `calc(var(--safe-top) + ${top}px)`,
        paddingBottom: `calc(var(--safe-bottom) + ${tablet ? 32 : 80}px)`,
      }}
    >
      {children}
    </motion.div>
  )
  if (!backdrop) return scroller
  return (
    <>
      <div ref={back} key={`${locationId}:backdrop`} aria-hidden className="pointer-events-none absolute inset-x-0 top-0">
        {backdrop}
      </div>
      {scroller}
    </>
  )
}

/**
 * Two columns for a wide screen (iPad landscape): a fixed-width side with the headline content, and a scrolling
 * side with everything else. Each column scrolls on its own; the toolbar floats over both.
 */
function SplitScroll({ locationId, onScroll, gap, left, right }: { locationId: string; onScroll: ScrollHandler; gap?: string; left: ReactNode; right: ReactNode }) {
  const col = "[scrollbar-width:none] [&::-webkit-scrollbar]:hidden [&>*]:shrink-0 flex flex-col overflow-y-auto"
  const pad = { paddingTop: "calc(var(--safe-top) + 66px)", paddingBottom: "calc(var(--safe-bottom) + 32px)" }
  return (
    <motion.div key={locationId} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.2 }} className="absolute inset-0 flex">
      <div className={cn(col, "w-[380px] shrink-0 pl-4 pr-2", gap)} style={pad}>{left}</div>
      <div onScroll={onScroll} className={cn(col, "min-w-0 flex-1 pl-2 pr-4", gap)} style={pad}>{right}</div>
    </motion.div>
  )
}

// ---------------------------------------------------------------------------
// Manager dashboard
// ---------------------------------------------------------------------------

const SEGMENTS = [
  { id: "people", Icon: IconUser, label: "Employees", fmt: (n: number) => String(n) },
  { id: "sales", Icon: IconCurrencyDollar, label: "Sales", fmt: (n: number) => `$${(n / 1000).toFixed(1)}k` },
  { id: "traffic", Icon: IconWalk, label: "Foot traffic", fmt: (n: number) => String(n) },
] as const satisfies readonly { id: SegmentId; Icon: unknown; label: string; fmt: (n: number) => string }[]

function StatusWidget({ scope }: { scope: Location[] }) {
  const wire = useStructure()
  const [seg, setSeg] = useState<SegmentId>("people")
  if (wire) {
    // The card's shape without its content: the title, the three-way switch, and a row of hours each with a figure over a plan.
    return (
      <div data-anno="status">
        <Card className="overflow-hidden p-4 tracking-[-0.43px]">
          <div className="flex items-end justify-between">
            <div>
              <p className="type-body-large-emphasized text-(--db-label-vibrant-primary)">Status</p>
              <Bar w={64} h={10} className="mt-[5px]" />
            </div>
            <span aria-hidden className="flex h-8 w-[131px] items-center justify-around rounded-full bg-(--db-fill-tertiary) px-2">
              {[0, 1, 2].map((i) => <span key={i} className={cn("size-4 rounded-full", i === 0 ? "bg-(--db-label-tertiary)" : "bg-(--db-fill-primary)")} />)}
            </span>
          </div>
          <div aria-hidden className="mt-4 flex gap-2 overflow-hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <div key={i} className="flex w-12 shrink-0 flex-col items-center gap-3">
                <Bar w={i === 0 ? 30 : 22} h={14} />
                <div className="flex flex-col items-center gap-[6px]">
                  <Bar w={26} h={14} className="bg-(--db-fill-primary)" />
                  <Bar w={20} h={10} className="bg-(--db-fill-tertiary)" />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    )
  }
  const current = SEGMENTS.find((s) => s.id === seg)!
  // Several locations add up: headcount, sales and foot traffic hour by hour. Sales only counts locations with a POS.
  const counted = seg === "sales" ? scope.filter((l) => !l.noPos) : scope
  const data = {
    actual: HOUR_LABELS.map((_, i) => counted.reduce((n, l) => n + l.status[seg].actual[i], 0)),
    planned: HOUR_LABELS.map((_, i) => counted.reduce((n, l) => n + l.status[seg].planned[i], 0)),
  }
  return (
    <div data-anno="status">
    <Card className="overflow-hidden p-4">
      <div className="flex items-end justify-between">
        <div className="tracking-[-0.43px] text-(--db-label-vibrant-primary)">
          <p className="type-body-large-emphasized">Status</p>
          <p className="type-body-small">{current.label}</p>
        </div>
        <div
          role="tablist"
          className="relative flex h-8 w-[131px] items-center gap-1 rounded-full bg-(--db-fill-tertiary) p-[2px]"
        >
          {SEGMENTS.map(({ id, Icon, label }) => {
            const active = seg === id
            return (
              <button
                key={id}
                role="tab"
                aria-selected={active}
                aria-label={label}
                onClick={() => setSeg(id)}
                className="relative flex h-7 flex-1 items-center justify-center rounded-full text-(--db-label-vibrant-primary)"
              >
                {active && (
                  <motion.span
                    layoutId="seg"
                    transition={SPRING_FAST.snappy}
                    className="absolute inset-0 rounded-full bg-(--db-segmented-selected) shadow-[0_2px_10px_rgba(0,0,0,0.06)]"
                  />
                )}
                <Icon size={16} stroke={2.25} className="relative" />
              </button>
            )
          })}
        </div>
      </div>
      <div className="[scrollbar-width:none] [&::-webkit-scrollbar]:hidden -mx-4 mt-3 flex gap-2 overflow-x-auto px-4">
        {HOUR_LABELS.map((h, i) => (
          <div key={i} className="flex w-12 shrink-0 flex-col items-center gap-3 tracking-[-0.43px]">
            <div className="flex items-baseline gap-px font-[590] text-(--db-label-vibrant-primary)">
              <span className="type-body-large">{h}</span>
              {i > 0 && <span className="type-body-small">PM</span>}
            </div>
            <div className="flex flex-col items-center gap-px">
              <span className="type-body-large-emphasized text-(--db-label-vibrant-primary)">{current.fmt(data.actual[i])}</span>
              <span className="type-body-small text-(--db-label-secondary)">{current.fmt(data.planned[i])}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
    </div>
  )
}

/** The big page title: fades out as the page scrolls, while the toolbar's copy fades in (the iOS large-title behaviour). */
function LargeTitle({ scrollY, children }: { scrollY: MotionValue<number>; children: ReactNode }) {
  const opacity = useTransform(scrollY, [0, 50], [1, 0])
  return <motion.h1 style={{ opacity }} className="type-headline-medium text-(--db-label-vibrant-primary)">{children}</motion.h1>
}

function ToolbarTitle({ scrollY, children }: { scrollY: MotionValue<number>; children: ReactNode }) {
  const opacity = useTransform(scrollY, [30, 70], [0, 1])
  return (
    <motion.h2 style={{ opacity }} className="flex h-11 items-center justify-center px-16 type-body-large-emphasized text-(--db-label-vibrant-primary)">
      <span className="truncate">{children}</span>
    </motion.h2>
  )
}

/**
 * One location's own view, opened from the overview: the same dashboard, for just that location. It grows out of the
 * row or header that was tapped (a container transform) and the X shrinks it back into it.
 */
function LocationView({ loc, from, clone, matches, employee, onClosed, onOpenShifts, onOpenPage }: { loc: Location; from: Box; clone: ReactNode; /** Set when it opens from a Locations card: the card's pieces match-cut into the header. */ matches?: Record<string, Rect>; employee: boolean; onClosed: () => void; /** Its Shifts card opens that location's schedule. */ onOpenShifts: (l: Location) => void; /** Its other cards (Sales, Labor, Team Health, …) open their pages for this location. */ onOpenPage: (l: Location, p: HomePageId) => void }) {
  const locName = useLocName()
  const wire = useStructure()
  const noop = useCallback(() => {}, [])
  return (
    <ExpandSurface
      from={from}
      clone={clone}
      radius={matches ? 34 : undefined}
      matches={matches}
      renderMatch={(key) => <LocationHeroPiece loc={loc} piece={key} />}
      cardClass="bg-(--db-bg-grouped-secondary)"
      pageClass="bg-(--db-bg-grouped-primary)"
      onClosed={onClosed}
      // Like a large title: the name in the toolbar fades in as the big one scrolls away.
      frostedToolbar
      // Home's gradient with the color taken out: the same wash, without competing with the page's data colors.
      backdrop={<HomeGradient gray />}
      toolbar={(scrollY) => <ToolbarTitle scrollY={scrollY}>{locName(loc)}</ToolbarTitle>}
      button={(close) => (
        <IosGlass size="small" radius={999} className="flex size-11 items-center justify-center">
          <button onClick={close} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
            <IconX size={24} stroke={2} />
          </button>
        </IosGlass>
      )}
    >
      {(scrollY) => (
        <ScopeContext.Provider value={[loc]}>
          <OpenLocationContext.Provider value={null}>
            <div className="relative mx-auto flex w-full max-w-[640px] flex-col gap-4 px-4" style={{ paddingTop: "calc(var(--safe-top) + 62px)", paddingBottom: "calc(var(--safe-bottom) + 32px)" }}>
              {wire ? <LargeTitle scrollY={scrollY}>{locName(loc)}</LargeTitle> : <LocationHero loc={loc} scrollY={scrollY} />}
              {employee ? <EmployeeDashboard bare loc={loc} onScroll={noop} onOpenPage={(p) => onOpenPage(loc, p)} /> : <ManagerDashboard bare loc={loc} onScroll={noop} onOpenPage={(p) => onOpenPage(loc, p)} onOpenShifts={() => onOpenShifts(loc)} />}
            </div>
          </OpenLocationContext.Provider>
        </ScopeContext.Provider>
      )}
    </ExpandSurface>
  )
}

/**
 * The location page's header: the Locations card grown up. Its name, its address, and the week's snapshot across the
 * page (the card's sales and change fade out with the card instead of flying here). Line heights keep the card's proportions, so the card's text scales into this exactly.
 */
function LocationHero({ loc, scrollY }: { loc: Location; scrollY: MotionValue<number> }) {
  // The name hands over to the toolbar's title as the page scrolls, like a large title.
  const nameOpacity = useTransform(scrollY, [0, 50], [1, 0])
  return (
    <header data-stagger className="flex flex-col gap-3 pb-2">
      <div className="flex flex-col items-start gap-1">
        <motion.span data-match-to="name" className="block" style={{ opacity: nameOpacity }}>
          <LocationHeroPiece loc={loc} piece="name" />
        </motion.span>
        {/* The assistant's read on the day here, in place of the address (the same voice as Home's subtitles). */}
        <motion.p className="type-body-large text-(--db-label-secondary)" style={{ opacity: nameOpacity }}>
          {loc.summary}
        </motion.p>
      </div>
      {/* Without a POS, who's here today stands in for the sales the card showed. */}
      {loc.noPos && <WhoIsHere loc={loc} />}
    </header>
  )
}

/**
 * One piece of the location header, also what flies there from the card. Sizes are the card's times its ratio
 * (name ×28/13, sales ×40/21, change ×14/11), line heights included, so scaling one into the other never jumps.
 */
function LocationHeroPiece({ loc, piece }: { loc: Location; piece: string }) {
  const up = loc.salesChange >= 0
  const now = useNowHours()
  // Without a POS the same pieces carry the headcount and who's late instead of sales and its change.
  if (loc.noPos && (piece === "money" || piece === "change")) {
    const { here, late } = whoIsHere(loc, now)
    if (piece === "money") return <span className="block whitespace-nowrap text-[40px] font-bold leading-[53.33px] tracking-[-0.86px] text-(--db-label-vibrant-primary)">{here.length} here</span>
    return <span className={cn("block whitespace-nowrap rounded-full px-[7.64px] py-[3.82px] text-[14px] font-semibold leading-[17.82px] tracking-[-0.55px]", presenceTone(late.length, here.length))}>{presenceLabel(late.length, here.length)}</span>
  }
  switch (piece) {
    case "name":
      return <span className="block whitespace-nowrap text-[28px] font-bold leading-[34.46px] tracking-[-0.93px] text-(--db-label-vibrant-primary)">{shortLocationName(loc)}</span>
    case "money":
      return <span className="block whitespace-nowrap text-[40px] font-bold leading-[53.33px] tracking-[-0.86px] text-(--db-label-vibrant-primary)">{money(loc.sales)}</span>
    case "change":
      return (
        <span className={cn("block whitespace-nowrap rounded-full px-[7.64px] py-[3.82px] text-[14px] font-semibold leading-[17.82px] tracking-[-0.55px]", up ? "bg-(--ios-good-soft) text-(--ios-good-ink)" : "bg-(--ios-bad-soft) text-(--ios-bad-ink)")}>
          {up ? "+" : "−"}
          {Math.abs(loc.salesChange).toFixed(1)}%
        </span>
      )
    default:
      return null
  }
}

type LocationSort = "sales" | "change" | "labor" | "name"
const LOCATION_SORTS: { id: LocationSort; label: string }[] = [
  { id: "sales", label: "Sales" },
  { id: "change", label: "Change" },
  { id: "labor", label: "Labor" },
  { id: "name", label: "Name" },
]
/** Today's change against the same day last week, as a signed percent ("+4.2%", "−2.5%"). */
const signedPct = (c: number) => `${c >= 0 ? "+" : "−"}${Math.abs(c).toFixed(1)}%`

/**
 * All Locations, opened from the carousel's title. Built for owners with three locations or eighty: a hero that sums
 * today up across all of them, then the list, searchable (the toolbar's search button) and sortable.
 */
function LocationsPage({ scope, searching, onStopSearch }: { scope: Location[]; /** The toolbar's search button is on: a field at the top filters the list. */ searching: boolean; onStopSearch: () => void }) {
  const now = useNowHours()
  const open = useContext(OpenLocationContext)
  const wire = useStructure()
  const locName = useLocName()
  const [query, setQuery] = useState("")
  const [sort, setSort] = useState<LocationSort>("sales")
  const [menu, setMenu] = useState<HTMLElement | null>(null)
  if (!open || scope.length < 2) return null
  const q = query.trim().toLowerCase()
  const matches = q ? scope.filter((l) => [l.name, shortLocationName(l), l.address].some((t) => t.toLowerCase().includes(q))) : scope
  const byName = (a: Location, b: Location) => shortLocationName(a).localeCompare(shortLocationName(b))
  // Locations without a POS have no sales to sort by: they follow the rest, by name.
  const metric: Record<LocationSort, ((l: Location) => number) | null> = {
    sales: (l) => -l.sales,
    // Biggest drop first: the one to look at.
    change: (l) => l.salesChange,
    labor: (l) => -l.laborPct,
    name: null,
  }
  const key = metric[sort]
  const rows = [...matches].sort((a, b) => (key ? Number(!!a.noPos) - Number(!!b.noPos) || (a.noPos ? byName(a, b) : key(a) - key(b)) : byName(a, b)))
  const sortLabel = LOCATION_SORTS.find((s) => s.id === sort)!.label
  return (
    <section data-anno="location-breakdown" className="flex flex-col gap-4 pb-6">
      <AnimatePresence initial={false}>
        {searching && (
          <motion.div key="search" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: DURATION.normal, ease: EASE.apple }} className="-mb-4 overflow-hidden">
            <div className="pb-4">
              <LocationSearch value={query} onChange={setQuery} onCancel={() => { setQuery(""); onStopSearch() }} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!q && <LocationsHero scope={scope} />}
      <div className="flex flex-col">
        <div className="flex min-h-11 items-end justify-between px-1 pb-1">
          <h2 className="pb-1 type-title-large text-(--ios-label)">{q ? `${rows.length} ${rows.length === 1 ? "Match" : "Matches"}` : `${scope.length} Locations`}</h2>
          <button aria-label={`Sort by ${sortLabel}`} aria-haspopup="menu" onClick={(e) => setMenu(e.currentTarget)} className="-mr-2 flex h-11 items-center gap-1 px-2 type-body-medium-emphasized text-(--db-label-secondary)">
            {sortLabel}
            <UpDownChevron />
          </button>
        </div>
        <ContextMenu anchor={menu} items={LOCATION_SORTS.map((s) => ({ id: s.id, label: s.label }))} selectedId={sort} onSelect={(id) => setSort(id as LocationSort)} onClose={() => setMenu(null)} />
        {rows.length === 0 ? (
          <p className="px-1 py-6 text-center type-body-large text-(--db-label-secondary)">No locations match “{query.trim()}”</p>
        ) : (
          <Card className="overflow-hidden">
            {rows.map((l, i) => {
              const up = l.salesChange >= 0
              const here = l.noPos ? whoIsHere(l, now) : null
              // What the row shows: also what its location's view grows out of.
              const body = (
                <span className="flex w-full items-center gap-3 px-4 py-3 text-left tracking-[-0.43px]">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate type-body-large-emphasized text-(--db-label-vibrant-primary)">{wire ? locName(l) : shortLocationName(l)}</span>
                    {wire ? <Bar w="45%" h={10} className="mt-[6px]" /> : <span className="block truncate type-body-medium text-(--db-label-secondary)">{here ? presenceLabel(here.late.length, here.here.length) : `${l.laborPct}% labor`}</span>}
                  </span>
                  {wire ? (
                    <Bar w={44} h={12} />
                  ) : here ? (
                    <span className="shrink-0 type-body-large-emphasized text-(--db-label-vibrant-primary)">{here.here.length} here</span>
                  ) : (
                    <span className="flex shrink-0 flex-col items-end">
                      <span className="type-body-large-emphasized tabular-nums text-(--db-label-vibrant-primary)">{money(l.sales)}</span>
                      <span className={cn("type-body-medium tabular-nums", up ? "text-(--ios-good-ink)" : "text-(--ios-bad-ink)")}>{signedPct(l.salesChange)}</span>
                    </span>
                  )}
                </span>
              )
              return (
                <button key={l.id} onClick={(e) => open(l, e.currentTarget, body)} className={cn("block w-full active:bg-(--db-fill-tertiary)", i > 0 && "border-t border-(--db-divider-non-opaque)")}>
                  {body}
                </button>
              )
            })}
          </Card>
        )}
      </div>
    </section>
  )
}

/** The search field the toolbar's search button opens, with Cancel to close it. */
function LocationSearch({ value, onChange, onCancel }: { value: string; onChange: (v: string) => void; onCancel: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Squircle as="label" cornerRadius={999} className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full bg-(--db-fill-tertiary) pl-3 pr-1 has-focus-visible:inset-ring-2 has-focus-visible:inset-ring-ring">
        <IconSearch size={20} stroke={1.75} className="shrink-0 text-(--db-label-secondary)" />
        <input
          autoFocus
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.stopPropagation()}
          placeholder="Search locations"
          aria-label="Search locations"
          className="min-w-0 flex-1 bg-transparent type-body-large text-(--db-label-vibrant-primary) outline-none placeholder:text-(--db-label-vibrant-tertiary)"
        />
        {value && (
          <button onClick={() => onChange("")} aria-label="Clear search" className="flex size-9 shrink-0 items-center justify-center text-(--db-label-secondary)">
            <IconX size={18} stroke={2} />
          </button>
        )}
      </Squircle>
      <button onClick={onCancel} className="h-11 shrink-0 px-1 type-body-large text-(--db-action-primary)">
        Cancel
      </button>
    </div>
  )
}

/**
 * The hero: today's sales across every location with a POS, its change from the same day last week, and how each
 * location moved, one dot per location on a strip around zero. Dots stay readable at 80 locations, where bars per
 * location wouldn't. Tap a dot to name it.
 */
function LocationsHero({ scope }: { scope: Location[] }) {
  const wire = useStructure()
  const [picked, setPicked] = useState<string | null>(null)
  const withSales = scope.filter((l) => !l.noPos)
  const total = withSales.reduce((n, l) => n + l.sales, 0)
  const lastWeek = withSales.reduce((n, l) => n + l.sales / (1 + l.salesChange / 100), 0)
  const change = lastWeek ? (total / lastWeek - 1) * 100 : 0
  const labor = total ? withSales.reduce((n, l) => n + (l.sales * l.laborPct) / 100, 0) / total * 100 : 0
  const up = withSales.filter((l) => l.salesChange >= 0).length
  const down = withSales.length - up
  // A symmetric axis, so zero sits in the middle, wide enough for the biggest move (rounded up to 5 points).
  const span = Math.max(5, Math.ceil(Math.max(...withSales.map((l) => Math.abs(l.salesChange))) / 5) * 5)
  // Dots that would touch stack upward instead of overlapping.
  const sorted = [...withSales].sort((a, b) => a.salesChange - b.salesChange)
  const lanes: number[] = []
  const placed = sorted.map((l) => {
    const x = 50 + (l.salesChange / span) * 46
    let lane = 0
    while (lanes[lane] !== undefined && x - lanes[lane] < 4.5) lane++
    lanes[lane] = x
    return { l, x, lane }
  })
  const pick = withSales.find((l) => l.id === picked)
  if (wire)
    return (
      <Card className="flex flex-col gap-3 p-4">
        <Bar w="30%" h={10} />
        <Bar w="60%" h={28} />
        <Bar w="100%" h={40} />
      </Card>
    )
  return (
    <Card className="flex flex-col p-4">
      <span className="type-body-medium-emphasized text-(--db-label-secondary)">Sales today</span>
      <span className="flex items-center gap-2">
        <span className="type-display-small tabular-nums text-(--db-label-vibrant-primary)">{money(Math.round(total))}</span>
        <span className={cn("rounded-full px-1.5 py-[3px] type-label-medium", change >= 0 ? "bg-(--ios-good-soft) text-(--ios-good-ink)" : "bg-(--ios-bad-soft) text-(--ios-bad-ink)")}>{signedPct(change)}</span>
      </span>
      <span className="type-body-medium text-(--db-label-secondary)">
        {labor.toFixed(1)}% labor · vs. same day last week
      </span>
      <div className="mt-4 border-t border-(--db-divider-non-opaque) pt-3">
        {/* The readout: counts by default, the tapped location when there is one. */}
        <div className="flex h-5 items-center justify-between type-body-small text-(--db-label-secondary)">
          {pick ? (
            <>
              <span className="truncate type-body-small-emphasized text-(--db-label-vibrant-primary)">{shortLocationName(pick)}</span>
              <span className="tabular-nums">{signedPct(pick.salesChange)}</span>
            </>
          ) : (
            <>
              <span>{down} down</span>
              <span>{up} up</span>
            </>
          )}
        </div>
        <div className="relative mt-2" style={{ height: 14 + (lanes.length - 1) * 12 }} onClick={(e) => e.target === e.currentTarget && setPicked(null)}>
          {/* Zero: the line every location is measured against. */}
          <span aria-hidden className="absolute inset-y-[-4px] left-1/2 w-px bg-(--db-divider-non-opaque)" />
          {placed.map(({ l, x, lane }) => {
            const on = l.id === picked
            return (
              <button
                key={l.id}
                aria-label={`${shortLocationName(l)}, ${signedPct(l.salesChange)}`}
                aria-pressed={on}
                onClick={() => setPicked(on ? null : l.id)}
                // A 32pt hit area around a 10pt dot.
                className="absolute flex size-8 -translate-x-1/2 translate-y-1/2 items-center justify-center"
                style={{ left: `${x}%`, bottom: 7 + lane * 12 }}
              >
                <span
                  className={cn("block rounded-full ring-2 ring-(--db-bg-grouped-secondary) transition-transform duration-200", l.salesChange >= 0 ? "bg-(--ios-good-ink)" : "bg-(--ios-bad-ink)", on ? "size-3.5" : "size-2.5", picked && !on && "opacity-40")}
                />
              </button>
            )
          })}
        </div>
        <div className="mt-2 flex justify-between type-label-small tabular-nums text-(--db-label-tertiary)">
          <span>−{span}%</span>
          <span>0</span>
          <span>+{span}%</span>
        </div>
      </div>
    </Card>
  )
}

/**
 * Who's on the clock at a location right now (working or on break), and who's late: scheduled but not clocked in.
 * The summary for a location without a POS, where there are no sales to lead with.
 */
function whoIsHere(loc: Location, now: number) {
  const { working, late, onBreak } = presence(loc, now)
  // Late first (the one to act on), then working, then on break.
  const people = [
    ...late.map((p) => ({ p, state: "late" as const, note: "Late" })),
    ...working.map((p) => ({ p, state: "working" as const, note: p.role })),
    ...onBreak.map((p) => ({ p, state: "break" as const, note: "On break" })),
  ]
  return { here: [...working, ...onBreak], late, people }
}
const presenceTone = (late: number, here: number) =>
  late ? "bg-(--ios-bad-soft) text-(--ios-bad-ink)" : here ? "bg-(--ios-good-soft) text-(--ios-good-ink)" : "bg-(--db-fill-tertiary) text-(--db-label-secondary)"

/** A person's avatar. Late: an empty dashed ring with their initials, the gap they leave. On break: dimmed. */
function PersonFace({ who, state, size }: { who: string; state: "working" | "late" | "break"; size: number }) {
  if (state === "late")
    return (
      <span className="flex shrink-0 items-center justify-center rounded-full border-[1.5px] border-dashed border-(--db-destructive) font-bold leading-none tracking-[-0.4px] text-(--db-destructive)" style={{ width: size, height: size, fontSize: Math.round(size * 0.44) }}>
        {initialsOf(who)}
      </span>
    )
  return <Avatar name={who} size={size} label="" className={state === "break" ? "opacity-45" : undefined} />
}

/** The location page's header for a location without a POS: everyone on the clock, each with a first name and what they're doing. */
function WhoIsHere({ loc }: { loc: Location }) {
  const now = useNowHours()
  const { people } = whoIsHere(loc, now)
  if (!people.length) return <p className="type-body-medium pt-1 text-(--db-label-secondary)">No one is on the clock right now.</p>
  return (
    <ul className="grid grid-cols-4 gap-x-2 gap-y-4 pt-1">
      {people.map(({ p, state, note }) => (
        <li key={p.who} className="flex min-w-0 flex-col items-center gap-1.5 text-center">
          <PersonFace who={p.who} state={state} size={48} />
          <span className="flex w-full min-w-0 flex-col">
            <span className="type-body-small-emphasized truncate text-(--db-label-vibrant-primary)">{p.who.split(" ")[0]}</span>
            <span className={cn("type-body-small truncate", state === "late" ? "text-(--db-destructive)" : "text-(--db-label-secondary)")}>{note}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

/** The Locations card's version: up to four faces overlapping, then "+N". */
function FaceStack({ loc }: { loc: Location }) {
  const now = useNowHours()
  const { people } = whoIsHere(loc, now)
  const shown = people.slice(0, 4)
  const more = people.length - shown.length
  return (
    <span className="flex h-[26px] items-center" aria-hidden>
      {shown.map(({ p, state }, i) => (
        <span key={p.who} className="relative" style={{ marginLeft: i ? -5 : 0, zIndex: shown.length - i }}>
          <PersonFace who={p.who} state={state} size={22} />
        </span>
      ))}
      {more > 0 && <span className="ml-1 type-label-small text-(--db-label-secondary)">+{more}</span>}
    </span>
  )
}

/** The Locations card's middle and bottom for a location without a POS: who's here and who's late, then their faces. */
function PresenceCardBody({ l }: { l: Location }) {
  const now = useNowHours()
  const { here, late } = whoIsHere(l, now)
  return (
    <>
      <span className="flex flex-col items-start gap-[2px]">
        <span data-match="money" className="type-headline-small text-(--db-label-vibrant-primary)">{here.length} here</span>
        <span data-match="change" className={cn("rounded-full px-1.5 py-[3px] type-label-small", presenceTone(late.length, here.length))}>{presenceLabel(late.length, here.length)}</span>
      </span>
      <FaceStack loc={l} />
    </>
  )
}

/**
 * The overview's Locations carousel (Figma 400:35264): one glass card per location with today's sales, the change on
 * the same day last week, and labor. A card opens its location; the title opens the full list.
 */
function LocationCarousel({ scope, onOpenAll }: { scope: Location[]; onOpenAll?: () => void }) {
  const open = useContext(OpenLocationContext)
  const wire = useStructure()
  const locName = useLocName()
  if (!open || scope.length < 2) return null
  // Locations with sales first, by sales; then the ones without a POS, by name.
  const sorted = [...scope].sort((a, b) => Number(!!a.noPos) - Number(!!b.noPos) || (a.noPos ? shortLocationName(a).localeCompare(shortLocationName(b)) : b.sales - a.sales))
  return (
    <section data-anno="location-carousel" className="flex flex-col">
      <HomeSectionTitle onClick={onOpenAll} className="relative z-10">
        Locations
      </HomeSectionTitle>
      <Carousel label="Locations">
        {sorted.map((l) => {
          const up = l.salesChange >= 0
          const body = (
            <span className="flex h-full w-full flex-col items-start justify-between p-4 text-left">
              {wire ? (
                <>
                  <Bar w="60%" h={10} />
                  <Bar w="70%" h={20} />
                  <Bar w="100%" h={44} />
                </>
              ) : (
                <>
                  {/* data-match: each piece grows into the location page's header (LocationHeroPiece). */}
                  <span data-match="name" className="max-w-full truncate type-body-small-emphasized text-(--db-label-vibrant-primary)">{shortLocationName(l)}</span>
                  {l.noPos ? (
                    <PresenceCardBody l={l} />
                  ) : (
                    <>
                    <span className="flex flex-col items-start gap-[2px]">
                      <span data-match="money" className="type-headline-small text-(--db-label-vibrant-primary)">{money(l.sales)}</span>
                      <span data-match="change" className={cn("rounded-full px-1.5 py-[3px] type-label-small", up ? "bg-(--ios-good-soft) text-(--ios-good-ink)" : "bg-(--ios-bad-soft) text-(--ios-bad-ink)")}>
                        {up ? "+" : "−"}
                        {Math.abs(l.salesChange).toFixed(1)}%
                      </span>
                    </span>
                    {/* Labor beside today's sales, said in words: the same line the full Locations list shows. */}
                    <span className="max-w-full truncate type-body-medium text-(--db-label-secondary)">{l.laborPct}% labor</span>
                    </>
                  )}
                </>
              )}
            </span>
          )
          const card = (
            <button aria-label={l.noPos ? locName(l) : `${locName(l)}, ${money(l.sales)}`} onClick={(e) => open(l, e.currentTarget, body)} className="block size-full active:opacity-70">
              {body}
            </button>
          )
          return (
            <IosGlass key={l.id} size="medium" solid={0.6} lift="rest" radius={34} className="h-[163px] w-[158px]">{card}</IosGlass>
          )
        })}
      </Carousel>
    </section>
  )
}

/**
 * A home section of suggestion cards, stacked: a title, one line under it, and a button. Ideas from the Assistant and
 * Get more from Homebase are both built from it. `good` colors a line green (it saves money).
 */
function SuggestionSection({ title, items, wire }: { title: string; items: { id: string; title: string; detail: string; good?: boolean; action: string }[]; wire: boolean }) {
  return (
    <section>
      <HomeSectionTitle>{title}</HomeSectionTitle>
      {wire ? (
        <WireList rows={3} avatar={false} trailing />
      ) : (
        <div className="flex flex-col gap-4">
          {items.map((item) => (
            <Card key={item.id} className="flex flex-col items-start gap-1 p-4">
              <p className="type-body-large-emphasized text-(--ios-content-primary)">{item.title}</p>
              <p className={cn("type-body-medium", item.good ? "text-(--ios-good)" : "text-(--ios-label-secondary)")}>{item.detail}</p>
              <button className="mt-3 flex h-10 items-center rounded-full bg-(--ios-fill) px-4 type-title-small text-(--ios-content-primary) transition-transform duration-150 ease-out active:scale-[0.97]">
                {item.action}
              </button>
            </Card>
          ))}
        </div>
      )}
    </section>
  )
}


/**
 * Get more from Homebase, the last thing on every home. Switched on and off from beside the phone; it opens and closes
 * its height so the page above never jumps.
 */
function GetMore({ items, inGap }: { items: GetMoreItem[]; /** The page spaces its sections with a flex gap: take it back so closing leaves no gap behind. */ inGap?: boolean }) {
  const wire = useStructure()
  const on = useGetMoreStore((s) => s.on)
  const reduced = useReducedMotion()
  return (
    <AnimatePresence initial={false}>
      {on && (
        <motion.div
          key="get-more"
          className={cn("overflow-hidden", inGap && "-mt-4")}
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={reduced ? { duration: 0 } : { height: { duration: DURATION.normal, ease: EASE.easeInOut }, opacity: { duration: DURATION.fast, ease: EASE.apple } }}
        >
          <div className="pt-4">
            <GetMoreCards items={items} wire={wire} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Home's For You section (the Assistant's ideas). Switched off on every home at leadership's request; flip to bring it back. */
const SHOW_FOR_YOU = false

/** What a manager home's quick action opens: Add Shift its sheet, Payroll and Hire their pages, Find Cover the open shifts. */
type ManagerQuickAction = "addShift" | "payroll" | "hire" | "findCover"

/**
 * The manager heading, about sales and labor: how the week is selling against a usual one for the title, and one sentence
 * on where labor is headed for the rest of the week. Calm by design: good news can lead, but a slow week or high labor is
 * never the headline, and the sentence points to what could change rather than what went wrong. The chart and the figures under it carry the numbers, so the sentence
 * says what they mean instead of repeating them.
 */
function salesLaborHeader(loc: Location): Location["header"]["manager"] {
  const days = laborDays(loc)
  if (!days.length) return loc.header.manager
  const share = laborShare(days)
  const withSales = laborProjection(loc).filter((d) => d.sales > 0)
  const end = withSales.length ? laborShare([...days, ...withSales]) : share
  const over = (withSales.length ? end : share) > LABOR_TARGET
  const subtitle = !withSales.length
    ? over ? "A few schedule changes could bring labor back toward target." : "Your team is keeping labor under target this week."
    : over ? "A few schedule changes could bring labor back toward target." : "Your schedule keeps labor under target for the rest of the week."
  // The part a version may mark (Bright underlines it by hand).
  const strong = over ? "back toward target" : "labor under target"
  const sales = salesWeek(loc)
  if (!sales) return { title: share > LABOR_TARGET ? "Here's how labor looks this week" : "Labor is under target", subtitle, strong }
  const pct = Math.abs(Math.round(sales.vsUsual * 100))
  // Good news leads; a slow stretch is never the headline.
  const title = sales.vsUsual > 0 && pct >= 1 ? `Sales are up ${pct}%` : pct < 1 ? "Sales are right on pace" : "A quieter week so far"
  return { title, subtitle, strong }
}

/** Right now, as a list or as the card stack. */
function RightNow({ scope, onOpen, onOpenInbox, onMessage }: { scope: Location[]; onOpen?: (t: InboxTarget) => void; onOpenInbox?: () => void; onMessage?: (p: ScheduledShift) => void }) {
  return (
    <VersionedSection
      name="Right now"
      versions={[
        { id: "list", label: "List", render: () => <UpdatesList scope={scope} onOpen={onOpen} onOpenInbox={onOpenInbox} onMessage={onMessage} /> },
        { id: "stack", label: "Card stack", render: () => <UpdatesStack scope={scope} onOpen={onOpen} onOpenInbox={onOpenInbox} onMessage={onMessage} /> },
      ]}
    />
  )
}

/** The Schedule card, with or without its headline of who's working, on break and late. */
function Schedule({ loc, onOpen, onOpenLate, noStats }: { loc: Location; onOpen?: () => void; onOpenLate?: (...a: never[]) => void; noStats?: boolean }) {
  const card = (hide: boolean) => <ShiftsCard loc={loc} onOpen={onOpen} onOpenLate={onOpenLate as never} noStats={hide} />
  return (
    <VersionedSection
      name="Schedule"
      versions={[
        { id: "headline", label: "With headline", render: () => card(false) },
        { id: "plain", label: "Without headline", render: () => card(true) },
      ]}
      fallback={noStats ? "plain" : "headline"}
    />
  )
}

/** The sales and labor chart: side by side or 100% bars. Choosing one sets the controls beside the phone too. */
function HeroChart(props: React.ComponentProps<typeof SalesLaborChart>) {
  const mode = useHeroChartStore((s) => s.mode)
  const setMode = useHeroChartStore((s) => s.setMode)
  return (
    <VersionedSection
      name="Sales and labor chart"
      fallback={mode}
      onChoose={(id) => setMode(id as typeof mode)}
      versions={HERO_CHARTS.map((c) => ({ id: c.id, label: c.label, render: () => <SalesLaborChart {...props} mode={c.id} /> }))}
    />
  )
}

function ManagerDashboard({ loc, split, bare, onScroll, onOpenPage, onOpenShifts, onOpenNextShift, onOpenMyShiftsPage, onOpenInbox, onOpenNote, inboxChatOpen, onMessage, onQuickAction }: { /** The quick actions row: a page or sheet for each button. */ onQuickAction?: (a: ManagerQuickAction) => void; /** The Schedule card's message button: a conversation with someone who's late. */ onMessage?: (p: ScheduledShift) => void; /** An Inbox chat is covering Home: changes it caused wait to play until it closes. */ inboxChatOpen?: boolean; /** The header's "things need your review" link. */ onOpenInbox?: () => void; /** An update opens its Inbox note. */ onOpenNote?: (t: InboxTarget) => void; /** The Shifts card opens today's timeline. */ onOpenShifts?: () => void; /** Your own Next Shift card: a sheet about just that shift, as on the employee home. */ onOpenNextShift?: (shift: NextShift) => void; /** Your own Shifts card opens My Shifts, growing out of the card. */ onOpenMyShiftsPage?: (card: HTMLElement, clone: ReactNode) => void; loc: Location; /** Two columns (iPad landscape). */ split?: boolean; /** Just the content, for a page that does its own scrolling and title. */ bare?: boolean; onScroll: ScrollHandler; onOpenPage: (p: HomePageId) => void; /** Customize the dashboard: an Edit button at the top right of the page. */ onEdit?: () => void }) {
  const homeTop = useScrollTopStore((s) => s.home)
  const wire = useStructure()
  const scope = useScope()
  const all = scope.length > 1
  // The Shifts card is for one location: the OAM home, and a location opened from the overview.
  const userType = useUserTypeStore((s) => s.type)
  const oam = userType === "oam"
  const schedule = oam || bare
  // Both Schedule and Manager Log show: group them under Today.
  const today = schedule && !all
  // A location opened from the multi-location overview (`bare`) shows only its own lists: no greeting header, Status
  // or My Week. Those belong to Home.
  // The counterexample home, switched from beside the phone: the inbox's top three lead, and For You goes.
  const inboxTop = useHomeStyleStore((st) => st.inboxTop) && !bare
  // The Schedule card's Late figure opens the late notification in the Inbox, where you can message them or find cover.
  const lateNote = notesFor(loc).find((n) => n.id === `${loc.id}-note-late`)
  const openLate = onOpenNote && lateNote ? () => onOpenNote({ kind: "note", id: lateNote.id, note: lateNote, location: shortLocationName(loc) }) : undefined
  // Publish Schedule opens the Assistant's schedule draft, whose Publish button does it; with the Assistant off there's no draft, so it opens the Shifts tab.
  const draftNote = notesFor(loc).find((n) => n.id === `${loc.id}-note-draft`)
  const openDraft = onOpenNote && draftNote ? () => onOpenNote({ kind: "note", id: draftNote.id, note: draftNote, location: shortLocationName(loc) }) : onOpenShifts
  const assistantOn = useAssistantStore((st) => st.on)
  const hero = (
    <>
      {/* The Edit button that opened Customize Dashboard is off the page for now; `onEdit` and the editing mode stay for when it returns. */}
      {!bare && (
        <HomeHeader
          header={all ? MULTI_HEADER : salesLaborHeader(loc)}
          persona={all ? "multi" : "manager"}
          onOpenInbox={onOpenInbox}
        />
      )}

      {/* This week's sales and labor, on the page itself rather than in a card. */}
      {!bare && !all && <HeroChart loc={loc} onOpenLabor={() => onOpenPage("labor")} onOpenPayroll={() => onOpenPage("payroll")} onOpenTips={() => onOpenPage("tips")} onOpenCompare={() => onOpenPage("salesLabor")} onOpenSales={() => onOpenPage("sales")} />}

      {/* Quick actions, an experiment on both manager homes. Manager Log lives here on the OAM home instead of as a card.
          Every button opens something: people kept tapping them, since most of Home is tappable. */}
      {!bare && (
        <QuickActions
          className=""
          actions={
            all
              ? [
                  { label: "Add Shift", Icon: IconCalendarPlus, onClick: () => onQuickAction?.("addShift") },
                  { label: "Payroll", Icon: IconCashBanknoteFilled, onClick: () => onQuickAction?.("payroll") },
                  { label: "Hire", Icon: IconUserPlus, onClick: () => onQuickAction?.("hire") },
                ]
              : [
                  { label: "Publish", Icon: IconCalendarCheck, onClick: () => openDraft?.() },
                  { label: "Find Cover", Icon: IconUserSearch, onClick: () => onQuickAction?.("findCover") },
                  { label: "Add Shift", Icon: IconCalendarPlus, onClick: () => onQuickAction?.("addShift") },
                ]
          }
        />
      )}

      {inboxTop && <InboxTopCard loc={loc} onOpen={onOpenInbox} onOpenItem={onOpenNote} />}

      {/* Updates (Figma 405:39946): the OAM home (its one location) and the multi-location home (every location's, each
          named), not a location opened from it. -16: Updates carries the gap after it, so it can fold the gap away with
          its last update. */}
      {/* Right now: the updates as a list in one card. On the multi-location home Locations comes first, with Right now below it. */}
      {all ? (
        <>
          <DashboardWidget id="locations" skip={scope.length < 2}>
            <LocationCarousel scope={scope} onOpenAll={() => onOpenPage("locations")} />
          </DashboardWidget>
          <DashboardWidget id="updates" skip={(!oam && !all) || bare || inboxTop}>
            <RightNow scope={scope} onOpen={onOpenNote} onOpenInbox={onOpenInbox} onMessage={onMessage} />
          </DashboardWidget>
        </>
      ) : (
        <>
          <DashboardWidget id="updates" skip={(!oam && !all) || bare || inboxTop}>
            <RightNow scope={[loc]} onOpen={onOpenNote} onOpenInbox={onOpenInbox} onMessage={onMessage} />
          </DashboardWidget>
          <DashboardWidget id="locations" skip={scope.length < 2}>
            <LocationCarousel scope={scope} onOpenAll={() => onOpenPage("locations")} />
          </DashboardWidget>
        </>
      )}

      {/* Not on the multi-location home (the Locations carousel leads it), in a location view, or on the OAM home. */}
      <DashboardWidget id="status" skip={bare || all || oam}>
        <StatusWidget scope={scope} />
      </DashboardWidget>


      {/* Schedule, Team Health and Manager Log sit together under Today (the OAM home, a location view). Labor, Payroll, Sales and Tips live in the chart at the top and their own pages. */}
      {today ? (
        <section data-stagger-children>
          <HomeSectionTitle>Today</HomeSectionTitle>
          <div data-stagger-children className="flex flex-col gap-4">
            <DashboardWidget id="shifts">
              <Schedule loc={loc} onOpen={onOpenShifts} onOpenLate={openLate} noStats={bare && loc.noPos} />
            </DashboardWidget>
            {/* The team's morale as a group, Vitals style. The OAM home and a location's own page. */}
            <DashboardWidget id="team" skip={!oam && !bare}>
              <TeamHealthCard loc={loc} onOpen={() => onOpenPage("team")} />
            </DashboardWidget>
            {/* On the OAM home Manager Log is a quick action instead. */}
            <DashboardWidget id="log" skip={oam && !bare}>
              <ManagerLogWidget scope={scope} onOpen={() => onOpenPage("log")} />
            </DashboardWidget>
          </div>
        </section>
      ) : (
        <DashboardWidget id="shifts" skip={!schedule}>
          <Schedule loc={loc} onOpen={onOpenShifts} onOpenLate={openLate} noStats={bare && loc.noPos} />
        </DashboardWidget>
      )}
    </>
  )
  const rest = (
    <>
      {/* Task Manager and Manager Log lead, above the Assistant's ideas. One location at a time: not the multi-location home.
          Task Manager is off the OAM home too: it lives in the shift flow now. */}
      <DashboardWidget id="tasks" skip={all || oam}>
        <TaskManagerWidget scope={scope} onOpen={() => onOpenPage("tasks")} />
      </DashboardWidget>

      <DashboardWidget id="log" skip={all || today}>
        <ManagerLogWidget scope={scope} onOpen={() => onOpenPage("log")} />
      </DashboardWidget>

      {/* -16: Ideas carries the gap after it, so it can fold the gap away with its last idea. Off on every home for now
          (SHOW_FOR_YOU); the code stays so it can come back. */}
      <DashboardWidget id="ideas" skip={!SHOW_FOR_YOU || bare || inboxTop || !assistantOn} className={wire ? undefined : "-mb-4"}>
        {wire ? <SuggestionSection title="For You" items={[]} wire /> : <AssistantIdeas ideas={all ? MULTI_ASSISTANT_IDEAS : ASSISTANT_IDEAS} location={all ? "each location" : shortLocationName(loc)} onOpen={onOpenNote} hold={inboxChatOpen} />}
      </DashboardWidget>

      {/* My Week is off the manager homes for now. Needs Review is gone from every home and location view. */}

      {/* Events is off the OAM home; a location opened from the overview still has it. */}
      <DashboardWidget id="events" skip={all || oam}>
        <EventsSection scope={scope} />
      </DashboardWidget>

      {/* Your own pay and shifts, the same three cards as the employee home. Home only, not a location opened from the overview. */}
      <DashboardWidget id="mine" skip={bare}>
        <section>
          {/* The signed-in person's own pay and shifts, not the store's. */}
          <HomeSectionTitle>Your Work</HomeSectionTitle>
          <div className="flex gap-4">
            <EarningsCard plain scope={scope} onOpen={() => onOpenPage("earnings")} />
            <NextShiftCard plain scope={scope} onOpen={onOpenNextShift} />
          </div>
          <MonthShiftsCard scope={scope} onOpen={onOpenMyShiftsPage} />
        </section>
      </DashboardWidget>

      {/* Last on the page: connect the POS, which is about one location. The OAM home (its one location) and a location
          without a POS opened from the overview; the multi-location home has none of its own. */}
      {(bare ? loc.noPos : !all) && <GetMore items={bare ? [posItem(shortLocationName(loc))] : [posItem(), ...GET_MORE_OAM]} inGap />}
    </>
  )
  const key = all ? "all" : loc.id
  if (bare) return <div data-stagger-children className="flex flex-col gap-4">{hero}{rest}</div>
  if (split) return <SplitScroll locationId={key} onScroll={onScroll} gap="gap-4" left={hero} right={rest} />
  return (
    <ScreenScroll locationId={key} onScroll={onScroll} top={54} className="gap-4" backdrop={<HomeGradient />} scrollToTop={homeTop}>
      {hero}
      {rest}
    </ScreenScroll>
  )
}

// ---------------------------------------------------------------------------
// Employee home (Figma 41:20611)
// ---------------------------------------------------------------------------

// The home Earnings and Next Shift cards (Figma Mobile Mockups 393:53952): two glass cards side by side, 155 tall,
// 12 / 16 / 16 padding, a 16pt title at the top with the main figure right under it (level across both cards), and
// the details pinned to the bottom.
const CARD_TITLE = "card-title flex items-center type-title-medium text-(--db-label-secondary)"
const SECONDARY_LABEL = "type-body-medium-emphasized text-(--db-label-secondary)"
/** The card's main figure (the earnings amount, the next shift's day): one size on both cards, so they read as a pair. */
const CARD_FIGURE = "type-headline-small text-(--db-label-vibrant-primary)"

const GlassShell = ({ children }: { children: ReactNode }) => (
  <IosGlass size="medium" lift="rest" radius={26} className="relative min-w-0 flex-1">{children}</IosGlass>
)
const PlainShell = ({ children }: { children: ReactNode }) => <Card className="relative min-w-0 flex-1">{children}</Card>

function HomeGlassCard({ title, onOpen, action, plain, children }: { title: string; onOpen?: () => void; /** A button at the top right, above the card's own tap target. */ action?: ReactNode; /** A plain grouped card like the Shifts card under it, not glass (OAM and multi-location Your Work). */ plain?: boolean; children: ReactNode }) {
  const wire = useStructure()
  const Shell = plain ? PlainShell : GlassShell
  return (
    <Shell>
      <div className="flex h-[155px] flex-col px-4 pb-4 pt-3">
        <button type="button" onClick={onOpen} aria-label={`Open ${title.toLowerCase()}`} className="absolute inset-0 active:bg-(--db-fill-tertiary)" />
        <p className={cn(CARD_TITLE, "pointer-events-none relative")}>
          {title}
        </p>
        {wire ? (
          <div className="pointer-events-none relative mt-auto flex flex-col gap-2">
            <Bar w="60%" h={22} />
            <Bar w="90%" h={6} />
          </div>
        ) : (
          children
        )}
        {action && <div className="absolute right-[10px] top-[9px]">{action}</div>}
      </div>
    </Shell>
  )
}

/** Every digit as a dot when hidden, one for one; everything else stays. */
const maskDigits = (s: string, hidden: boolean) => (hidden ? s.replace(/\d/g, "•") : s)

function EarningsCard({ scope, onOpen, plain }: { scope: Location[]; onOpen: () => void; plain?: boolean }) {
  const [hidden, setHidden] = useResetState(() => false)
  // Across locations the amounts add up; the payout status is the first location's.
  const first = scope[0].employee.earnings
  const total = scope.reduce((n, l) => n + l.employee.earnings.amount, 0)
  const [dollars, cents] = total.toFixed(2).split(".")
  return (
    <HomeGlassCard plain={plain}
      title="Earnings"
      onOpen={onOpen}
      action={
        <button
          type="button"
          onClick={() => setHidden((h) => !h)}
          aria-label={hidden ? "Show amount" : "Hide amount"}
          aria-pressed={hidden}
          className="flex size-[34px] items-center justify-center rounded-full bg-(--db-fill-tertiary) text-(--db-label-secondary) active:opacity-60"
        >
          {/* What a tap does: eye-off hides the amount, eye shows it again. */}
          <MorphIcon icon={hidden ? ICON_NODES.eye : ICON_NODES.eyeOff} size={20} aria-hidden />
        </button>
      }
    >
      {/* Hiding morphs each digit into its own dot: the dots always match the amount's length, and the $, comma and
          point stay where they are. */}
      <p className="pointer-events-none relative flex items-baseline">
        <span className="sr-only">{hidden ? "Amount hidden" : `$${Number(dollars).toLocaleString()}.${cents}`}</span>
        {/* TextMorph drops aria-hidden and splits the text into one span per character, so this wrapper hides it. */}
        <span aria-hidden className="flex items-baseline">
          <TextMorph as="span" className={CARD_FIGURE} numbers={false} ease={SPRING_FAST.snappy} respectReducedMotion>
            {maskDigits("$" + Number(dollars).toLocaleString(), hidden)}
          </TextMorph>
          <TextMorph as="span" className="type-body-medium-emphasized text-(--db-label-secondary)" numbers={false} ease={SPRING_FAST.snappy} respectReducedMotion>
            {maskDigits("." + cents, hidden)}
          </TextMorph>
        </span>
      </p>
      <div className="pointer-events-none relative mt-auto flex flex-col gap-1 tracking-[-0.43px]">
        {/* The same type as Next Shift's times over its bar, in the primary color. */}
        <p className="type-body-medium-emphasized text-(--db-label-vibrant-primary)">{first.status}</p>
        <div className="h-[6px] overflow-hidden rounded-full bg-(--db-fill-tertiary)">
          <div className="h-full rounded-full bg-(--viz-earnings)" style={{ width: first.progress * 100 + "%" }} />
        </div>
        <p className="type-label-small text-(--db-label-secondary)">{first.payday}</p>
      </div>
    </HomeGlassCard>
  )
}


/**
 * The home Shifts card (Figma Mobile Mockups 400:35402): how many shifts are left this month, and the month as a grid
 * of dots, Monday first, with a peach dot on each day still to work. Days outside the month leave their cell empty.
 */
/** Your shifts this month. Opens My Shifts, growing out of this card, with its calendar flying up to the page's top. */
function MonthShiftsCard({ scope, onOpen }: { scope: Location[]; /** Gets the card, for the page to grow out of, and its look, which rides along and fades as the page arrives. */ onOpen?: (card: HTMLElement, clone: ReactNode) => void }) {
  const wire = useStructure()
  const days = new Set(scope.flatMap((l) => l.employee.monthShifts))
  // The same count My Shifts opens on: shifts from today onward, across every location in scope.
  const upcoming = myMonthShifts(scope).filter((s) => s.date >= DEMO_TODAY.getDate()).length
  return (
    <Card className="relative mt-4">
      <button type="button" onClick={(e) => e.currentTarget.parentElement && onOpen?.(e.currentTarget.parentElement, <MonthShiftsBody days={days} upcoming={upcoming} wire={wire} />)} aria-label="Open my shifts" className="absolute inset-0 active:bg-(--db-fill-tertiary)" />
      <MonthShiftsBody days={days} upcoming={upcoming} wire={wire} live />
    </Card>
  )
}

/** The Shifts card's contents. `live` marks the pieces that fly into My Shifts (data-match); the clone carries none. */
function MonthShiftsBody({ days, upcoming, wire, live }: { days: Set<number>; upcoming: number; wire: boolean; live?: boolean }) {
  return (
    <div className="pointer-events-none relative flex gap-4 px-4 pb-4 pt-3">
      <div className="flex min-w-0 flex-1 flex-col justify-between">
        <p className={CARD_TITLE}>Shifts</p>
        {wire ? (
          <div className="flex flex-col gap-2">
            <Bar w={28} h={26} />
            <Bar w="70%" h={12} />
          </div>
        ) : (
          <div className="flex flex-col whitespace-nowrap">
            {/* Flies to the page's "Coming up" figure. */}
            <p data-match={live ? "count" : undefined} className="self-start type-headline-medium text-(--db-label-vibrant-primary)">
              {upcoming}
            </p>
            <p className="type-body-medium-emphasized text-(--db-label-secondary)">in {MONTHS[DEMO_TODAY.getMonth()]}</p>
          </div>
        )}
      </div>
      <MonthCalendar shiftDays={days} match={live ? "from" : undefined} wire={wire} className="w-[136px] shrink-0" />
    </div>
  )
}

// 7 -> "7:00 AM"
function clockTime(h: number) {
  const hr = Math.floor(h)
  const min = Math.round((h - hr) * 60)
  return (hr % 12 || 12) + ":" + String(min).padStart(2, "0") + (hr >= 12 ? " PM" : " AM")
}

type NextShift = NonNullable<ReturnType<typeof nextShiftCard>>

/** "Lena Walsh" → "Lena W." A single name stays as it is. */
const firstLastInitial = (name: string) => {
  const [first, ...rest] = name.trim().split(/\s+/)
  return rest.length ? `${first} ${rest[rest.length - 1][0]}.` : first
}

/** Opens the Next Shift sheet (that shift and who you're working with); with nothing scheduled, it does nothing. */
function NextShiftCard({ scope, onOpen, plain }: { scope: Location[]; onOpen?: (shift: NextShift) => void; plain?: boolean }) {
  const now = useNowHours()
  const shift = nextShiftCard(scope.map((l) => l.id), now)
  // Filled for the part of today's shift that's passed; a shift on another day hasn't started.
  const done = shift?.barIsToday ? Math.min(1, Math.max(0, (now - shift.bar.start) / (shift.bar.end - shift.bar.start))) : 0
  return (
    <HomeGlassCard title="Next Shift" plain={plain} onOpen={shift ? () => onOpen?.(shift) : undefined}>
      {shift ? (
        <>
          <p className={cn(CARD_FIGURE, "pointer-events-none relative whitespace-nowrap")}>{shift.day}</p>
          {/* Who you're working with sits where Earnings has its payday line, in the same type, so the two cards' bars
              sit level. With nobody else on, the line keeps its height. */}
          <div className="pointer-events-none relative mt-auto flex flex-col gap-1">
            <div className={cn(SECONDARY_LABEL, "flex justify-between whitespace-nowrap")}>
              <span>{clockTime(shift.bar.start)}</span>
              <span>{clockTime(shift.bar.end)}</span>
            </div>
            <div className="h-[6px] overflow-hidden rounded-full bg-(--db-fill-tertiary)">
              <div className="h-full rounded-full bg-(--db-action-primary)" style={{ width: done * 100 + "%" }} />
            </div>
            <p className="truncate type-label-small text-(--db-label-secondary)">
              {shift.with.length ? shift.with.map((r) => firstLastInitial(r.who)).join(", ") : " "}
            </p>
          </div>
        </>
      ) : (
        <p className={cn(SECONDARY_LABEL, "pointer-events-none relative")}>Nothing scheduled</p>
      )}
    </HomeGlassCard>
  )
}

type QuickAction = { label: string; Icon: typeof IconCoinFilled; onClick?: () => void }

/**
 * A row of glass quick actions, icon over label (Figma Mobile Mockups 407:43882): each an equal share of the width,
 * 8 apart, 56 tall, on medium glass.
 */
function QuickActions({ actions, className = "pt-4" }: { actions: QuickAction[]; /** The manager home spaces its sections with a gap, so it passes "". */ className?: string }) {
  const wire = useStructure()
  return (
    <div className={cn("flex gap-2", className)}>
      {actions.map(({ label, Icon, onClick }) => (
        <IosGlass key={label} size="small" lift="rest" radius={999} className="flex-1">
          <button
            type="button"
            onClick={onClick}
            className="isolate flex h-14 w-full flex-col items-center justify-center gap-[2px] px-1 py-[6px] active:opacity-60"
          >
            {wire ? (
              <>
                <Bar w={20} h={20} className="my-[2px] rounded-full" />
                <Bar w={52} h={10} className="my-1" />
              </>
            ) : (
              <>
                <span className="flex px-[6px] py-[2px] text-(--db-label-vibrant-primary) mix-blend-hard-light">
                  <Icon size={20} stroke={2} aria-hidden />
                </span>
                <span className="w-full truncate text-center type-label-medium text-(--db-label-vibrant-primary) mix-blend-hard-light">{label}</span>
              </>
            )}
          </button>
        </IosGlass>
      ))}
    </div>
  )
}

function EmployeeDashboard({ loc, split, bare, onScroll, onOpenPage, onTimeOff, onAvailability, onOpenNextShift, onOpenMyShiftsPage }: { /** The Availability quick action. */ onAvailability?: () => void; /** The Shifts card: My Shifts, growing out of the card. */ onOpenMyShiftsPage?: (card: HTMLElement, clone: ReactNode) => void; /** The Next Shift card: a sheet about that one shift. */ onOpenNextShift?: (shift: NextShift) => void; loc: Location; /** Two columns (iPad landscape). */ split?: boolean; /** Just the content, for a page that does its own scrolling and title. */ bare?: boolean; onScroll: ScrollHandler; onOpenPage: (p: HomePageId) => void; /** The Time off quick action. */ onTimeOff?: () => void }) {
  const homeTop = useScrollTopStore((s) => s.home)
  const scope = useScope()
  const all = scope.length > 1
  const next = nextShiftAnywhere()
  // Across locations: the heading of wherever the next shift is.
  const header = all && next ? next.loc.header.employee : loc.header.employee
  // The first open blurs the home in, in three sections (Intro): this header, your pay and shifts, then the rest.
  const hero = (
    <Intro step={0}>
      <HomeHeader header={header} persona="employee" />
    </Intro>
  )
  const rest = (
    <>
      <Intro step={0}>
      <QuickActions
        actions={[
          { label: "Cash Out", Icon: IconCoinFilled, onClick: () => onOpenPage("earnings") },
          { label: "Time off", Icon: IconCalendarPlus, onClick: onTimeOff },
          // Availability lives on the Account page of the profile sheet.
          { label: "Availability", Icon: IconCalendarWeekFilled, onClick: onAvailability },
        ]}
      />
      </Intro>
      <Intro step={1}>
        <div className="flex gap-4 pt-4">
          <EarningsCard scope={scope} onOpen={() => onOpenPage("earnings")} />
          <NextShiftCard scope={scope} onOpen={onOpenNextShift} />
        </div>
        {/* This employee works at one location, so their own month is just this one: no location colors, no legend. */}
        <MonthShiftsCard scope={[loc]} onOpen={onOpenMyShiftsPage} />
      </Intro>
      {/* The banner carousel (Figma 400:35332, CardCarousel + HOME_BANNERS) is off the employee home: per Taylor, its
          cards belong elsewhere. Sign your W-4 can't be dismissed, so it's a pinned card above the title (PromoCards);
          Add your availability and Payday is Friday are Inbox notifications (employeeNotes). The code stays. */}

      {/* The employee home stacks its cards with margins (no flex gap), so Events takes the same 16pt the Shifts card does. */}
      <Intro step={2}>
        <EventsSection scope={scope} className="mt-4" />

        {/* Tasks live in My Shift now (the time clock's Today section), and Manager Log is for managers: neither is on the employee home. */}

        {/* No "Get more" here: the only employee upsell was Cash Out, which the quick action already opens. */}
      </Intro>
    </>
  )
  const key = all ? "all" : loc.id
  if (bare) return <div data-stagger-children className="flex flex-col">{hero}{rest}</div>
  if (split) return <SplitScroll locationId={key} onScroll={onScroll} left={hero} right={rest} />
  return (
    <ScreenScroll locationId={key} onScroll={onScroll} top={54} backdrop={<HomeGradient />} scrollToTop={homeTop}>
      {hero}
      {rest}
    </ScreenScroll>
  )
}

export function Home() {
  useFollowDeviceOnce()
  useElasticScroll()
  return <IosHome />
}

/** The pages the More menu opens as main pages. Placeholders for now: skeletons under the page's own title. */
const EXTRA_PAGES = {
  // `scoped`: the page is about one location (or several), so its title carries the location switcher.
  tips: { label: "Tip Manager", Icon: IconPigMoney, scoped: true },
  team: { label: "Team", Icon: IconUsers, scoped: true },
  hiring: { label: "Hiring", Icon: IconUserPlus, scoped: false },
  tasks: { label: "Task Manager", Icon: IconChecklist, scoped: true },
  payroll: { label: "Payroll", Icon: IconReportMoney, scoped: true },
  log: { label: "Manager Log", Icon: IconNotebook, scoped: true },
  // Opened from the avatar and name in the More menu, so it is not one of the menu's rows.
  profile: { label: "My Profile", Icon: IconUser, scoped: false },
  // Opened from the gear in the More menu.
  settings: { label: "Settings", Icon: IconSettings, scoped: false },
  earnings: { label: "Earnings", Icon: IconCoin, scoped: false },
  timeoff: { label: "Time off balance", Icon: IconCalendarClock, scoped: false },
  support: { label: "Support", Icon: IconHeadset, scoped: false },
  developer: { label: "Developer", Icon: IconStar, scoped: false },
} as const
/** The overflow rows under the line, in the design's order. */
/** What employees see below the line: the rest is for owners and managers. */
const EMPLOYEE_MORE: ExtraId[] = ["timeoff", "team", "support"]
const MORE_REST: ExtraId[] = ["earnings", "tasks", "payroll", "timeoff", "team", "support", "developer"]
type ExtraId = keyof typeof EXTRA_PAGES

/** The Team list, moved here from Settings: who works here, with a search above it. */
function TeamExtra({ loc }: { loc: Location }) {
  const [query, setQuery] = useState("")
  const Team = PAGES.team.Component
  return (
    <>
      <div className="-mx-7 -mt-1"><SearchBar value={query} onChange={setQuery} placeholder="Search your team…" /></div>
      <Team loc={loc} query={query} />
    </>
  )
}

/** My Profile: what the avatar in the More menu opens. Two tabs, Profile and Tax and Bank Information. */
function MyProfilePage() {
  const [tab, setTab] = useState<"profile" | "tax">("profile")
  const head = "px-1 pb-2 pt-4 type-body-large-emphasized text-(--db-label-vibrant-primary)"
  return (
    <>
      <div role="tablist" className="flex rounded-full bg-(--db-fill-tertiary) p-[3px]">
        {([["profile", "Profile"], ["tax", "Tax and Bank Information"]] as const).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("h-9 flex-1 rounded-full px-2 type-body-medium text-(--db-label-vibrant-primary)", tab === id && "bg-(--db-segmented-selected) shadow-[0_1px_3px_rgba(0,0,0,0.12)]")}>
            {label}
          </button>
        ))}
      </div>
      {tab === "profile" ? (
        <>
          <p className={head}>Availability</p>
          <WireCard h={130}><Bar w="44%" h={14} /><Bar w="70%" h={14} className="mt-3" /></WireCard>
          <p className={head}>Personal information</p>
          <WireList rows={3} avatar={false} trailing />
          <p className={head}>Resume</p>
          <WireList rows={3} avatar={false} />
          <p className={head}>Stats and achievements</p>
          <WireCard h={130}><Bar w="38%" h={14} /><Bar w="64%" h={30} className="mt-4" /></WireCard>
        </>
      ) : (
        <>
          <p className={head}>Tax information</p>
          <WireList rows={2} avatar={false} trailing />
          <p className={head}>Bank information</p>
          <WireList rows={2} avatar={false} trailing />
        </>
      )}
    </>
  )
}

/** Settings, as it is today: four rows and Sign out. */
function SettingsExtraPage() {
  return (
    <>
      <div className="flex flex-col rounded-[22px] bg-(--db-bg-grouped-secondary) py-1">
        {["Locations", "Calendar sync", "Notifications and alerts", "Password and security"].map((label, i) => (
          <div key={label}>
            {i > 0 && <div aria-hidden className="mx-4 h-px bg-(--db-divider-non-opaque)" />}
            <button className="flex h-[52px] w-full items-center justify-between px-4 text-left type-body-large text-(--db-label-vibrant-primary) active:bg-(--db-fill-tertiary)">
              {label}
              <IconChevronRight size={18} stroke={2.25} className="text-(--db-label-tertiary)" />
            </button>
          </div>
        ))}
      </div>
      <button className="mt-4 flex h-[52px] w-full items-center justify-center rounded-[22px] bg-(--db-bg-grouped-secondary) type-body-large text-(--db-destructive) active:bg-(--db-fill-tertiary)">Sign out</button>
    </>
  )
}

function ExtraPage({ id, loc }: { id: ExtraId; loc: Location }) {
  if (id === "settings") return <SettingsExtraPage />
  if (id === "profile") return <MyProfilePage />
  if (id === "team") return <TeamExtra loc={loc} />
  return (
    <>
      <WireCard h={150}>
        <Bar w="38%" h={14} />
        <Bar w="64%" h={30} className="mt-4" />
      </WireCard>
      <WireList rows={4} />
      <WireList rows={3} />
    </>
  )
}

function IosHome() {
  // Who is looking decides the home page, the bottom nav and whether locations can be switched
  // (toggled from the bar above the phone; see useUserTypeStore).
  const userType = useUserTypeStore((s) => s.type)
  const assistantOn = useAssistantStore((s) => s.on)
  const view: View = userType === "employee" ? "employee" : "manager"
  const multi = canSwitchLocation(userType)
  const tabs: readonly TabId[] = userType === "employee" ? ["home", "shifts", "money", "chat"] : ["home", "shifts", "time", "chat"]
  const loc = useLocation()
  const [tab, setTab] = useState<TabId>("home")
  // The Home Shifts card opens today's schedule as its own page.
  // The one Schedule page, for whichever location opened it (Home's Shifts card or a location view's).
  const [scheduleLoc, setScheduleLoc] = useState<Location | null>(null)
  // A page opened from inside one location's view (its Sales, Labor or Team Health card): that location's data, above the view.
  const [locPage, setLocPage] = useState<{ loc: Location; id: HomePageId } | null>(null)
  const openLocPage = useCallback((l: Location, id: HomePageId) => setLocPage({ loc: l, id }), [])
  // A page opened from the More menu (a main page of its own: the tab bar stays, and More takes that page's icon).
  const [extra, setExtra] = useState<ExtraId | null>(null)
  // iPad: the tab bar becomes Apple's sidebar, and the app's content slides over to make room for it.
  const tablet = useViewStore((s) => s.device === "tablet")
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const paneLeft = tablet && sidebarOpen ? SIDEBAR_W : 0
  // iPad on its side has room for two columns: the content splits into a left side and a right side.
  const landscape = useViewStore((s) => s.orientation === "landscape")
  const split = tablet && landscape
  // A different kind of user can have different tabs: start again from Home.
  useEffect(() => {
    setTab("home")
    setLocOpen(null)
  }, [userType])
  // A single-location owner/manager is pinned to their location (a saved choice from another type doesn't leak over).
  const setLocation = useLocationStore((s) => s.setLocation)
  useEffect(() => {
    if (!multi) setLocation(LOCATIONS[0].id)
  }, [multi, setLocation])
  const locTitle = useLocTitle(loc)
  const [menuOpen, setMenuOpen] = useState(false)
  // The iPad sidebar's Locations row, while its menu is open (the menu hangs from it).
  const [sidebarLocEl, setSidebarLocEl] = useState<HTMLElement | null>(null)
  // The toolbar plus opens an action menu anchored to it; `screen` is where that menu renders.
  const [plusAnchor, setPlusAnchor] = useState<HTMLElement | null>(null)
  // Customize Dashboard (the Edit button on Home): the widgets jiggle and can be removed, the plus adds some back, the check finishes.
  const [editing, setEditing] = useState(false)
  const [addOpen, setAddOpen] = useState(false)
  useEffect(() => { setEditing(false) }, [tab, extra])
  const [screen, setScreen] = useState<HTMLDivElement | null>(null)
  // The Inbox's "..." menu (its anchor while open), its Show user photos toggle, and View Options.
  const [inboxMoreAnchor, setInboxMoreAnchor] = useState<HTMLElement | null>(null)
  const [inboxViewOpen, setInboxViewOpen] = useState(false)
  const inboxPhotos = useInboxViewStore((v) => v.photos)
  const closePlus = useCallback(() => setPlusAnchor(null), [])
  // "Add shift" and "Add event" from the plus menu are bottom sheets.
  const [shiftOpen, setShiftOpen] = useState(false)
  const [eventOpen, setEventOpen] = useState(false)
  // The Time tab's plus opens the Add time card page.
  const [timeCardOpen, setTimeCardOpen] = useState(false)
  const closeTimeCard = useCallback(() => setTimeCardOpen(false), [])
  const closeShift = useCallback(() => setShiftOpen(false), [])
  const closeEvent = useCallback(() => setEventOpen(false), [])
  // The Time page's filters: which sheet is open, and what each has chosen.
  const [filterSheet, setFilterSheet] = useState<FilterKind | null>(null)
  const [timeFilters, setTimeFilters] = useState<TimeFilters>(NO_FILTERS)
  const [profileOpen, setProfileOpen] = useState(false)
  // Where the profile sheet opens: the avatar goes straight to Account, the gear to the Settings list.
  const [profileStart, setProfileStart] = useState<"account" | undefined>("account")
  const openProfile = (start?: "account") => { setProfileStart(start); setProfileOpen(true) }
  // Find Cover lands on the Shifts tab with Open shifts picked; the filter goes back to All once used.
  const [shiftsFilter, setShiftsFilter] = useState<"open" | undefined>(undefined)
  const quickAction = (a: ManagerQuickAction) => {
    if (a === "addShift") return setShiftOpen(true)
    if (a === "findCover") { setHomePage(null); setLocOpen(null); setExtra(null); setShiftsFilter("open"); setTab("shifts"); return }
    setHomePage(null); setLocOpen(null); setExtra(a === "hire" ? "hiring" : "payroll")
  }
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [chatStart, setChatStart] = useState<string | undefined>(undefined)
  // Bumped each time a chat is chosen from the menu, so an open chat swaps in place instead of reopening.
  const [chatToken, setChatToken] = useState(0)
  // The assistant's past conversations (and the tabs) live in a menu under the app: a menu button, top left, slides the app aside.
  const closeAssistant = useCallback(() => setAssistantOpen(false), [])
  const [requestsOpen, setRequestsOpen] = useState(false)
  const [bell, setBell] = useState<HTMLButtonElement | null>(null)
  // The "Try the new Inbox" tip: shown once per load, pointing at the bell.
  const [inboxTip, setInboxTip] = useResetState(() => true)
  // ...but only once the first-load intro has played.
  useIntroTimer()
  const introPending = useIntroStore((st) => st.pending)
  const closeRequests = useCallback(() => setRequestsOpen(false), [])
  // An inbox row's conversation, pushed over the Inbox.
  const [inboxChat, setInboxChat] = useState<InboxTarget | null>(null)
  // Working through what needs you, one task at a time (InboxTasks).
  const [inboxQueue, setInboxQueue] = useState<{ items: InboxTarget[]; start: number } | null>(null)
  const closeInboxChat = useCallback(() => setInboxChat(null), [])
  // The bell badge is the number of requests still waiting on a decision.
  const decided = useRequestsStore((s) => s.decided)
  const added = useRequestsStore((s) => s.added)
  const scope = useScope()
  const pending = scope.reduce((n, l) => n + pendingFor(l, decided, added).length, 0)
  const [halfOpen, setHalfOpen] = useState(false)
  /** The Next Shift sheet, open on the shift the employee home's card showed. */
  const [nextShift, setNextShift] = useState<NextShift | null>(null)
  const closeNextShift = useCallback(() => setNextShift(null), [])
  const openedEvent = useEventSheetStore((st) => st.event)
  const closeEventSheet = useEventSheetStore((st) => st.close)
  /** My Shift, ported from the iOS hackathon build: the location it is open for. */
  const [myShiftLoc, setMyShiftLoc] = useState<Location | null>(null)
  // The location the time clock is for. Home has none, so someone with several locations picks one first (unless they're already clocked in somewhere).
  const [clockLoc, setClockLoc] = useState<Location | null>(null)
  const closeHalf = useCallback(() => setHalfOpen(false), [])
  // 0 = closed, 1 = open: the Time Clock half sheet's progress.
  const halfP = useMotionValue(0)
  const closeProfile = useCallback(() => setProfileOpen(false), [])
  // The dashboard widgets (manager log, earnings, shiftmates) open full pages above the tab bar.
  const [homePage, setHomePage] = useState<HomePageId | null>(null)
  const bumpHome = useScrollTopStore((s) => s.bumpHome)
  const closeHomePage = useCallback(() => setHomePage(null), [])
  // All Locations: its toolbar's search button opens a field at the top of the page.
  const [locSearch, setLocSearch] = useState(false)
  useEffect(() => {
    if (homePage !== "locations") setLocSearch(false)
  }, [homePage])
  // Home is a fixed overview of every location the person has. One location's own view opens from a row or header on it
  // (or, on iPad, from the sidebar), growing out of what was tapped; the X shrinks it back.
  const [locOpen, setLocOpen] = useState<{ loc: Location; from: Box; clone: ReactNode; matches?: Record<string, Rect> } | null>(null)
  const homeScope = multi ? LOCATIONS : [loc]
  const openLocation = useCallback((l: Location, row?: HTMLElement, clone?: ReactNode) => {
    setLocation(l.id)
    setHomePage(null)
    setExtra(null)
    setTab("home")
    const from = row ? boxOf(row) : null
    // The view fills the content pane, so measure from the pane's edge, not the screen's.
    // A Locations card's pieces match-cut into the page's header; the card's own look (the clone) still sits under them,
    // so a piece the page has no place for (sales and its change) stays on the card and cross-fades with it.
    const matches: Record<string, Rect> = {}
    row?.querySelectorAll<HTMLElement>("[data-match]").forEach((el) => {
      const r = rectOf(el)
      if (r) matches[el.dataset.match!] = { ...r, left: r.left - paneLeft }
    })
    const matched = Object.keys(matches).length > 0
    if (from) setLocOpen({ loc: l, from: { ...from, left: from.left - paneLeft }, clone: clone ?? <SidebarLocationBody l={l} />, matches: matched ? matches : undefined })
  }, [setLocation, paneLeft])
  // My Shifts grows out of the Shifts card, its calendar match-cut to the page's (measured from the pane's edge, as above).
  const [myShifts, setMyShifts] = useState<{ from: Box; clone: ReactNode; matches?: Record<string, Rect> } | null>(null)
  const openMyShifts = useCallback((card: HTMLElement, clone: ReactNode) => {
    const from = boxOf(card)
    if (!from) return
    const matches: Record<string, Rect> = {}
    card.querySelectorAll<HTMLElement>("[data-match]").forEach((el) => {
      const r = rectOf(el)
      if (r) matches[el.dataset.match!] = { ...r, left: r.left - paneLeft }
    })
    setMyShifts({ from: { ...from, left: from.left - paneLeft }, clone, matches: Object.keys(matches).length ? matches : undefined })
  }, [paneLeft])
  const closeMyShifts = useCallback(() => setMyShifts(null), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  // tabBarMinimizeBehavior(.onScrollDown): the tab bar collapses to one icon with the accessory nested beside it as
  // you scroll down, and comes back as you scroll up. Switched OFF: the bar stays fully expanded. Flip to re-enable.
  const MINIMIZE_ON_SCROLL = false
  const [minimized, setMinimized] = useState(false)
  const lastTop = useRef(0)
  // The "Home" title in the toolbar: 0 while the greeting shows, 1 once it has scrolled up under the toolbar, tracking
  // the scroll in between so the title rises in as the greeting leaves.
  const homeTitle = useMotionValue(0)
  const reduceTitle = useReducedMotion()
  const homeTitleY = useTransform(homeTitle, (p) => (reduceTitle ? 0 : (1 - p) * 8))
  // Leaving Home (or opening a page over it) starts the title hidden again; Home reopens scrolled to the top.
  useEffect(() => homeTitle.set(0), [tab, extra, homeTitle])
  const onScroll: ScrollHandler = (e) => {
    const el = e.currentTarget
    const greeting = el.querySelector("h1")
    if (greeting) {
      // The phone is drawn scaled, so screen distances come back to layout pixels.
      const scale = el.getBoundingClientRect().height / el.offsetHeight || 1
      const bottom = (greeting.getBoundingClientRect().bottom - el.getBoundingClientRect().top) / scale
      // The toolbar's title row ends at the safe area plus its 44pt height; the fade runs over the greeting's last 28pt.
      const toolbarBottom = parseFloat(getComputedStyle(el).getPropertyValue("--safe-top")) + 44 || 106
      homeTitle.set(Math.min(1, Math.max(0, (toolbarBottom + 8 - bottom) / 28)))
    }
    if (!MINIMIZE_ON_SCROLL) return
    const top = e.currentTarget.scrollTop
    const dy = top - lastTop.current
    if (Math.abs(dy) < 6) return
    lastTop.current = top
    if (dy > 0 && top > 24) setMinimized(true)
    else if (dy < 0) setMinimized(false)
  }

  // Phone-first prototype: the page itself never scrolls, only the screen does.
  useEffect(() => {
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = "hidden"
    return () => {
      document.documentElement.style.overflow = prev
    }
  }, [])

  // The time clock belongs to a location, but Home has none: the green dot says whether the person is clocked in anywhere.
  const clockByLoc = useTimeClockStore((s) => s.byLocation)
  const clockOf = (l: Location) => clockByLoc[l.id] ?? seedClock(l)
  const liveLoc = LOCATIONS.find((l) => clockOf(l).status !== "out") ?? null
  const clockedIn = LOCATIONS.some((l) => clockOf(l).status === "in")
  const sheetClock = useClock(clockLoc ?? loc)
  // Every time clock entry point opens My Shift, for the location the person is clocked in at (or this one).
  const openClock = () => setMyShiftLoc(multi ? (liveLoc ?? loc) : loc)
  // The tab bar's time clock, while clocked in somewhere. A pick from its menus is done once My Shift has loaded.
  const openFromAccessory = (launch: Parameters<ReturnType<typeof useMyShiftStore.getState>["setPendingLaunch"]>[0]) => {
    useMyShiftStore.getState().setPendingLaunch(launch)
    openClock()
  }
  const accessoryLoc = liveLoc && !myShiftLoc && !tablet ? liveLoc : null

  // The More menu's items, in the person's own order (Customize, from the gear in the menu's top row).
  const moreOrder = useMoreMenuStore((s) => s.order)
  const moreItems = inMenuOrder(
    [

      // The primary tabs first (Time is only here: the bar has no room for it), then the rest of the app.
      ...(["home", "shifts", "money", "chat", "time"] as const).filter((t) => tabs.includes(t) || t === "time").map((t) => {
        const def = TABS.find((x) => x.id === t)!
        const src = def.icon
        const mask = (size: string, url: string) => <span aria-hidden className={`block ${size} bg-current`} style={{ maskImage: `url(${url})`, WebkitMaskImage: `url(${url})`, maskSize: "100% 100%", WebkitMaskSize: "100% 100%" }} />
        const here = !extra && tab === t
        return { id: `tab:${t}`, label: def.label, icon: mask("size-6", src), activeIcon: mask("size-7", def.fill), current: here, active: t === "time" && here, badge: t === "chat" ? scope.reduce((n, l) => n + l.messages.filter((m) => m.unread).length, 0) : 0 }
      }),
      ...MORE_REST.filter((id) => userType !== "employee" || EMPLOYEE_MORE.includes(id)).map((id) => ({ id, ...EXTRA_PAGES[id] })).map(({ id, label, Icon }) => ({
              id,
              label,
              icon: <Icon size={24} stroke={1.75} />,
              activeIcon: <Icon size={28} stroke={1.8} />,
              current: extra === id,
              active: extra === id,
            })),
      // The prototype's own switches (who is looking, light or dark, the side panel), for a phone with no stage around it.
      { id: "prototype", label: "Prototype", icon: <IconAdjustments size={24} stroke={1.75} />, activeIcon: <IconAdjustments size={28} stroke={1.8} />, current: false, active: false },
    ],
    moreOrder,
  )
  const [prototypeOpen, setPrototypeOpen] = useState(false)
  const closePrototype = useCallback(() => setPrototypeOpen(false), [])
  const [customizeOpen, setCustomizeOpen] = useState(false)
  // A Messages conversation opened on a phone: a page of its own over the app.
  const [chatOpen, setChatOpen] = useState<ConvoRow | null>(null)

  return (
    <IosFrame header={<UserTypeToggle />} footer={<PrototypeFooter />}>
      {tablet && (
        <IpadSidebar
          tabs={tabs}
          tab={extra ? null : tab}
          onTab={(t) => { setProfileOpen(false); setHomePage(null); setLocOpen(null); setExtra(null); setTab(t) }}
          dots={{ chat: scope.some((l) => l.messages.some((m) => m.unread)) }}
          open={sidebarOpen}
          onToggle={() => setSidebarOpen((o) => !o)}
          locations={{ title: locTitle, open: !!sidebarLocEl, onOpen: setSidebarLocEl }}
          more={{
            items: moreItems.filter((m) => !m.id.startsWith("tab:") && m.id !== "settings"),
            onSelect: (id) => {
              if (id === "prototype") setPrototypeOpen(true)
              else if (id in EXTRA_PAGES) { setHomePage(null); setLocOpen(null); setExtra(id as ExtraId) }
            },
          }}
          onProfile={() => openProfile("account")}
          chats={userType === "employee" ? undefined : {
            onNew: () => { setChatStart(undefined); setChatToken((n) => n + 1); setAssistantOpen(true) },
          }}
        />
      )}
      {/* Everything but the sheets lives in this pane, which slides over as the sidebar opens and closes. */}
      <motion.div initial={false} animate={{ left: paneLeft }} transition={SIDEBAR_SPRING} className="absolute inset-y-0 right-0">
      {extra ? (
        <OverlayRoot.Provider value={screen}>
          <ScreenScroll key={extra} locationId={`${extra}:${loc.id}`} onScroll={onScroll} top={54} fade={false}>
            <ExtraPage id={extra} loc={loc} />
          </ScreenScroll>
        </OverlayRoot.Provider>
      ) : tab === "home" ? (
        <ScopeContext.Provider value={homeScope}>
          <OpenLocationContext.Provider value={multi ? openLocation : null}>
            {view === "manager" ? (
              <DashboardEditContext.Provider value={{ active: true, editing }}>
                <ManagerDashboard loc={loc} split={split} onScroll={onScroll} onOpenPage={setHomePage} onOpenInbox={() => { setInboxTip(false); setRequestsOpen(true) }} onOpenNote={setInboxChat} inboxChatOpen={!!inboxChat} onEdit={() => setEditing(true)} onOpenShifts={() => setScheduleLoc(loc)} onMessage={(p) => {
                  // A conversation with whoever is late, opened with a nudge already sent.
                  const first = p.who.split(" ")[0]
                  setChatOpen({ id: `${loc.id}:late:${p.who}`, kind: "dm", title: p.who, preview: "", time: "", unread: false, l: loc, thread: [{ from: "You", me: true, text: `Hi ${first}, your shift started at ${clockTime(p.start)}. Are you on your way?`, time: "Today " + clockTime(Math.floor(p.start) + 0.25).toLowerCase() }] })
                }} onOpenNextShift={setNextShift} onOpenMyShiftsPage={openMyShifts} onQuickAction={quickAction} />
              </DashboardEditContext.Provider>
            ) : (
              <EmployeeDashboard loc={loc} split={split} onScroll={onScroll} onOpenPage={setHomePage} onTimeOff={() => { setHomePage(null); setLocOpen(null); setExtra("timeoff") }} onAvailability={() => openProfile("account")} onOpenNextShift={setNextShift} onOpenMyShiftsPage={openMyShifts} />
            )}
          </OpenLocationContext.Provider>
        </ScopeContext.Provider>
      ) : tab === "chat" && tablet ? (
        <MessagesSplit key={loc.id} loc={loc} />
      ) : tab === "shifts" && split ? (
        <OverlayRoot.Provider value={screen}>
          <ShiftsPage key={loc.id} loc={loc} split />
        </OverlayRoot.Provider>
      ) : tab === "time" && split ? (
        <OverlayRoot.Provider value={screen}>
          <TimePage key={loc.id} loc={loc} split filters={timeFilters} onFilter={setFilterSheet} />
        </OverlayRoot.Provider>
      ) : (
        // Menus opened from a page (e.g. the Shifts filter) render into the screen overlay.
        <OverlayRoot.Provider value={screen}>
        <ScreenScroll key={tab} locationId={`${tab}:${loc.id}`} onScroll={onScroll} top={54} fade={false}>
          {tab === "money" && <MoneyPage loc={loc} />}
          {tab === "shifts" && <ShiftsPage loc={loc} initialFilter={shiftsFilter} onFilterUsed={() => setShiftsFilter(undefined)} />}
          {tab === "time" && <TimePage loc={loc} filters={timeFilters} onFilter={setFilterSheet} />}
          {tab === "chat" && <ChatPage loc={loc} onOpen={setChatOpen} />}
        </ScreenScroll>
        </OverlayRoot.Provider>
      )}
      <EdgeBlur
        // Rounds with the app surface while it is slid aside (the blur would otherwise spill past the corners).
        radius="var(--drawer-radius, 0px)"
        top={{ strength: 24, steps: 6, height: "calc(var(--safe-top) + 64px)" }}
        // Kept light: just enough blur and wash to lift the nav bar (and the clock bar) off whatever scrolls under it.
        bottom={tablet ? false : { strength: 10, steps: 6, height: "calc(var(--safe-bottom) + 96px)", tint: "var(--ios-page-tint, rgba(243,242,246,0.5))" }}
      />
      {/* "Home" in the toolbar's top-left spot, where other tabs put their title: it rises and fades in as the greeting
          scrolls up under the toolbar, and back out as it returns. Phone only: the iPad centres its titles. */}
      {tab === "home" && !extra && !tablet && !editing && (
        <motion.p
          aria-hidden
          className="pointer-events-none absolute left-4 z-20 flex h-11 items-center type-title-large tracking-[-0.43px] text-(--db-label-vibrant-primary)"
          style={{ top: "var(--safe-top)", opacity: homeTitle, y: homeTitleY }}
        >
          Home
        </motion.p>
      )}
      <Toolbar
        view={view}
        loc={loc}
        editDone={editing ? () => setEditing(false) : undefined}
        unread={pending}
        // Home has no title (the greeting says where you are) and no location switcher. "" keeps the location name out too.
        title={extra ? EXTRA_PAGES[extra].label : tab === "home" ? "" : undefined}
        subtitle={extra && EXTRA_PAGES[extra].scoped ? locTitle : undefined}
        // Home is a fixed overview, so only the other tabs have a switcher.
        canSwitch={extra ? EXTRA_PAGES[extra].scoped : tab !== "home"}
        onClock={openClock}
        // The time clock button, top right: on every page of a tablet; on a phone, for owners and managers on Home (employees have the bottom accessory).
        showClock={tablet || (userType === "employee" ? !extra : tab === "home" && !extra)}
        clockActive={clockedIn}
        hideBell={!!extra || tab !== "home"}
        // On a phone the profile is in the More menu; on a tablet, in the sidebar.
        hideProfile
        leading={
          editing ? (
            // Customizing: the menu button gives way to the plus that adds widgets.
            <IosGlass size="small" radius={999} className="flex size-11 shrink-0 items-center justify-center">
              <button onClick={() => setAddOpen(true)} aria-label="Add widgets" aria-haspopup="dialog" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
                <IconPlus size={24} stroke={1.75} />
              </button>
            </IosGlass>
          ) : extra === "profile" || extra === "settings" ? (
            <IosGlass size="small" radius={999} className="flex size-11 shrink-0 items-center justify-center">
              <button onClick={() => setExtra(null)} aria-label="Back" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
                <IconChevronLeft size={24} stroke={2} />
              </button>
            </IosGlass>
          ) : tablet ? (
            !sidebarOpen ? <SidebarToggle open={false} onClick={() => setSidebarOpen(true)} /> : undefined
          ) : undefined
        }
        actions={
          extra ? undefined : tab === "shifts" ? (
            <button
              aria-label="Add"
              aria-haspopup="menu"
              onClick={(e) => setPlusAnchor(e.currentTarget)}
              className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)"
            >
              <IconPlus size={24} stroke={1.75} />
            </button>
          ) : tab === "time" ? (
            <button aria-label="Add time entry" onClick={() => setTimeCardOpen(true)} className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
              <IconPlus size={24} stroke={1.75} />
            </button>
          ) : tab === "chat" ? (
            <>
              <button aria-label="New message" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
                <IconPlus size={24} stroke={1.75} />
              </button>
              <button aria-label="Search messages" className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
                <IconSearch size={24} stroke={1.75} />
              </button>
            </>
          ) : undefined
        } bellRef={setBell} onBell={() => { setInboxTip(false); setRequestsOpen(true) }} onTitle={() => setMenuOpen((o) => !o)} onProfile={() => openProfile("account")} />
      {tablet && (
        <LocationMenu
          open={!!sidebarLocEl}
          anchorEl={sidebarLocEl}
          onClose={() => setSidebarLocEl(null)}
          onAddLocation={multi ? undefined : () => {}}
          // On Home, picking a location opens its overview in the main area; on other pages it just changes the location.
          onPickLocation={tab === "home" || extra ? (l) => openLocation(l, sidebarLocEl ?? undefined, <span />) : undefined}
        />
      )}
      <LocationMenu open={menuOpen} onClose={closeMenu} onAddLocation={multi ? undefined : () => {}} />
      {myShifts && <MyShiftsView scope={view === "employee" ? [loc] : homeScope} from={myShifts.from} clone={myShifts.clone} matches={myShifts.matches} onClosed={closeMyShifts} />}
      {locOpen && <LocationView key={locOpen.loc.id} loc={locOpen.loc} from={locOpen.from} clone={locOpen.clone} matches={locOpen.matches} employee={view === "employee"} onClosed={() => { setLocOpen(null); setLocPage(null) }} onOpenShifts={setScheduleLoc} onOpenPage={openLocPage} />}
      <AnimatePresence>
        {chatOpen && (
          <FullPage key={chatOpen.id} title={chatOpen.title} onBack={() => setChatOpen(null)}>
            <ConversationPage m={chatOpen} />
          </FullPage>
        )}
        {scheduleLoc && (
          <OverlayRoot.Provider key="schedule" value={screen}>
            {/* Above an open location view (ExpandSurface, z 31), which can open it too. */}
            <div className="pointer-events-none absolute inset-0 z-[32] [&>*]:pointer-events-auto">
              <SchedulePage loc={scheduleLoc} onBack={() => setScheduleLoc(null)} />
            </div>
          </OverlayRoot.Provider>
        )}
        {locPage && locOpen && (
          <OverlayRoot.Provider key="loc-page" value={screen}>
            {/* Above the location view (ExpandSurface, z 31), like its schedule. */}
            <div className="pointer-events-none absolute inset-0 z-[32] [&>*]:pointer-events-auto">
              <FullPage title={HOME_PAGE_TITLES[locPage.id]} onBack={() => setLocPage(null)}>
                <ScopeContext.Provider value={[locPage.loc]}>
                  <HomePage id={locPage.id} loc={locPage.loc} />
                </ScopeContext.Provider>
              </FullPage>
            </div>
          </OverlayRoot.Provider>
        )}
        {requestsOpen && (
          <FullPage key="inbox" title="Inbox" leadingTitle bg="var(--db-bg-grouped-secondary)" onBack={closeRequests} action={
              <button onClick={(e) => setInboxMoreAnchor(e.currentTarget)} aria-label="More" aria-haspopup="menu" className="flex size-11 items-center justify-center text-(--ios-label)">
                <IconDots size={24} stroke={1.75} />
              </button>
            } footer={userType === "employee" || !assistantOn ? undefined : <InboxAskField scope={scope} onOpen={setInboxChat} onFilter={() => setInboxViewOpen(true)} />}>
            <InboxPage scope={scope} onOpen={setInboxChat} onQueue={(items, start) => setInboxQueue({ items, start })} />
          </FullPage>
        )}
        {inboxQueue && <InboxTasks key="inbox-tasks" items={inboxQueue.items} start={inboxQueue.start} onBack={() => setInboxQueue(null)} />}
        {inboxChat && (
          <FullPage key={`inbox-${inboxChat.id}`} fill leadingTitle instant={inboxChat.kind === "ask" && inboxChat.live} bg="var(--ios-page-plain)" title={inboxConvo(inboxChat).title} subtitle={inboxConvo(inboxChat).subtitle} onBack={closeInboxChat}>
            <InboxChat target={inboxChat} keyboardUp={inboxChat.kind === "ask" && inboxChat.live} />
          </FullPage>
        )}
        {homePage && (
          <FullPage
            key={homePage}
            title={HOME_PAGE_TITLES[homePage]}
            onBack={closeHomePage}
            footer={homePage === "log" ? <ManagerLogSearch /> : undefined}
            action={
              homePage === "locations" ? (
                <button aria-label="Search locations" aria-pressed={locSearch} onClick={() => setLocSearch((on) => !on)} className="flex size-9 items-center justify-center rounded-full text-(--db-label-vibrant-primary)">
                  <IconSearch size={22} stroke={2} />
                </button>
              ) : undefined
            }
          >
            {/* Menus (the Locations sort) pop over the whole screen, not into Home's layer under this page. */}
            <OverlayRoot.Provider value={screen}>
            <ScopeContext.Provider value={homeScope}>
              {homePage === "locations" ? (
                <OpenLocationContext.Provider value={multi ? openLocation : null}>
                  <LocationsPage scope={homeScope} searching={locSearch} onStopSearch={() => setLocSearch(false)} />
                </OpenLocationContext.Provider>
              ) : (
                <HomePage id={homePage} loc={loc} />
              )}
            </ScopeContext.Provider>
            </OverlayRoot.Provider>
          </FullPage>
        )}
      </AnimatePresence>
      {profileOpen && tablet && <ProfileSheet inline initialPage={profileStart} loc={loc} onClose={closeProfile} />}
      {/* On a tablet the chat opens in the content pane, so the sidebar and its list of chats stay beside it. */}
      {assistantOpen && userType !== "employee" && tablet && <AssistantSheet loc={loc} onClose={closeAssistant} startWith={chatStart} token={chatToken} showHistory={false} />}
      </motion.div>
      {!tablet && (
        <TabBar
          tabs={tabs.filter((t) => t !== "time")}
          dots={{ chat: scope.some((l) => l.messages.some((m) => m.unread)) }}
          tab={extra ? null : tab}
          onTab={(t) => {
            // Home again while on Home's own page: back to the top.
            if (t === "home" && tab === "home" && !extra && !homePage) bumpHome()
            setExtra(null)
            setTab(t)
            setMinimized(false)
            lastTop.current = 0
          }}
          more={{
            items: moreItems,
            header: { onProfile: () => { setHomePage(null); setLocOpen(null); setExtra("profile"); setMinimized(false); lastTop.current = 0 }, onSettings: () => { setHomePage(null); setLocOpen(null); setExtra("settings"); setMinimized(false); lastTop.current = 0 } },
            onSelect: (id) => {
              if (id === "prototype") setPrototypeOpen(true)
              else if (id === "tab:time" && userType === "employee") openClock()
              else if (id.startsWith("tab:")) {
                setExtra(null)
                setTab(id.slice(4) as TabId)
                setMinimized(false)
                lastTop.current = 0
              } else if (id in EXTRA_PAGES) {
                setExtra(id as ExtraId)
                setMinimized(false)
                lastTop.current = 0
              }
            },
          }}
          onAssistant={userType === "employee" || !assistantOn ? undefined : () => { setChatStart(undefined); setChatToken((n) => n + 1); setAssistantOpen(true) }}
          minimized={minimized}
          onExpand={() => setMinimized(false)}
          inlineAccessory={accessoryLoc && minimized ? <TimeClockAccessory loc={accessoryLoc} inline onOpen={openFromAccessory} menuContainer={screen} className="min-w-0 flex-1" /> : null}
        />
      )}
      {nextShift && <NextShiftSheet shift={nextShift} onClosed={closeNextShift} />}
      {prototypeOpen && <PrototypeSheet onClosed={closePrototype} />}
      {openedEvent && <EventSheet key={`${openedEvent.loc.id}:${openedEvent.title}`} event={openedEvent} onClosed={closeEventSheet} />}
      {halfOpen && (
        <HalfSheet
          progress={halfP}
          height={sheetHeightFor(clockLoc ? sheetClock.status : "out")}
          hideTitle
          variant="slide"
          title="Time Clock"
          onClosed={closeHalf}
          collapsed={null}
        >
          {(close) => clockLoc ? <TimeClockContent loc={clockLoc} close={close} onChangeLocation={multi && sheetClock.status === "out" ? () => setClockLoc(null) : undefined} /> : <ClockLocationStep onPick={setClockLoc} />}
        </HalfSheet>
      )}
      <AnimatePresence>
        {accessoryLoc && !minimized && (
          <motion.div
            key="accessory"
            className="absolute inset-x-[25px] z-20"
            style={{ bottom: "calc(var(--safe-bottom) + 62px)" }}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ duration: 0.3, ease: EASE.apple }}
          >
            <TimeClockAccessory loc={accessoryLoc} onOpen={openFromAccessory} menuContainer={screen} />
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {myShiftLoc && <MyShiftScreen key="my-shift" loc={myShiftLoc} onClose={() => setMyShiftLoc(null)} onChangeLocation={multi ? setMyShiftLoc : undefined} />}
      </AnimatePresence>
      <div ref={setScreen} className="pointer-events-none absolute inset-0 z-[45]" />
      <TipPopover
        anchor={bell}
        container={screen}
        open={inboxTip && !introPending && !inboxChat && tab === "home" && !extra && !homePage && !locOpen && !myShifts && !myShiftLoc && !scheduleLoc && !requestsOpen && !!bell}
        title="Try the new Inbox"
        text="Requests, approvals and updates now live in one place."
        icon={<TrayIcon size={34} />}
        onClose={() => setInboxTip(false)}
      />
      <ContextMenu
        anchor={inboxMoreAnchor}
        container={screen}
        items={[{ id: "photos", label: "Show user photos", checked: inboxPhotos }, { id: "view", label: "View Options" }]}
        onSelect={(id) => (id === "photos" ? useInboxViewStore.getState().set({ photos: !inboxPhotos }) : setInboxViewOpen(true))}
        onClose={() => setInboxMoreAnchor(null)}
      />
      {inboxViewOpen && <InboxViewSheet onClose={() => setInboxViewOpen(false)} />}
      <ContextMenu
        anchor={plusAnchor}
        container={screen}
        items={[
          { id: "shift", label: "Add Shift", icon: <IconCalendarPlus size={22} stroke={1.5} /> },
          { id: "event", label: "Add Event", icon: <IconCalendarEvent size={22} stroke={1.5} /> },
        ]}
        onSelect={(id) => {
          if (id === "shift") setShiftOpen(true)
          if (id === "event") setEventOpen(true)
        }}
        onClose={closePlus}
      />
      {addOpen && <AddWidgetsSheet multi={multi} onClose={() => setAddOpen(false)} />}
      {shiftOpen && <AddShiftSheet loc={loc} onClose={closeShift} />}
      {eventOpen && <AddEventSheet loc={loc} onClose={closeEvent} />}
      {assistantOpen && userType !== "employee" && !tablet && <AssistantSheet loc={loc} onClose={closeAssistant} startWith={chatStart} token={chatToken} />}
      {filterSheet && <TimeFilterSheet key={filterSheet} kind={filterSheet} loc={loc} value={timeFilters[filterSheet]} onApply={(v) => setTimeFilters((f) => ({ ...f, [filterSheet]: v }))} onClose={() => setFilterSheet(null)} />}
      {timeCardOpen && <TimeCardSheet loc={loc} onClose={closeTimeCard} />}
      {/* Outside the surface that slides aside, so they rise over the whole screen, whether or not the menu is open. */}
      {customizeOpen && !tablet && <CustomizeMenuSheet items={moreItems} onClose={() => setCustomizeOpen(false)} />}
      {profileOpen && !tablet && <ProfileSheet initialPage={profileStart} loc={loc} onClose={closeProfile} />}
    </IosFrame>
  )
}
