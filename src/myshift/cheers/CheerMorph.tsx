import type { ReactNode } from "react"
import { motion } from "motion/react"
import { SMOOTH } from "../ui"
import { CheerAvatar } from "./MyShiftCheerCard"

/**
 * What the two pages of giving a shout out share: who it's for. Swift `CheerMorphID` + `matchedGeometryEffect(…,
 * properties: .position)` → motion `layoutId` with `layout="position"`, inside the flow's `LayoutGroup`.
 */
export const CHEER_MORPH = { avatar: (id: number) => `cheer-avatar-${id}`, name: (id: number) => `cheer-name-${id}` }

/** Swift `CheerFlowScreen.morph`: `.smooth(duration: 0.55)`. */
export const CHEER_MORPH_TRANSITION = { duration: 0.55, ease: SMOOTH }

const SMALL = 48
const LARGE = 120

/**
 * Swift `CheerMorphAvatar`: the avatar of the person a shout out is for. Always drawn at the big size and scaled,
 * so growing it grows the same picture instead of swapping sizes.
 */
export function CheerMorphAvatar({ id, name, avatarURL, isLarge }: { id: number; name: string; avatarURL?: string; isLarge: boolean }) {
  const size = isLarge ? LARGE : SMALL
  return (
    <motion.div
      layoutId={CHEER_MORPH.avatar(id)}
      layout="position"
      className="relative shrink-0"
      initial={false}
      animate={{ width: size, height: size }}
      transition={{ ...CHEER_MORPH_TRANSITION, layout: CHEER_MORPH_TRANSITION }}
      style={{ width: size, height: size }}
    >
      <motion.div
        className="absolute top-0 left-0 origin-top-left"
        initial={false}
        animate={{ scale: size / LARGE }}
        transition={CHEER_MORPH_TRANSITION}
        style={{ scale: size / LARGE }}
      >
        <CheerAvatar name={name} avatarURL={avatarURL} size="extraLarge" />
      </motion.div>
    </motion.div>
  )
}

/** The name that moves with the avatar. It hugs its words, so the move lines the words up. */
export function CheerMorphName({ id, className, children }: { id: number; className?: string; children: ReactNode }) {
  return (
    <motion.span layoutId={CHEER_MORPH.name(id)} layout="position" transition={{ layout: CHEER_MORPH_TRANSITION }} className={className}>
      {children}
    </motion.span>
  )
}
