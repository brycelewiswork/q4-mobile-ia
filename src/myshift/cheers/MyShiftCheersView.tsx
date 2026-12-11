import { IconArrowRight, IconPlus } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { Cheer, MyShiftCheersViewState } from "../types"
import { FG, TYPE, useMyShiftHandler } from "../ui"
import { CHEER_CARD_PADDING, MyShiftCheerCard } from "./MyShiftCheerCard"
import { MyShiftCarousel } from "./MyShiftCarousel"

/** How many shout outs the row holds. The rest are behind "See more". */
export const CHEERS_CAROUSEL_LIMIT = 10

type Entry = { id: string; cheer?: Cheer }
const SEE_MORE: Entry = { id: "see-more" }

/**
 * "Shout outs": the latest shout outs given at the employee's location, as a row of cards that scrolls sideways,
 * newest first, ending in "See more", which opens all of them. The "+" gives one.
 */
export function MyShiftCheersView({ state }: { state: MyShiftCheersViewState }) {
  const handler = useMyShiftHandler()
  const cheers: Entry[] = state.cheers.slice(0, CHEERS_CAROUSEL_LIMIT).map((cheer) => ({ id: cheer.id, cheer }))
  const hasMore = state.hasMore || state.cheers.length > CHEERS_CAROUSEL_LIMIT
  const entries = hasMore ? [...cheers, SEE_MORE] : cheers

  return (
    <section className="flex flex-col gap-1" aria-label="Shout outs">
      {/* In line with what's inside the cards under it, and level with the "+" tap target. */}
      <div className="flex min-h-11 items-center" style={{ paddingLeft: CHEER_CARD_PADDING }}>
        <h2 className={cn(TYPE.heading2, FG.primary, "flex-1")}>Shout outs</h2>
        <button type="button" onClick={handler.giveCheer} aria-label="Give a shout out" className={cn("flex size-11 items-center justify-center", FG.primary)}>
          <IconPlus size={22} stroke={2.25} />
        </button>
      </div>
      <MyShiftCarousel items={entries} fillsWidth={(e) => e.cheer !== undefined} label="Shout outs">
        {(entry) =>
          entry.cheer ? (
            <MyShiftCheerCard cheer={entry.cheer} onToggleLike={() => handler.toggleCheerLike(entry.id)} />
          ) : (
            <SeeMoreCard onPress={handler.showAllCheers} />
          )
        }
      </MyShiftCarousel>
    </section>
  )
}

/** The last thing in the row: opens every shout out. No card behind it, only the arrow and the words. */
function SeeMoreCard({ onPress }: { onPress: () => void }) {
  return (
    <button type="button" onClick={onPress} className={cn("flex min-h-[212px] w-[120px] flex-col items-center justify-center gap-3", FG.primary)}>
      <span className="flex size-11 items-center justify-center rounded-full bg-(--db-fill-tertiary)">
        <IconArrowRight size={22} stroke={2.25} />
      </span>
      <span className={TYPE.body1Bold}>See more</span>
    </button>
  )
}
