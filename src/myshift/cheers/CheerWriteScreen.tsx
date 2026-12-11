import { AnimatePresence, motion } from "motion/react"
import { cn } from "@/lib/utils"
import { solidWhite } from "../nav"
import { FG, SMOOTH, StaggeredAppear, TYPE } from "../ui"
import { CheerCategoryGrid, type CheerCategoryType } from "./CheerCategoryGrid"
import type { CheerTeammate } from "./CheerFlowScreen"
import { CheerMorphAvatar, CheerMorphName } from "./CheerMorph"

/** The list has faded and the avatar is on its way, then the rest comes in. */
export const AVATAR_LEAD = 0.15

/**
 * The second page of giving a shout out, which the flow brings in from the list: what the employee is celebrating
 * them for, then a note. Choosing a category folds the others away into one wide button and brings in the note.
 * The flow owns what's chosen and written (Share sits in its footer); the page draws it.
 *
 * Wrap in `StaggerRevealProvider value={isRevealed}` so the question and grid come in after the avatar.
 */
export function CheerWriteScreen({
  recipient,
  isRevealed,
  category,
  onCategory,
  note,
  onNote,
}: {
  recipient: CheerTeammate
  /** The page has settled in: the avatar at full size and the rest faded in. */
  isRevealed: boolean
  category?: CheerCategoryType
  onCategory: (type: CheerCategoryType | undefined) => void
  note: string
  onNote: (text: string) => void
}) {
  const firstName = recipient.name.trim().split(/\s+/)[0] ?? ""
  return (
    <div className="flex flex-col gap-6 px-2 pb-6">
      <div className="flex flex-col items-center gap-4 py-4">
        <CheerMorphAvatar id={recipient.id} name={recipient.name} avatarURL={recipient.avatarURL} isLarge={isRevealed} />
        <CheerMorphName id={recipient.id} className={cn(TYPE.display2, FG.primary, "inline-block max-w-full text-center")}>
          {recipient.name}
        </CheerMorphName>
      </div>

      <div className="flex flex-col gap-4">
        <StaggeredAppear index={0} delay={AVATAR_LEAD}>
          <h2 className={cn(TYPE.heading2, FG.primary)}>What are we celebrating {firstName} for?</h2>
        </StaggeredAppear>
        <StaggeredAppear index={1} delay={AVATAR_LEAD}>
          <CheerCategoryGrid selected={category} onSelect={onCategory} />
        </StaggeredAppear>
      </div>

      <AnimatePresence initial={false}>
        {category && (
          <motion.div
            className="-mt-6 overflow-hidden"
            initial={{ height: 0, opacity: 0, y: 40 }}
            animate={{ height: "auto", opacity: 1, y: 0 }}
            exit={{ height: 0, opacity: 0, y: 40 }}
            transition={{ duration: 0.5, ease: SMOOTH }}
          >
            <label className="flex flex-col gap-4 pt-6">
              <span className={cn(TYPE.heading2, FG.primary)}>Tell your team how {firstName} helped make your shift brighter</span>
              <textarea
                value={note}
                onChange={(e) => onNote(e.target.value)}
                placeholder="Note..."
                rows={4}
                className={cn(
                  TYPE.body1,
                  FG.primary,
                  "block max-h-[224px] min-h-32 w-full resize-none rounded-[26px] bg-(--db-fill-tertiary) p-4 outline-none [field-sizing:content] placeholder:text-(--db-label-tertiary) focus-visible:inset-ring-2 focus-visible:inset-ring-(--db-focus)",
                )}
              />
            </label>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The flow's footer: Share, a white capsule that hugs its label. It waits for a category. */
export function CheerShareButton({ disabled, onPress }: { disabled: boolean; onPress: () => void }) {
  return (
    <StaggeredAppear index={1} delay={AVATAR_LEAD} className="flex justify-center">
      <button type="button" disabled={disabled} onClick={onPress} className={cn(solidWhite, "h-[50px] w-auto min-w-[168px] px-5 type-body-large-emphasized")}>
        Share
      </button>
    </StaggeredAppear>
  )
}
