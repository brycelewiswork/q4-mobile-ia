import { useRef, type KeyboardEvent, type PointerEvent } from "react"

import { useSquircle } from "@/components/squircle"
import { cn } from "@/lib/utils"

type AngleDialProps = {
  /** Angle in degrees, clockwise from the top (0 = up, 90 = right). */
  value: number
  onValueChange: (degrees: number) => void
  /** Snap increment in degrees. Default 1 (continuous); 45 snaps to the compass. */
  step?: number
  /** Accessible name, e.g. "Gradient angle". */
  "aria-label": string
  /** Spoken value; defaults to "<n> degrees". */
  valueText?: (degrees: number) => string
  className?: string
}

/**
 * A round dial for picking a direction: drag or click to point it, arrow keys
 * to step (Shift for 15° steps). Continuous by default. A slider to assistive
 * tech. 44px, so it meets the tap-target rule.
 */
function AngleDial({
  value,
  onValueChange,
  step = 1,
  "aria-label": ariaLabel,
  valueText,
  className,
}: AngleDialProps) {
  const ref = useRef<HTMLButtonElement>(null)
  useSquircle(ref, { cornerRadius: 999 })
  const steps = Math.round(360 / step)
  const normalize = (deg: number) => (((Math.round(deg / step) % steps) + steps) % steps) * step

  const pick = (e: PointerEvent<HTMLButtonElement>) => {
    const r = ref.current?.getBoundingClientRect()
    if (!r) return
    const x = e.clientX - (r.left + r.width / 2)
    const y = e.clientY - (r.top + r.height / 2)
    onValueChange(normalize((Math.atan2(x, -y) * 180) / Math.PI))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const dir = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0
    if (!dir) return
    e.preventDefault()
    onValueChange(normalize(value + dir * (e.shiftKey ? Math.max(step, 15) : step)))
  }

  const rad = (value * Math.PI) / 180
  return (
    <button
      ref={ref}
      type="button"
      role="slider"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={360 - step}
      aria-valuenow={value}
      aria-valuetext={valueText ? valueText(value) : `${value} degrees`}
      data-slot="angle-dial"
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        pick(e)
      }}
      onPointerMove={(e) => {
        if (e.buttons) pick(e)
      }}
      onKeyDown={onKeyDown}
      className={cn(
        "relative size-11 shrink-0 touch-none rounded-full bg-surface inset-ring-1 inset-ring-stroke-strong outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring",
        className,
      )}
    >
      <span
        aria-hidden
        className="absolute size-1.5 rounded-full bg-label"
        style={{ left: `calc(50% + ${Math.sin(rad) * 13}px - 3px)`, top: `calc(50% - ${Math.cos(rad) * 13}px - 3px)` }}
      />
    </button>
  )
}

export { AngleDial }
