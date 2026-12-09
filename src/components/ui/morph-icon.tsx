import { forwardRef } from "react"
import { MorphIcon as MorphIconBase, type MorphHandle, type MorphIconProps } from "morphicons/react"

import { SPRING_FAST } from "@/lib/motion"

// morphicons springs take stiffness and damping (mass fixed at 1); this is our
// SPRING_FAST.snappy token, which lands close to the library's own default.
const MORPH_SPRING = { stiffness: SPRING_FAST.snappy.stiffness, damping: SPRING_FAST.snappy.damping }

/**
 * An icon that morphs into the next one when its `icon` changes (morphicons).
 * Use it wherever an icon swaps on state: copy → check, play ↔ pause, menu ↔ x.
 * Pass icon data from `@/lib/icon-nodes` (or any 24-grid IconNode / d string),
 * not a Tabler component.
 *
 * System defaults: honors the OS reduced-motion setting (morphs become an
 * instant swap), springs with our motion token, and draws at Tabler's 2px
 * stroke. Static icons stay plain Tabler components.
 */
const MorphIcon = forwardRef<MorphHandle, MorphIconProps>(function MorphIcon(
  { reducedMotion = "user", spring = MORPH_SPRING, strokeWidth = 2, size = 24, ...props },
  ref,
) {
  return (
    <MorphIconBase
      ref={ref}
      data-slot="morph-icon"
      reducedMotion={reducedMotion}
      spring={spring}
      strokeWidth={strokeWidth}
      size={size}
      {...props}
    />
  )
})

export { MorphIcon }
export type { MorphHandle, MorphIconProps }
