import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { IconX } from "@tabler/icons-react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import { DURATION, EASE } from "@/lib/motion"

/**
 * The iOS popover with its arrow up and trailing (Designbase "iOS popover / mini tip", Figma 60561:38564, background
 * 60561:38263 "up - trailing"). The arrow tip sits 16.5pt in from the body's right edge, so the popover is placed with
 * that point under the anchor's centre. A 300pt-wide body: 22pt top padding, 16pt sides and bottom, 22pt between the
 * text and the button. Symbol content with the close button (variant 60561:38774).
 *
 * Glass: Figma fills it with #262626 color-dodge plus #F5F5F5 at 60% over a 10pt backdrop blur. A dodge by #262626
 * multiplies the backdrop by 1/(1-0.149), which is `brightness(1.175)`, so it goes into the backdrop-filter instead of a
 * blended layer (a blended child would switch the blur off). The glass is shaped with a mask (see `maskStyle`).
 */

const ARROW = 13 // arrow height, above the body
const TIP_FROM_RIGHT = 16.499

/** Figma's "up - trailing" outline (an 80×80 body at 40,40 in a 160 frame), stretched to w×h: each point keeps its
 *  distance from the edge it hugs. */
function bubblePath(w: number, h: number) {
  const R = (x: number) => +(w - (120 - x)).toFixed(3)
  const L = (x: number) => +(x - 40).toFixed(3)
  const T = (y: number) => +(y - 27).toFixed(3)
  const B = (y: number) => +(h + ARROW - (120 - y)).toFixed(3)
  const c = (fx: (n: number) => number, fy: (n: number) => number, ...n: number[]) =>
    `C${fx(n[0])} ${fy(n[1])} ${fx(n[2])} ${fy(n[3])} ${fx(n[4])} ${fy(n[5])}`
  return [
    `M${R(103.501)} ${T(27)}`,
    c(R, T, 104.995, 27.0002, 106.07, 28.0392, 106.939, 29.0156),
    c(R, T, 107.631, 29.7921, 108.897, 31.3989, 109.544, 32.2109),
    c(R, T, 110.333, 33.202, 111.956, 35.2548, 112.783, 36.2168),
    c(R, T, 118.946, 43.3869, 119.845, 44.4338, 119.977, 51.9902),
    c(R, T, 119.98, 52.1486, 119.982, 52.31, 119.984, 52.4746),
    c(R, T, 119.985, 52.5495, 119.986, 52.625, 119.987, 52.7012),
    c(R, T, 119.999, 53.6815, 120, 54.7736, 120, 56),
    `L${R(120)} ${B(80)}`,
    c(R, B, 120, 93.0541, 120, 99.5814, 117.709, 104.671),
    c(R, B, 115.102, 110.464, 110.464, 115.102, 104.671, 117.709),
    c(R, B, 99.5814, 120, 93.0541, 120, 80, 120),
    `L${L(80)} ${B(120)}`,
    c(L, B, 66.9459, 120, 60.4186, 120, 55.3291, 117.709),
    c(L, B, 49.5361, 115.102, 44.8983, 110.464, 42.291, 104.671),
    c(L, B, 40.0004, 99.5814, 40, 93.0541, 40, 80),
    `L${L(40)} ${T(80)}`,
    c(L, T, 40, 66.9459, 40.0004, 60.4186, 42.291, 55.3291),
    c(L, T, 44.8983, 49.5361, 49.5361, 44.8983, 55.3291, 42.291),
    c(L, T, 59.7824, 40.2868, 65.3364, 40.0362, 75.4004, 40.0049),
    `L${R(80)} ${T(39.9971)}`,
    c(R, T, 81.7124, 39.9971, 83.4243, 40.0048, 85.1367, 39.9863),
    c(R, T, 86.7756, 39.9683, 88.6101, 39.9432, 90.2051, 39.3418),
    c(R, T, 91.9281, 38.6918, 93.0691, 37.5553, 94.2168, 36.2178),
    c(R, T, 95.0431, 35.2558, 96.6658, 33.2029, 97.4561, 32.2119),
    c(R, T, 98.1029, 31.3994, 99.3692, 29.7936, 100.061, 29.0166),
    c(R, T, 100.931, 28.0391, 102.007, 27, 103.501, 27),
    "Z",
  ].join(" ")
}

const WIDTH = 300
/** Room around the bubble for its shadow (0 10 30: a 15 blur, so 3σ = 45, plus the 10 down). */
const SHADOW_PAD = 60

// Opening is slow on purpose: the tip is the last beat of the first-load intro, so it settles in rather than pops.
const IN = { duration: DURATION.slower, ease: EASE.apple }
// Closing fades out over a beat you can see: a gentle ease-out, not the front-loaded apple curve, which read as a pop.
const OUT = { duration: DURATION.normal, ease: EASE.easeOut }
const FADE = { initial: { opacity: 0 }, animate: { opacity: 1, transition: IN }, exit: { opacity: 0, transition: OUT } }

/** The outline as a CSS mask, not a clip-path: on the scaled stage Chromium drops a `clip-path` on an element with a
 *  backdrop-filter once it repaints, and the glass turns into a square-cornered box with no arrow. A mask holds. */
function maskStyle(d: string, w: number, h: number): CSSProperties {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'><path d='${d}'/></svg>`
  const url = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
  return { maskImage: url, WebkitMaskImage: url, maskSize: "100% 100%", WebkitMaskSize: "100% 100%", maskRepeat: "no-repeat", WebkitMaskRepeat: "no-repeat" }
}

export function TipPopover({
  anchor,
  container,
  open,
  title,
  text,
  icon,
  action,
  onAction,
  onClose,
}: {
  /** What the arrow points at: its centre, just below it. */
  anchor: HTMLElement | null
  /** The phone's overlay layer (it may be scaled; positions are in its local px). */
  container: HTMLElement | null
  open: boolean
  title: string
  text: string
  /** The symbol beside the text (Figma's "symbol" content): a 34pt glyph centred in a 44×54 slot. */
  icon: ReactNode
  /** Optional full-width tinted button: the brand purple of the carousel cards' buttons, not Figma's blue. */
  action?: string
  onAction?: () => void
  onClose: () => void
}) {
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  const [height, setHeight] = useState(0)
  const bodyRef = useRef<HTMLDivElement>(null)
  const id = useId().replace(/:/g, "")

  useLayoutEffect(() => {
    if (!open || !anchor || !container) return
    const place = () => {
      const a = anchor.getBoundingClientRect()
      const r = container.getBoundingClientRect()
      const s = r.width / container.offsetWidth || 1
      const cx = (a.left + a.width / 2 - r.left) / s
      setPos({ left: cx + TIP_FROM_RIGHT - WIDTH, top: (a.bottom - r.top) / s + 8 })
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(container)
    return () => ro.disconnect()
  }, [open, anchor, container])

  useLayoutEffect(() => {
    const el = bodyRef.current
    if (!open || !el) return
    const ro = new ResizeObserver(() => setHeight(el.offsetHeight))
    ro.observe(el)
    setHeight(el.offsetHeight)
    return () => ro.disconnect()
  }, [open, pos])

  if (!container) return null
  const d = height ? bubblePath(WIDTH, height) : ""
  return createPortal(
    <AnimatePresence>
      {open && pos && (
        <motion.div
          role="dialog"
          aria-label={title}
          className="pointer-events-auto absolute"
          style={{ left: pos.left, top: pos.top, width: WIDTH, transformOrigin: `${WIDTH - TIP_FROM_RIGHT}px 0px` }}
          // Scale only here: opacity under 1 on a parent of the glass switches its backdrop blur off (and Chromium can
          // leave it off once the fade ends). Each layer fades itself instead, via FADE.
          initial={{ transform: "scale(0.9)" }}
          animate={{ transform: "scale(1)", transition: IN }}
          exit={{ transform: "scale(0.94)", transition: OUT }}
        >
          {d && (
            <>
              {/* Figma's 0 10 30 shadow at 20% black, masked to outside the shape so it never tints the glass. The SVG is
                  padded by SHADOW_PAD on every side so the blur fits inside it: WebKit clips an SVG's drawing to its own
                  box even with overflow visible, which drew the shadow as a hard-edged gray rectangle on iPhone. */}
              <motion.svg
                {...FADE}
                aria-hidden
                className="pointer-events-none absolute"
                style={{ left: -SHADOW_PAD, top: -SHADOW_PAD }}
                width={WIDTH + SHADOW_PAD * 2}
                height={height + ARROW + SHADOW_PAD * 2}
              >
                <defs>
                  <filter id={`${id}-blur`} x="-60" y="-60" width={WIDTH + 120} height={height + ARROW + 140} filterUnits="userSpaceOnUse">
                    <feGaussianBlur stdDeviation="15" />
                  </filter>
                  <mask id={`${id}-out`} x="-60" y="-60" width={WIDTH + 120} height={height + ARROW + 140} maskUnits="userSpaceOnUse">
                    <rect x="-60" y="-60" width={WIDTH + 120} height={height + ARROW + 140} fill="#fff" />
                    <path d={d} fill="#000" />
                  </mask>
                </defs>
                <g transform={`translate(${SHADOW_PAD} ${SHADOW_PAD})`}>
                  <g mask={`url(#${id}-out)`}>
                    <path d={d} transform="translate(0 10)" fill="#000" fillOpacity={0.2} filter={`url(#${id}-blur)`} />
                  </g>
                </g>
              </motion.svg>
              <motion.div
                {...FADE}
                aria-hidden
                className="absolute left-0 top-0 bg-[#f5f5f599] backdrop-blur-[10px] backdrop-brightness-[1.175] dark:bg-[rgba(25,25,25,0.62)] dark:backdrop-brightness-100"
                style={{ width: WIDTH, height: height + ARROW, ...maskStyle(d, WIDTH, height + ARROW) }}
              />
            </>
          )}
          <motion.div {...FADE} ref={bodyRef} className="relative flex flex-col gap-[22px] px-4 pb-4 pt-[22px]" style={{ marginTop: ARROW }}>
            {/* Symbol content: 12pt gap, 6pt in on the left, 34pt clear on the right for the close button. */}
            <div className="flex items-start justify-center gap-3 pl-[6px] pr-[34px]">
              <div aria-hidden className="flex h-[54px] w-11 shrink-0 items-center justify-center text-[#5a5666] dark:text-[#ebebf599]">
                {icon}
              </div>
              <div className="flex min-w-px flex-1 flex-col gap-1 tracking-[-0.43px] [word-break:break-word]">
                <p className="type-body-large-emphasized text-black dark:text-white">{title}</p>
                <p className="type-body-medium text-[#3d3b4699] dark:text-[#ebebf599]">{text}</p>
              </div>
            </div>
            {action ? <button
              onClick={onAction}
              className="flex w-full items-center justify-center rounded-full whitespace-nowrap px-5 py-4 type-body-large-emphasized bg-(--ios-brand)/12 text-(--ios-brand) transition-transform duration-150 ease-out active:scale-[0.97]"
            >
              {action}
            </button> : null}
            {/* Close: a 30pt circle 19pt from the top and right, its hit area padded to 44pt around it. */}
            <button onClick={onClose} aria-label="Close" className="group absolute right-3 top-3 flex size-11 items-center justify-center">
              <span className="flex size-[30px] items-center justify-center rounded-full bg-[#7a7a7a29] text-[#45444d] transition-transform duration-150 ease-out group-active:scale-[0.9] dark:text-[#ebebf599]">
                <IconX size={18} stroke={2.5} />
              </span>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    container,
  )
}
