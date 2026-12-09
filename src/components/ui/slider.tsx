import type * as React from "react"
import { Slider as SliderPrimitive } from "@base-ui/react/slider"

import { cn } from "@/lib/utils"

// Base UI's `onValueChange` yields `number | readonly number[]`; the rest of
// the template models slider state as a plain `number[]`. Expose that cleaner
// signature (matching the documented API) and normalize internally.
type SliderProps = Omit<SliderPrimitive.Root.Props, "onValueChange"> & {
  /** New values, plus the index of the handle that moved (for multi-handle sliders). */
  onValueChange?: (value: number[], thumbIndex: number) => void
  /** Accessible name for each handle, e.g. `["From", "Via", "To"]`. */
  thumbLabels?: string[]
  /** Marks one handle as selected (ringed), e.g. the stop a color picker edits. */
  selectedThumb?: number
  /**
   * Custom track paint (e.g. a gradient preview). When set, the filled range
   * indicator is hidden so the track shows through.
   */
  trackStyle?: React.CSSProperties
  /** Extra classes on the track, e.g. a taller track for a gradient preview. */
  trackClassName?: string
}

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  onValueChange,
  thumbLabels,
  selectedThumb,
  trackStyle,
  trackClassName,
  ...props
}: SliderProps) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max]

  return (
    <SliderPrimitive.Root
      className={cn("data-horizontal:w-full data-vertical:h-full", className)}
      data-slot="slider"
      defaultValue={defaultValue}
      value={value}
      min={min}
      max={max}
      thumbAlignment="edge"
      onValueChange={
        onValueChange
          ? (next, details) =>
              onValueChange(Array.isArray(next) ? [...next] : [next], details?.activeThumbIndex ?? 0)
          : undefined
      }
      {...props}
    >
      <SliderPrimitive.Control className="relative flex w-full touch-none items-center py-2 select-none data-disabled:opacity-50 data-vertical:h-full data-vertical:min-h-40 data-vertical:w-auto data-vertical:flex-col data-vertical:py-0 data-vertical:px-2">
        <SliderPrimitive.Track
          data-slot="slider-track"
          style={trackStyle}
          className={cn(
            "relative grow overflow-hidden rounded-full bg-fill-tertiary select-none data-horizontal:h-1.5 data-horizontal:w-full data-vertical:h-full data-vertical:w-1.5",
            trackClassName,
          )}
        >
          {!trackStyle && (
            <SliderPrimitive.Indicator
              data-slot="slider-range"
              className="bg-blue-500 select-none data-horizontal:h-full data-vertical:w-full"
            />
          )}
        </SliderPrimitive.Track>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.Thumb
            data-slot="slider-thumb"
            key={index}
            index={index}
            getAriaLabel={thumbLabels ? (i) => thumbLabels[i] ?? "" : undefined}
            data-selected={selectedThumb === index ? "" : undefined}
            className="relative block size-4 shrink-0 rounded-full bg-blue-500 shadow-xs ring-blue-500/30 transition-[color,box-shadow] select-none after:absolute after:-inset-3.5 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden active:ring-3 disabled:pointer-events-none disabled:opacity-50 data-selected:ring-3 data-selected:ring-label"
          />
        ))}
      </SliderPrimitive.Control>
    </SliderPrimitive.Root>
  )
}

export { Slider }
