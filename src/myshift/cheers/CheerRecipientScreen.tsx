import { Fragment } from "react"
import { IconChevronRight } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { FG, TYPE } from "../ui"
import type { CheerTeammate } from "./CheerFlowScreen"
import { CheerMorphAvatar, CheerMorphName } from "./CheerMorph"

/** The avatar's width and the gap after it, so the dividers start under the names. */
const DIVIDER_INSET = 60

/**
 * The first page of giving a shout out: who to give it to. A list over the sky the flow draws, like Shiftmates;
 * picking someone moves on to the page to write it, their avatar and name traveling with them.
 */
export function CheerRecipientScreen({ teammates, onSelect }: { teammates: CheerTeammate[]; onSelect: (teammate: CheerTeammate) => void }) {
  return (
    <div className="flex flex-col pb-4">
      {teammates.map((t, i) => (
        <Fragment key={t.id}>
          {i > 0 && <div className="h-px scale-y-50 bg-(--db-divider-non-opaque)" style={{ marginLeft: DIVIDER_INSET }} />}
          <button type="button" onClick={() => onSelect(t)} className="flex w-full items-center gap-3 py-2.5 text-left">
            <CheerMorphAvatar id={t.id} name={t.name} avatarURL={t.avatarURL} isLarge={false} />
            <span className="min-w-0 flex-1">
              <CheerMorphName id={t.id} className={cn(TYPE.body1, FG.primary, "inline-block max-w-full truncate align-top")}>
                {t.name}
              </CheerMorphName>
            </span>
            <IconChevronRight size={20} stroke={2} className={cn("shrink-0", FG.secondary)} aria-hidden />
          </button>
        </Fragment>
      ))}
    </div>
  )
}
