import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "motion/react"
import { IconChevronDown, IconCircleCheckFilled, IconCamera } from "@tabler/icons-react"
import type { Location } from "@/data/locations"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { SkyBackground } from "./sky/SkyBackground"
import { CoverPage, solidWhite } from "./nav"
import { DEFAULT_PADDING, FG, MaterialCard, MyShiftHandlerProvider, SMOOTH, StaggerRevealProvider, StaggeredAppear, TYPE } from "./ui"
import { useMyShift, shiftmatesFor, type MyShiftExtras } from "./useMyShift"
import { scheduledShift, useSimNow } from "./store"
import { time } from "./phrasing"
import type { MyShiftEventHandler, ShiftTitle } from "./types"
import { TimeClockView } from "./timeclock/TimeClockView"
import { MyShiftTodayView } from "./today/MyShiftTodayView"
import { MyShiftLocationView } from "./location/MyShiftLocationView"
import { MyShiftCheersView } from "./cheers/MyShiftCheersView"
import { MyShiftAllCheersScreen } from "./cheers/MyShiftAllCheersScreen"
import { CheerFlowScreen } from "./cheers/CheerFlowScreen"
import { CHEER_TEAMMATES, cheerSamples } from "./cheers/fixtures"
import { MyShiftEndOfDayView } from "./endofday/MyShiftEndOfDayView"
import { MyShiftWrapView } from "./endofday/MyShiftWrapView"
import { MyShiftCalendarEventEditor } from "./endofday/MyShiftCalendarEventEditor"
import { calendarEventForNextShift, type MyShiftCalendarEvent } from "./endofday/helpers"
import { ShiftmatesScreen } from "./shiftmates/ShiftmatesScreen"

/**
 * The My Shift page (Swift `MyShiftScreen` + `MyShiftView`): a full-screen cover inside the phone, always dark
 * over the sky at the location. The time clock keeps going when it goes away, so its top-left button minimizes.
 *
 * Mount inside `<AnimatePresence>`; it slides up from the bottom.
 */
export function MyShiftScreen({ loc, onClose, onChangeLocation }: { loc: Location; onClose: () => void; onChangeLocation?: (loc: Location) => void }) {
  const extras = useExtras(loc)
  const { state, handler: base, hasUnsentEndOfDay, coords } = useMyShift(loc, extras, { onChangeLocation, onClose })
  const now = useSimNow()

  // MARK: Navigation (Swift's navigationDestination / fullScreenCover / sheet)
  const [route, setRoute] = useState<null | "shiftmates" | "allCheers" | "cheerFlow" | "nextShift" | "trade">(null)
  const [calendarEvent, setCalendarEvent] = useState<MyShiftCalendarEvent | null>(null)
  const [photoTask, setPhotoTask] = useState<{ id: number; title: string } | null>(null)
  const [confirmingClose, setConfirmingClose] = useState(false)
  const [headingAway, setHeadingAway] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number>(0)
  const showToast = useCallback((text: string) => {
    window.clearTimeout(toastTimer.current)
    setToast(text)
    toastTimer.current = window.setTimeout(() => setToast(null), 2600)
  }, [])
  useEffect(() => () => window.clearTimeout(toastTimer.current), [])

  const rows = state.today?.tasks?.rows
  const handler: MyShiftEventHandler = {
    ...base,
    rateShift: (r) => {
      if (state.endOfDay?.rating !== r) base.rateShift(r)
    },
    completeTask: (id) => {
      const row = rows?.find((t) => t.id === id)
      if (row?.needsPhoto && !row.isCompleted) setPhotoTask({ id, title: row.title })
      else base.completeTask(id)
    },
    showShiftmates: () => setRoute("shiftmates"),
    showAllCheers: () => setRoute("allCheers"),
    giveCheer: () => setRoute("cheerFlow"),
    loadMoreCheers: () => {},
    openNextShift: () => setRoute("nextShift"),
    tradeNextShift: () => setRoute("trade"),
    addNextShiftToCalendar: () => {
      const next = state.endOfDay?.nextShift
      if (next) setCalendarEvent(calendarEventForNextShift(next))
    },
    // The Swift closes the page and opens task management; the sketch has no task page to open.
    openAllTasks: onClose,
    // The sketch never denies location access.
    enableLocation: () => {},
  }

  const close = () => (hasUnsentEndOfDay ? setConfirmingClose(true) : onClose())

  // Escape minimizes, unless a page on top takes it.
  useEffect(() => {
    if (route || calendarEvent || photoTask || confirmingClose) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  })

  const eod = state.endOfDay
  const title: ShiftTitle | undefined = eod ? (eod.isWrapped ? undefined : { day: "Clocked out", hours: eod.date }) : state.timeClock.shiftTitle
  const reduce = useReducedMotion()

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", ...SPRING_FAST.snappy }}
      role="dialog"
      aria-label="My shift"
      className="ios-force-dark absolute inset-0 z-[40] overflow-hidden bg-(--db-bg-primary)"
    >
      <SkyBackground latitude={coords.latitude} longitude={coords.longitude} />
      <MyShiftHandlerProvider value={handler}>
        <LayoutGroup id="timeline-morph">
          <AnimatePresence initial={false}>
            {eod?.isWrapped ? (
              <motion.div
                key="wrap"
                className="absolute inset-0"
                initial={{ opacity: 0, scale: reduce ? 1 : 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: reduce ? 1 : 0.95 }}
                transition={{ duration: 0.5, ease: SMOOTH }}
              >
                <MyShiftWrapView />
              </motion.div>
            ) : eod ? (
              <Scroller key="eod" footer>
                <MyShiftEndOfDayView state={eod} onHeadingScrolledAway={setHeadingAway} />
              </Scroller>
            ) : (
              <Scroller key="shift">
                <ShiftSections state={state} onHeadingScrolledAway={setHeadingAway} />
              </Scroller>
            )}
          </AnimatePresence>
        </LayoutGroup>

        {/* Toolbar: minimize, and the shift's title once the heading has scrolled under it. */}
        <div className="pointer-events-none absolute inset-x-0 z-[2] flex items-center gap-3 px-4" style={{ top: "var(--safe-top)" }}>
          <IosGlass size="small" radius={999} className="pointer-events-auto flex size-11 shrink-0 items-center justify-center">
            <button onClick={close} aria-label="Minimize" className={cn("flex size-11 items-center justify-center rounded-full", FG.primary)}>
              <IconChevronDown size={22} stroke={2.5} />
            </button>
          </IosGlass>
          <motion.div
            className="min-w-0 flex-1 text-center"
            initial={false}
            animate={{ opacity: title && headingAway ? 1 : 0 }}
            transition={{ duration: 0.25, ease: SMOOTH }}
            aria-hidden={!(title && headingAway)}
          >
            {title && (
              <>
                <div className={cn(TYPE.body2Bold, FG.primary, "truncate")}>{title.day}</div>
                <div className={cn(TYPE.caption, FG.secondary, "-mt-0.5 truncate")}>{title.hours}</div>
              </>
            )}
          </motion.div>
          <div className="w-11 shrink-0" />
        </div>

        {/* Done, on the bottom bar while the end of day is open. */}
        <AnimatePresence>
          {eod && !eod.isWrapped && (
            <motion.div
              key="done"
              className="absolute inset-x-4 z-[2]"
              style={{ bottom: "calc(var(--safe-bottom) + 12px)" }}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.4, ease: SMOOTH }}
            >
              <button onClick={handler.finishDay} className={cn(solidWhite, TYPE.body1Bold)}>
                Done
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pages on top. */}
        <AnimatePresence>
          {route === "shiftmates" && (
            <ShiftmatesScreen
              key="shiftmates"
              state={shiftmatesFor(loc, now)}
              hours={(() => {
                const s = scheduledShift(loc)
                return s && `${time(s.start)} – ${time(s.end)}`
              })()}
              onBack={() => setRoute(null)}
              onMessage={(p) => showToast(`Message to ${p.name.split(" ")[0]} started`)}
            />
          )}
          {route === "allCheers" && <MyShiftAllCheersScreen key="all" state={state.cheers} onBack={() => setRoute(null)} />}
          {route === "cheerFlow" && (
            <CheerFlowScreen
              key="cheer"
              teammates={CHEER_TEAMMATES}
              onClose={() => setRoute(null)}
              onSent={() => {
                setRoute(null)
                showToast("Shout out sent")
              }}
            />
          )}
          {route === "nextShift" && eod?.nextShift && (
            <CoverPage key="next" title="Shift details" onClose={() => setRoute(null)}>
              <MaterialCard className="flex flex-col gap-3 p-4">
                <Detail label="Day" value={eod.nextShift.day} />
                <Detail label="Hours" value={eod.nextShift.hours} />
                {eod.nextShift.role && <Detail label="Role" value={eod.nextShift.role} />}
                {eod.nextShift.location && <Detail label="Location" value={eod.nextShift.location} />}
              </MaterialCard>
            </CoverPage>
          )}
          {route === "trade" && eod?.nextShift && (
            <TradePage
              key="trade"
              shift={`${eod.nextShift.day}, ${eod.nextShift.hours}`}
              people={shiftmatesFor(loc, now).onTheClock.concat(shiftmatesFor(loc, now).later).map((p) => p.name)}
              onClose={() => setRoute(null)}
              onSent={(name) => {
                setRoute(null)
                showToast(`Trade offered to ${name.split(" ")[0]}`)
              }}
            />
          )}
          {photoTask && (
            <CoverPage
              key="photo"
              title={photoTask.title}
              subtitle="Add a photo to complete"
              onClose={() => setPhotoTask(null)}
              footer={
                <button
                  className={cn(solidWhite, TYPE.body1Bold)}
                  onClick={() => {
                    base.completeTask(photoTask.id)
                    setPhotoTask(null)
                  }}
                >
                  Complete task
                </button>
              }
            >
              <MaterialCard className="flex aspect-[4/3] flex-col items-center justify-center gap-2">
                <IconCamera size={32} stroke={1.75} className={FG.secondary} />
                <span className={cn(TYPE.body2, FG.secondary)}>Photo added</span>
              </MaterialCard>
            </CoverPage>
          )}
          {calendarEvent && <MyShiftCalendarEventEditor key="cal" event={calendarEvent} onDone={() => setCalendarEvent(null)} />}
          {confirmingClose && (
            <ActionSheet
              key="confirm"
              title="Send your tips and rating before closing?"
              onCancel={() => setConfirmingClose(false)}
              actions={[
                {
                  label: "Save and close",
                  onSelect: () => {
                    setConfirmingClose(false)
                    handler.finishDay()
                  },
                },
                {
                  label: "Discard",
                  destructive: true,
                  onSelect: () => {
                    setConfirmingClose(false)
                    onClose()
                  },
                },
              ]}
            />
          )}
        </AnimatePresence>

        <Toast text={toast} />
      </MyShiftHandlerProvider>
    </motion.div>
  )
}

/** The page during the shift: the time clock, then today, the location and shout outs, coming in one after another. */
function ShiftSections({ state, onHeadingScrolledAway }: { state: ReturnType<typeof useMyShift>["state"]; onHeadingScrolledAway: (away: boolean) => void }) {
  const loading = state.timeClock.phase === "loading"
  const [revealed, setRevealed] = useState(false)
  useEffect(() => {
    if (loading || revealed) return
    const id = window.setTimeout(() => setRevealed(true), 80)
    return () => clearTimeout(id)
  }, [loading, revealed])
  return (
    <StaggerRevealProvider value={revealed}>
      <div className="flex flex-col gap-8">
        <TimeClockView state={state.timeClock} onHeadingScrolledAway={onHeadingScrolledAway} />
        {!loading && (
          <>
            {state.today && (
              <StaggeredAppear index={0}>
                <MyShiftTodayView state={state.today} />
              </StaggeredAppear>
            )}
            {state.location && (
              <StaggeredAppear index={1}>
                <MyShiftLocationView state={state.location} />
              </StaggeredAppear>
            )}
            {state.cheers && (
              <StaggeredAppear index={2}>
                <MyShiftCheersView state={state.cheers} />
              </StaggeredAppear>
            )}
          </>
        )}
      </div>
    </StaggerRevealProvider>
  )
}

/** The page's scroller, under the toolbar's soft edge. Fades as a whole when the page swaps content. */
function Scroller({ children, footer }: { children: ReactNode; footer?: boolean }) {
  return (
    <motion.div
      className="[scrollbar-width:none] absolute inset-0 overflow-y-auto [&::-webkit-scrollbar]:hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.7, ease: SMOOTH }}
      style={{
        padding: DEFAULT_PADDING,
        paddingTop: `calc(var(--safe-top) + 56px)`,
        paddingBottom: footer ? "calc(var(--safe-bottom) + 84px)" : "calc(var(--safe-bottom) + 24px)",
        maskImage: "linear-gradient(transparent calc(var(--safe-top) + 16px), #000 calc(var(--safe-top) + 60px))",
      }}
    >
      {children}
    </motion.div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className={cn(TYPE.body2, FG.secondary)}>{label}</span>
      <span className={cn(TYPE.body1, FG.primary, "text-right")}>{value}</span>
    </div>
  )
}

/** A stand-in for `FindTradeScreen`: offer the shift to someone on the team. */
function TradePage({ shift, people, onClose, onSent }: { shift: string; people: string[]; onClose: () => void; onSent: (name: string) => void }) {
  const [picked, setPicked] = useState<string | null>(null)
  return (
    <CoverPage
      title="Trade shift"
      subtitle={shift}
      onClose={onClose}
      footer={
        <button disabled={!picked} onClick={() => picked && onSent(picked)} className={cn(solidWhite, TYPE.body1Bold)}>
          Offer trade
        </button>
      }
    >
      <MaterialCard className="flex flex-col py-1">
        {people.map((name) => (
          <button key={name} onClick={() => setPicked(name)} className={cn("flex min-h-12 items-center justify-between px-4 text-left", TYPE.body1, FG.primary)}>
            {name}
            {picked === name && <IconCircleCheckFilled size={22} className="text-white" />}
          </button>
        ))}
        {people.length === 0 && <p className={cn("p-4", TYPE.body2, FG.secondary)}>No one else is scheduled.</p>}
      </MaterialCard>
    </CoverPage>
  )
}

/** Swift `.confirmationDialog`: an action sheet over a dim, the title above its actions and Cancel apart. */
function ActionSheet({ title, actions, onCancel }: { title: string; actions: { label: string; destructive?: boolean; onSelect: () => void }[]; onCancel: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel()
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [onCancel])
  return (
    <motion.div className="absolute inset-0 z-[10]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <button aria-label="Cancel" className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <motion.div
        role="alertdialog"
        aria-label={title}
        className="absolute inset-x-2 flex flex-col gap-2"
        style={{ bottom: "calc(var(--safe-bottom) + 8px)" }}
        initial={{ y: "110%" }}
        animate={{ y: 0 }}
        exit={{ y: "110%" }}
        transition={{ type: "spring", ...SPRING_FAST.snappy }}
      >
        <div className="flex flex-col overflow-hidden rounded-[14px] bg-[#2c2c2e]/95 backdrop-blur-xl">
          <p className={cn("px-4 py-3 text-center", TYPE.caption, FG.secondary)}>{title}</p>
          {actions.map((a) => (
            <button
              key={a.label}
              onClick={a.onSelect}
              className={cn("h-14 border-t border-white/10 type-body-large active:bg-white/10", a.destructive ? "text-(--db-label-negative,#ff453a)" : "text-[#0a84ff]")}
            >
              {a.label}
            </button>
          ))}
        </div>
        <button onClick={onCancel} className="h-14 rounded-[14px] bg-[#2c2c2e] type-body-large-emphasized text-[#0a84ff] active:bg-[#3a3a3c]">
          Cancel
        </button>
      </motion.div>
    </motion.div>
  )
}

/** Designbase's success toast, under the toolbar. */
function Toast({ text }: { text: string | null }) {
  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key={text}
          role="status"
          className="pointer-events-none absolute inset-x-0 z-[20] flex justify-center"
          style={{ top: "calc(var(--safe-top) + 52px)" }}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.3, ease: SMOOTH }}
        >
          <IosGlass size="small" radius={999} className="flex items-center gap-2 px-4 py-2.5">
            <IconCircleCheckFilled size={18} className="text-[#30d158]" />
            <span className={cn(TYPE.body2Bold, FG.primary)}>{text}</span>
          </IosGlass>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** The note, tasks and shout outs the sketch's location data can give. */
function useExtras(loc: Location): MyShiftExtras {
  return useMemo(() => {
    const log = loc.managerLog[0]
    return {
      note: log && { authorName: log.author, text: log.note },
      tasks: loc.tasks.slice(0, 4).map((t, i) => ({ id: i + 1, title: t.title, needsPhoto: i === 1 })),
      cheers: cheerSamples(),
    }
  }, [loc])
}
