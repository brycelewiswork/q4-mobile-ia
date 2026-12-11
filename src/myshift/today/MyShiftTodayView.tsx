import { cn } from "@/lib/utils"
import type { MyShiftTodayViewState } from "../types"
import { FG, MaterialCard, TYPE } from "../ui"
import { MyShiftTasksCard } from "./MyShiftTasksCard"

type Note = NonNullable<MyShiftTodayViewState["note"]>

/** Swift `MyShiftTodayView`: "Today", the shift's note from whoever left it, and the tasks for the day. */
export function MyShiftTodayView({ state }: { state: MyShiftTodayViewState }) {
  return (
    <section className="flex flex-col gap-3">
      {/* In line with what is inside the card under it. */}
      <h2 className={cn(TYPE.heading2, FG.primary, "px-4")}>Today</h2>
      {state.note && <NoteCard note={state.note} />}
      {state.tasks && <MyShiftTasksCard state={state.tasks} isExpanded />}
    </section>
  )
}

/** The note's author and what it says, such as "Alex Morgan left a note for you". */
function NoteCard({ note }: { note: Note }) {
  const authorName = note.authorName?.trim() || undefined
  return (
    <MaterialCard className="flex w-full flex-col gap-2 p-4">
      {authorName ? (
        // It wraps onto a second line when the words are large.
        <div className="flex flex-wrap items-center gap-1">
          <span className="flex min-w-0 items-center gap-2">
            <Avatar name={authorName} />
            <span className={cn(TYPE.body1Bold, FG.primary, "truncate")}>{authorName}</span>
          </span>
          <span className={cn(TYPE.body1Bold, FG.primary)}>left a note for you</span>
        </div>
      ) : (
        <span className={cn(TYPE.body1Bold, FG.primary)}>Shift note</span>
      )}
      <p className={cn(TYPE.body1, FG.secondary)}>{note.text}</p>
    </MaterialCard>
  )
}

/**
 * Designbase `Avatar(size: .small)`: 24pt, one initial in `.label` type, with a 1pt border. The Swift forces it
 * light (its tokens flip in dark and leave the initials white on white), so these are the light values of
 * `feedbackAccentSurface` (purple50), `surface` (white) and `actionBrand` (purple600), held on an always-dark page.
 */
function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden
      className="flex size-6 shrink-0 items-center justify-center rounded-full bg-[#dbd3fc] text-[12px] leading-[18px] font-bold text-[#731fe2] inset-ring-1 inset-ring-white"
    >
      {name.charAt(0).toUpperCase()}
    </span>
  )
}
