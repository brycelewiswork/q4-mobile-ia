import { useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { FG, TYPE } from "../ui"
import type { MyShiftCalendarEvent } from "./helpers"

const DATE = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
const TIME = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" })

/**
 * Swift `MyShiftCalendarEventEditor`: the system's "New Event" sheet (`EKEventEditViewController`) with the
 * shift filled in, dark. Title and location can be edited; the dates show as the system's date and time
 * chips. Add and Cancel both call `onDone`, as the Swift's delegate does: the app never reads the calendar.
 *
 * A sheet over the page: mount it inside `<AnimatePresence>` so it slides back down.
 */
export function MyShiftCalendarEventEditor({ event, onDone }: { event: MyShiftCalendarEvent; onDone: () => void }) {
  const [title, setTitle] = useState(event.title)
  const [location, setLocation] = useState(event.location ?? "")
  const [notes, setNotes] = useState(event.notes ?? "")

  return (
    <div className="ios-force-dark absolute inset-0 z-[6]">
      <motion.div
        aria-hidden
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        onClick={onDone}
      />
      <motion.div
        role="dialog"
        aria-modal
        aria-label="New Event"
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        transition={{ type: "spring", ...SPRING_FAST.smooth }}
        className="absolute inset-x-0 bottom-0 flex flex-col overflow-hidden rounded-t-[38px] bg-(--db-bg-grouped-primary)"
        style={{ top: "calc(var(--safe-top) + 10px)" }}
      >
        <div className="flex shrink-0 items-center gap-3 px-4 pt-4 pb-2">
          <GlassButton onClick={onDone}>Cancel</GlassButton>
          <h2 className={cn(TYPE.body1Bold, FG.primary, "min-w-0 flex-1 truncate text-center")}>New Event</h2>
          <GlassButton onClick={onDone} bold>
            Add
          </GlassButton>
        </div>

        <div className="[scrollbar-width:none] flex-1 space-y-[var(--space-s)] overflow-y-auto px-4 pt-3 pb-[calc(var(--safe-bottom)+24px)] [&::-webkit-scrollbar]:hidden">
          <Group>
            <TextRow label="Title" value={title} onChange={setTitle} />
            <TextRow label="Location" value={location} onChange={setLocation} />
          </Group>
          <Group>
            <DateRow label="Starts" date={event.start} />
            <DateRow label="Ends" date={event.end} />
          </Group>
          <Group>
            <label className="block py-3 pr-4">
              <span className="sr-only">Notes</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Notes"
                rows={3}
                className={cn(TYPE.body1, FG.primary, "block w-full resize-none bg-transparent outline-none placeholder:text-(--db-label-tertiary)")}
              />
            </label>
          </Group>
        </div>
      </motion.div>
    </div>
  )
}

function GlassButton({ onClick, bold, children }: { onClick: () => void; bold?: boolean; children: ReactNode }) {
  return (
    <IosGlass size="small" radius={999} className="shrink-0">
      <button
        type="button"
        onClick={onClick}
        className={cn(bold ? TYPE.body1Bold : TYPE.body1, FG.primary, "flex h-11 min-w-11 items-center justify-center rounded-full px-4 focus-visible:inset-ring-2 focus-visible:inset-ring-white/60 outline-none")}
      >
        {children}
      </button>
    </IosGlass>
  )
}

/** An inset grouped section: rows on the secondary grouped fill, divided by hairlines inset from the left. */
function Group({ children }: { children: ReactNode }) {
  return <div className="divide-y divide-white/10 overflow-hidden rounded-[26px] bg-(--db-bg-grouped-secondary) [&>*]:ml-4 [&>*]:pl-0">{children}</div>
}

function TextRow({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="flex min-h-[52px] items-center pr-4">
      <span className="sr-only">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={label}
        className={cn(TYPE.body1, FG.primary, "w-full bg-transparent outline-none placeholder:text-(--db-label-tertiary)")}
      />
    </label>
  )
}

function DateRow({ label, date }: { label: string; date: Date }) {
  return (
    <div className="flex min-h-[52px] items-center gap-2 pr-4">
      <span className={cn(TYPE.body1, FG.primary, "flex-1")}>{label}</span>
      <span className={cn(TYPE.body1, FG.primary, "rounded-lg bg-(--db-fill-tertiary) px-2.5 py-1.5")}>{DATE.format(date)}</span>
      <span className={cn(TYPE.body1, FG.primary, "rounded-lg bg-(--db-fill-tertiary) px-2.5 py-1.5 tabular-nums")}>{TIME.format(date)}</span>
    </div>
  )
}
