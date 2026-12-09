import * as React from "react"

import { cn } from "@/lib/utils"
import { useSquircle, SQUIRCLE_RADIUS, withGradientBorder, type GradientBorderProp } from "@/components/squircle"

/**
 * A single-line text field. The squircle clip sits on the wrapper, so focus
 * shows as an inset ring on the wrapper (`has-focus-visible`). Pass `icon` for
 * a leading glyph, such as a search icon. Text is 16px on phones so iOS
 * doesn't zoom on focus, and the field is 44px tall there for touch.
 */
function Input({
  className,
  icon,
  gradientBorder,
  ...props
}: React.ComponentProps<"input"> & {
  /** A leading icon, decorative. */
  icon?: React.ReactNode
  /** Gradient border: `true` for the plugin's default, or plugin classes. */
  gradientBorder?: GradientBorderProp
}) {
  const ref = React.useRef<HTMLDivElement>(null)
  useSquircle(ref, { cornerRadius: SQUIRCLE_RADIUS.md })
  return (
    <div
      ref={ref}
      data-slot="input"
      className={withGradientBorder(
        cn(
          "flex h-11 items-center gap-2 rounded-md bg-surface px-2.5 inset-ring-1 inset-ring-stroke-strong transition-colors has-focus-visible:inset-ring-2 has-focus-visible:inset-ring-ring has-disabled:opacity-50 sm:h-8 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-label-secondary",
          className
        ),
        gradientBorder
      )}
    >
      {icon && <span aria-hidden className="contents">{icon}</span>}
      <input
        className="h-full w-full min-w-0 bg-transparent text-base text-label outline-none placeholder:text-label-tertiary disabled:cursor-not-allowed sm:text-control [&::-webkit-search-cancel-button]:hidden"
        {...props}
      />
    </div>
  )
}

export { Input }
