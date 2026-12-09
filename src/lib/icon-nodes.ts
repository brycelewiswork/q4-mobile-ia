/**
 * Tabler icons as data, for <MorphIcon> (morphicons reads geometry, not React
 * components). Each import pulls in one icon's path data, so the bundle only
 * grows by what's listed here. To morph a new icon, add it below: the name is
 * the Tabler component name without `Icon`, in camelCase.
 *
 * The same icons stay available as components from "@tabler/icons-react" for
 * static use; this file is only for icons that change shape.
 */
import { __iconNode as check } from "@tabler/icons-react/dist/esm/icons/IconCheck.mjs"
import { __iconNode as copy } from "@tabler/icons-react/dist/esm/icons/IconCopy.mjs"
import { __iconNode as eye } from "@tabler/icons-react/dist/esm/icons/IconEye.mjs"
import { __iconNode as eyeOff } from "@tabler/icons-react/dist/esm/icons/IconEyeOff.mjs"
import { __iconNode as heart } from "@tabler/icons-react/dist/esm/icons/IconHeart.mjs"
import { __iconNode as heartFilled } from "@tabler/icons-react/dist/esm/icons/IconHeartFilled.mjs"
import { __iconNode as menu } from "@tabler/icons-react/dist/esm/icons/IconMenu2.mjs"
import { __iconNode as moon } from "@tabler/icons-react/dist/esm/icons/IconMoon.mjs"
import { __iconNode as playerPause } from "@tabler/icons-react/dist/esm/icons/IconPlayerPause.mjs"
import { __iconNode as playerPlay } from "@tabler/icons-react/dist/esm/icons/IconPlayerPlay.mjs"
import { __iconNode as sun } from "@tabler/icons-react/dist/esm/icons/IconSun.mjs"
import { __iconNode as x } from "@tabler/icons-react/dist/esm/icons/IconX.mjs"

type IconNode = typeof heart

/**
 * Tabler's filled icons carry no `fill` in their data (its React component
 * adds it on the <svg>), and morphicons decides filled vs stroked from the
 * data. Wrap every *Filled import in this, or it morphs as an outline.
 */
const filled = (node: IconNode): IconNode => node.map(([tag, attrs]) => [tag, { ...attrs, fill: "currentColor" }] as const)

export const ICON_NODES = {
  check,
  copy,
  eye,
  eyeOff,
  heart,
  heartFilled: filled(heartFilled),
  menu,
  moon,
  playerPause,
  playerPlay,
  sun,
  x,
}

export type IconNodeName = keyof typeof ICON_NODES
