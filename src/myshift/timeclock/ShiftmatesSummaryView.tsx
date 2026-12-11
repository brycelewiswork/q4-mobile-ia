import { IconChevronRight } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { Person } from "../types"
import { FG, TYPE, useMyShiftHandler } from "../ui"

/** How many people are named before the rest are summed up. */
const NAMED_COUNT = 2

/**
 * Swift `ShiftmatesSummaryView`: the people on the shift, under the sentence, "with Maya, Priya, and 3 others".
 * The whole line opens Shiftmates, with everyone working that day.
 */
export function ShiftmatesSummaryView({ coworkers }: { coworkers: Person[] }) {
  const handler = useMyShiftHandler()
  const named = coworkers.slice(0, NAMED_COUNT)
  const others = coworkers.length - named.length
  if (named.length === 0) return null

  // A comma while more names or the "others" follow, "and" between exactly two people.
  const separator = (index: number) => (others > 0 ? "," : index === 0 && named.length === 2 ? " and" : "")

  return (
    <button
      type="button"
      onClick={() => handler.showShiftmates()}
      aria-description="Shows everyone working today"
      // 44pt to tap, without moving the line off its 24pt row.
      className={cn(
        "-my-2.5 flex min-h-11 max-w-full items-center gap-1.5 self-start rounded-md text-left transition-opacity active:opacity-70",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
        TYPE.body1,
      )}
    >
      <span className={FG.secondary}>with</span>
      {named.map((person, i) => (
        <span key={person.id} className="flex min-w-0 items-center gap-1.5">
          <SmallAvatar person={person} />
          <span className="truncate">
            <span className={cn("font-bold", FG.primary)}>{person.firstName}</span>
            <span className={FG.secondary}>{separator(i)}</span>
          </span>
        </span>
      ))}
      {others > 0 && <span className={cn("shrink-0 truncate", FG.secondary)}>{others === 1 ? "and 1 other" : `and ${others} others`}</span>}
      <IconChevronRight aria-hidden size={14} stroke={2.75} className={cn("shrink-0", FG.secondary)} />
    </button>
  )
}

/**
 * Designbase `Avatar(size: .small)`, 24pt, held in light mode as the Swift does (its tokens flip in dark and
 * leave the initials white on white): `feedbackAccentSurface` (purple 50) under `actionBrand` (purple 600)
 * initials, a 1pt `surface` (white) border. Literal light values, since the page's tokens are forced dark.
 */
function SmallAvatar({ person }: { person: Person }) {
  const initial = (person.firstName[0] ?? "").toLocaleUpperCase()
  return (
    <span aria-hidden className="relative flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e9e2fd] text-[12px] leading-[18px] font-bold tracking-[0.72px] text-[#8f55e5]">
      {person.avatarURL ? <img src={person.avatarURL} alt="" className="absolute inset-0 size-full object-cover" /> : initial}
      <span className="absolute inset-0 rounded-full inset-ring-1 inset-ring-white" />
    </span>
  )
}
