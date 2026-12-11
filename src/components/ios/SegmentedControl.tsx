import { useId, type ReactNode } from "react"
import { motion } from "motion/react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"

/**
 * The stage's segmented control (the page around the device, not the app): a small liquid-glass track with a bright
 * thumb that slides to the selected segment.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { id: T; label: ReactNode; /** For icon-only segments: the name screen readers use. */ ariaLabel?: string }[]
  value: T
  onChange: (v: T) => void
  className?: string
}) {
  const thumb = useId()
  return (
    <IosGlass size="small" radius={999} className={cn("flex h-9 p-[3px]", className)}>
      <div role="tablist" className="flex size-full">
        {options.map((o) => {
          const on = o.id === value
          return (
            <button
              key={o.id}
              role="tab"
              aria-selected={on}
              aria-label={o.ariaLabel}
              onClick={() => onChange(o.id)}
              className="group relative flex flex-1 items-center justify-center rounded-full type-body-medium text-[#2c2935] focus-visible:outline-none dark:text-neutral-100"
            >
              {on && (
                <motion.span
                  layoutId={thumb}
                  transition={{ type: "spring", ...SPRING_FAST.snappy }}
                  className="absolute inset-0 rounded-full bg-white shadow-[0_1px_2px_rgba(20,20,40,0.1),0_3px_10px_rgba(20,20,40,0.12)] dark:bg-white/[0.18] dark:shadow-none"
                />
              )}
              <span className="absolute inset-0 rounded-full group-focus-visible:inset-ring-2 group-focus-visible:inset-ring-[#8f55e5]" />
              <span className={cn("relative transition-transform duration-150 group-active:scale-[0.96]", on ? "font-[590]" : "font-normal")}>{o.label}</span>
            </button>
          )
        })}
      </div>
    </IosGlass>
  )
}
