import { useEffect, useRef, useState } from "react"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { CoverPage } from "../nav"
import { StaggerRevealProvider } from "../ui"
import { CHEER_CATEGORIES, type CheerCategoryType } from "./CheerCategoryGrid"
import { CHEER_MORPH_TRANSITION } from "./CheerMorph"
import { CheerRecipientScreen } from "./CheerRecipientScreen"
import { CheerShareButton, CheerWriteScreen } from "./CheerWriteScreen"

/** Someone at the location a shout out can go to. */
export type CheerTeammate = { id: number; name: string; role?: string; avatarURL?: string }

/** What `onSent` gets: who it's for, the category's title ("Team Player"), and the note (may be empty). */
export type CheerSentPayload = { recipient: CheerTeammate; title: string; message: string }

/**
 * Giving a shout out, as a full-screen cover: who to give it to, then what for. Both pages live in one view over
 * one sky (Swift `CheerFlowScreen`), so picking someone fades the list away while their avatar and name move to
 * where the next page holds them, and going back moves them home again.
 *
 * The cover's button closes the flow from the list and goes back to it from the second page (also Escape).
 */
export function CheerFlowScreen({ teammates, onClose, onSent }: { teammates: CheerTeammate[]; onClose: () => void; onSent: (payload: CheerSentPayload) => void }) {
  const [recipient, setRecipient] = useState<CheerTeammate>()
  /** The second page has settled in: the avatar at full size and the rest faded in. */
  const [isRevealed, setRevealed] = useState(false)
  const [category, setCategory] = useState<CheerCategoryType>()
  const [note, setNote] = useState("")
  const frame = useRef(0)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  const choose = (t: CheerTeammate) => {
    setRecipient(t)
    // The next page lands with the avatar at its old size, then grows into its own.
    frame.current = requestAnimationFrame(() => setRevealed(true))
  }
  const goBack = () => {
    cancelAnimationFrame(frame.current)
    setRevealed(false)
    setRecipient(undefined)
    // The second page starts over each time, as the Swift's does (its view model is made per person).
    setCategory(undefined)
    setNote("")
  }
  const share = () => {
    const title = CHEER_CATEGORIES.find((c) => c.type === category)?.title
    if (recipient && title) onSent({ recipient, title, message: note.trim() })
  }

  const fade = { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: CHEER_MORPH_TRANSITION }

  return (
    <StaggerRevealProvider value={isRevealed}>
      <CoverPage
        title="Cheer"
        onClose={recipient ? goBack : onClose}
        footer={<AnimatePresence>{recipient && <motion.div {...fade}>{<CheerShareButton disabled={!category} onPress={share} />}</motion.div>}</AnimatePresence>}
      >
        <LayoutGroup id="cheer-flow">
          {/* Both pages in one cell, so they cross-fade in place. */}
          <div className="grid">
            <AnimatePresence initial={false}>
              {recipient ? (
                <motion.div key="write" className="[grid-area:1/1]" {...fade}>
                  <CheerWriteScreen recipient={recipient} isRevealed={isRevealed} category={category} onCategory={setCategory} note={note} onNote={setNote} />
                </motion.div>
              ) : (
                <motion.div key="recipient" className="[grid-area:1/1]" {...fade}>
                  <CheerRecipientScreen teammates={teammates} onSelect={choose} />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </LayoutGroup>
      </CoverPage>
    </StaggerRevealProvider>
  )
}
