import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "motion/react"
import { cn } from "@/lib/utils"
import { DURATION, EASE } from "@/lib/motion"

/** Where the surface grows from, in screen points: the gap to each screen edge, plus the origin's width. */
export type Box = { top: number; left: number; right: number; bottom: number; width: number }

/** An element's box inside its phone screen (whatever the page's scale), for ExpandSurface to grow from. */
export function boxOf(el: Element): Box | null {
  const screen = el.closest<HTMLElement>(".ios-screen, .android-screen")
  if (!screen) return null
  const s = screen.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  const k = s.width / screen.offsetWidth || 1
  return { top: (r.top - s.top) / k, left: (r.left - s.left) / k, right: (s.right - r.right) / k, bottom: (s.bottom - r.bottom) / k, width: r.width / k }
}

/** A rectangle in screen points, inside the phone screen. */
export type Rect = { top: number; left: number; width: number; height: number }

/** An element's rectangle inside its phone screen (whatever the page's scale): where a matched piece flies from. */
export function rectOf(el: Element): Rect | null {
  const screen = el.closest<HTMLElement>(".ios-screen, .android-screen")
  if (!screen) return null
  const s = screen.getBoundingClientRect()
  const r = el.getBoundingClientRect()
  const k = s.width / screen.offsetWidth || 1
  return { top: (r.top - s.top) / k, left: (r.left - s.left) / k, width: r.width / k, height: r.height / k }
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * A matched piece in flight, drawn as it is on the page and carried from where it was on the card. Text scales (by
 * height, so the card and page line heights must be in proportion); a `resize` piece (a chart) is laid out at each
 * size instead, so its bars grow rather than stretch.
 */
function ScaledFlyer({ p, from, to, opacity, children }: { p: MotionValue<number>; from: Rect; to: Rect; opacity: MotionValue<number>; children: ReactNode }) {
  const x = useTransform(p, (v) => lerp(from.left - to.left, 0, v))
  const y = useTransform(p, (v) => lerp(from.top - to.top, 0, v))
  const scale = useTransform(p, (v) => lerp(from.height / to.height, 1, v))
  return (
    <motion.div className="absolute" style={{ top: to.top, left: to.left, width: to.width, height: to.height, x, y, scale, transformOrigin: "0 0", opacity }}>
      {children}
    </motion.div>
  )
}

function ResizedFlyer({ p, from, to, opacity, children }: { p: MotionValue<number>; from: Rect; to: Rect; opacity: MotionValue<number>; children: ReactNode }) {
  const top = useTransform(p, (v) => lerp(from.top, to.top, v))
  const left = useTransform(p, (v) => lerp(from.left, to.left, v))
  const width = useTransform(p, (v) => lerp(from.width, to.width, v))
  const height = useTransform(p, (v) => lerp(from.height, to.height, v))
  return (
    <motion.div className="absolute" style={{ top, left, width, height, opacity }}>
      {children}
    </motion.div>
  )
}

/** The toolbar's frosted background with a slight bottom line, fading in with the scroll position. */
function FrostedBar({ scrollY, visibility }: { scrollY: MotionValue<number>; visibility: MotionValue<"visible" | "hidden"> }) {
  const opacity = useTransform(scrollY, [30, 70], [0, 1])
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute inset-x-0 top-0 z-10 border-b-[0.5px] border-(--db-divider-non-opaque) bg-(--db-bg-grouped-primary)/70"
      style={{ height: "calc(var(--safe-top) + 54px)", opacity, visibility, backdropFilter: "blur(24px) saturate(1.6)", WebkitBackdropFilter: "blur(24px) saturate(1.6)" }}
    />
  )
}

// The page's sections: they start once its top is in, a beat apart, rising this far.
const SECTION_DELAY = 0.32
const SECTION_STAGGER = 0.07
const SECTION_RISE = 16

// Opening is a touch slower than closing: it is the moment the eye is following.
const OPEN = { type: "spring" as const, stiffness: 270, damping: 34 }
const CLOSE = { type: "spring" as const, stiffness: 420, damping: 40 }

/**
 * A container transform: a row grows into a full page and shrinks back into the same row. One progress value `p`
 * (0 = the row, 1 = the page) drives everything, so opening, closing and the content cross-fade can't disagree.
 *
 * The page is laid out at full size the whole time and only REVEALED with clip-path (nothing re-lays-out per frame,
 * and it never distorts). The row's own look is kept as `clone`, sitting where the row sat, and fades out as the page
 * content fades in. Glass (the close button) stays outside the clipped layer, and moves by scale only.
 */
export function ExpandSurface({
  from,
  clone,
  cardClass,
  pageClass,
  button,
  onClosed,
  toolbar,
  frostedToolbar,
  z = 31,
  radius,
  matches,
  renderMatch,
  resize = [],
  backdrop,
  children,
}: {
  /**
   * Drawn behind the scroller, not in it (Home's gradient): it scrolls away with the page but never follows a pull past
   * the top, so an overscroll can't drag it down and show its cut-off top edge.
   */
  backdrop?: ReactNode
  from: Box
  /** The row's content, drawn at the row's place while it is still a row. */
  clone: ReactNode
  /** Background of the row (what the surface starts as). */
  cardClass: string
  /** Background of the page (what it ends as). */
  pageClass: string
  /** The close button, given the function that closes (and animates back into the row). */
  button: (close: () => void) => ReactNode
  /** Fires once it has shrunk back into the row. */
  onClosed: () => void
  /** Something drawn in the toolbar row over the page (e.g. a title that appears on scroll); given the page's scroll position. */
  toolbar?: (scrollY: MotionValue<number>) => ReactNode
  /** A frosted background and hairline behind the toolbar row that fade in with the scroll (as the toolbar title does). */
  frostedToolbar?: boolean
  z?: number
  /** The corner radius of what was tapped, which the shape starts from. Without it, corners round only mid-flight. */
  radius?: number
  /**
   * A match cut: pieces of the card (keyed, with where they sit) that become pieces of the page. The page marks each
   * target with `data-match-to="key"`; the piece flies from the card's spot to the target's as the surface grows, and
   * back on close. The targets are hidden while it flies.
   */
  matches?: Record<string, Rect>
  /** How a matched piece looks: the page's own version of it. */
  renderMatch?: (key: string) => ReactNode
  /** Matched pieces laid out at each size instead of scaled (charts). */
  resize?: string[]
  /** The page. A function gets the scroll position, for effects that follow it. */
  children: ReactNode | ((scrollY: MotionValue<number>) => ReactNode)
}) {
  const p = useMotionValue(0)
  const closing = useRef(false)
  const scrollY = useMotionValue(0)
  const lift = useMotionValue(1) // how much of the shadow shows (see below)
  const rootRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  // Where each matched piece lands on the page, measured with the page laid out (it is, just unrevealed).
  const [targets, setTargets] = useState<Record<string, Rect> | null>(null)
  const measure = useCallback(() => {
    const root = rootRef.current
    const scroller = scrollRef.current
    if (!matches || !root || !scroller) return
    const S = scroller.getBoundingClientRect()
    // The page may be mid-scale (it grows with the shape): measure inside it and undo that scale, since at full size it fills the root.
    const ks = S.width / root.offsetWidth || 1
    const t: Record<string, Rect> = {}
    scroller.querySelectorAll<HTMLElement>("[data-match-to]").forEach((el) => {
      const r = el.getBoundingClientRect()
      t[el.dataset.matchTo!] = { top: (r.top - S.top) / ks, left: (r.left - S.left) / ks, width: r.width / ks, height: r.height / ks }
    })
    setTargets(t)
  }, [matches])
  useLayoutEffect(measure, [measure])
  const [flying, setFlying] = useState(true)
  useMotionValueEvent(p, "change", (v) => setFlying(v < 0.999))

  useEffect(() => {
    const c = animate(p, 1, OPEN)
    return () => c.stop()
  }, [p])

  const close = useCallback(() => {
    if (closing.current) return
    closing.current = true
    measure() // the page may have scrolled: fly back from where the pieces are now
    setFlying(true)
    animate(lift, 0, { duration: 0.12, ease: "easeOut" })
    animate(p, 0, { ...CLOSE, onComplete: onClosed })
  }, [p, lift, onClosed, measure])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopImmediatePropagation()
      close()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [close])

  const clip = useTransform(p, (v) => {
    const t = 1 - v
    const bump = Math.sin(Math.PI * Math.min(1, Math.max(0, v))) * 22 // soft corners mid-flight, square at both ends
    const r = radius === undefined ? bump : Math.max(radius * t, bump)
    return `inset(${from.top * t}px ${from.right * t}px ${from.bottom * t}px ${from.left * t}px round ${r}px)`
  })
  // A shadow around the whole growing shape, so its edge reads against the page. It is a drop-shadow on a wrapper (a plain
  // box-shadow would be clipped away with the shape), and goes away once the page fills the screen.
  // `lift` is how much of it shows: 1 while opening and open, and it drops to 0 within a moment of the close starting, so the
  // shrinking shape is not hauling a shadow back into the row.
  const shadow = useTransform([p, lift], ([v, k]: number[]) => {
    if (v > 0.995 || k < 0.01) return "none"
    const mix = (c: string) => `color-mix(in srgb, ${c} ${k * 100}%, transparent)`
    return `drop-shadow(0 ${12 * k}px ${28 * k}px ${mix("var(--expand-shadow, rgba(20,20,40,0.24))")}) drop-shadow(0 ${2 * k}px ${6 * k}px ${mix("var(--expand-shadow-near, rgba(20,20,40,0.14))")})`
  })
  const pageBg = useTransform(p, [0.1, 0.6], [0, 1])
  const cloneOpacity = useTransform(p, [0, 0.4], [1, 0])
  // The page's piece and the card's are different type (size, weight), so scaling one into the other never lines up to the
  // pixel. Near the card they cross-fade instead of swapping: the card's own pieces stay in the clone, and the flying
  // ones fade in over them as the shape starts to grow (and out over them as it settles back on close).
  const flyerOpacity = useTransform(p, [0.05, 0.3], [0, 1])
  const cloneRef = useRef<HTMLDivElement>(null)
  const pageOpacity = useTransform(p, [0.3, 0.75], [0, 1])
  // The page grows with the shape: it starts shrunk into the card's box and scales up to fill the screen, so what isn't
  // matched still travels instead of appearing in place. Reduced motion keeps it in place and lets it fade.
  const reduced = useReducedMotion()
  const pageScale = useTransform(p, (v) => (reduced ? 1 : lerp(from.width / (rootRef.current?.offsetWidth || from.width), 1, v)))
  const pageX = useTransform(p, (v) => (reduced ? 0 : lerp(from.left, 0, v)))
  const pageY = useTransform(p, (v) => (reduced ? 0 : lerp(from.top, 0, v)))
  // The card's own look rides the same transform as the page, as if it were the page at card size: it grows out with
  // the page as it fades on open, and shrinks back into the card on close instead of waiting in place.
  const cloneScale = useTransform(p, (v) => {
    const c = from.width / (rootRef.current?.offsetWidth || from.width) // the card's size against the page's
    return reduced ? 1 : lerp(c, 1, v) / c
  })
  // The backdrop moves with the page as it grows, and up as it scrolls down (scaled with it), but never down past the top.
  const backdropY = useTransform([pageY, scrollY, pageScale], ([y, sy, k]: number[]) => y - Math.max(0, sy) * k)
  const cloneX = useTransform(p, (v) => (reduced ? 0 : -from.left * v))
  const cloneY = useTransform(p, (v) => (reduced ? 0 : -from.top * v))

  // Sequencing. The page's top (`data-stagger`) fades in with the shape, so the match cut lands on it. Its sections
  // (each child of a `data-stagger-children` list, which may nest) wait until the top is in, then appear one after
  // another on their own clock, each rising a little.
  const top = useRef<HTMLElement | null>(null)
  const sections = useRef<HTMLElement[]>([])
  const paintTop = useCallback((v: number) => {
    const el = top.current
    if (!el) return
    // Only fades: moving it would shift where the matched pieces land.
    el.style.opacity = v >= 0.999 ? "" : String(1 - (1 - Math.min(1, Math.max(0, (v - 0.3) / 0.3))) ** 3)
  }, [])
  useLayoutEffect(() => {
    const scroller = scrollRef.current
    if (!scroller) return
    top.current = scroller.querySelector<HTMLElement>("[data-stagger]")
    const collect = (list: Element): HTMLElement[] =>
      [...list.children].flatMap((c) => (c.hasAttribute("data-stagger-children") ? collect(c) : [c as HTMLElement]))
    sections.current = [...scroller.querySelectorAll("[data-stagger-children]")]
      .filter((l) => !l.parentElement?.closest("[data-stagger-children]"))
      .flatMap(collect)
    for (const el of sections.current) {
      el.style.opacity = "0"
      if (!reduced) el.style.transform = `translateY(${SECTION_RISE}px)`
    }
    paintTop(p.get())
    const runs = sections.current.map((el, i) =>
      animate(
        el,
        reduced ? { opacity: [0, 1] } : { opacity: [0, 1], transform: [`translateY(${SECTION_RISE}px)`, "translateY(0px)"] },
        { delay: SECTION_DELAY + Math.min(i, 6) * SECTION_STAGGER, duration: DURATION.slower, ease: EASE.apple },
      ),
    )
    // Once in, hand the styles back to the page: a leftover transform would trap anything fixed or sticky inside.
    runs.forEach((r, i) =>
      r.then(() => {
        sections.current[i].style.opacity = ""
        sections.current[i].style.transform = ""
      }),
    )
    return () => runs.forEach((r) => r.stop())
  }, [paintTop, p, reduced])
  useMotionValueEvent(p, "change", paintTop)
  const buttonScale = useTransform(p, [0.35, 1], [0.6, 1])
  const buttonVisibility = useTransform(p, (v) => (v > 0.35 ? "visible" : "hidden"))
  const expandedVisibility = useTransform(p, (v) => (v > 0.97 ? "visible" : "hidden"))

  return (
    <div ref={rootRef} className="pointer-events-none absolute inset-0" style={{ zIndex: z }}>
      <motion.div className="pointer-events-none absolute inset-0" style={{ filter: shadow }}>
      <motion.div className="pointer-events-auto absolute inset-0 overflow-hidden" style={{ clipPath: clip }}>
        <div className={cn("absolute inset-0", cardClass)} />
        <motion.div className={cn("absolute inset-0", pageClass)} style={{ opacity: pageBg }} />
        <motion.div
          ref={cloneRef}
          className="absolute"
          style={{ top: from.top, left: from.left, width: from.width, bottom: from.bottom, opacity: cloneOpacity, x: cloneX, y: cloneY, scale: cloneScale, transformOrigin: "0 0" }}
        >
          {clone}
        </motion.div>
        {backdrop && (
          <motion.div aria-hidden className="pointer-events-none absolute inset-x-0 top-0" style={{ opacity: pageOpacity, x: pageX, y: backdropY, scale: pageScale, transformOrigin: "0 0" }}>
            {backdrop}
          </motion.div>
        )}
        <motion.div
          ref={scrollRef}
          className={cn("[scrollbar-width:none] absolute inset-0 overflow-y-auto [&::-webkit-scrollbar]:hidden", matches && flying && "[&_[data-match-to]]:invisible")}
          style={{ opacity: pageOpacity, x: pageX, y: pageY, scale: pageScale, transformOrigin: "0 0" }}
          onScroll={(e) => scrollY.set(e.currentTarget.scrollTop)}
        >
          {typeof children === "function" ? children(scrollY) : children}
        </motion.div>
      </motion.div>
      </motion.div>
      {/* The match cut's pieces, outside the clip so they can lead the growing shape. */}
      {matches && targets && flying && renderMatch && (
        <div className="pointer-events-none absolute inset-0 z-[5]">
          {Object.entries(matches).map(([key, from]) => {
            const to = targets[key]
            if (!to) return null
            const Flyer = resize.includes(key) ? ResizedFlyer : ScaledFlyer
            return (
              <Flyer key={key} p={p} from={from} to={to} opacity={flyerOpacity}>
                {renderMatch(key)}
              </Flyer>
            )
          })}
        </div>
      )}
      {/* Outside the clip: backdrop blur can't see through a clipped ancestor. Shown once the page is fully open. */}
      {frostedToolbar && <FrostedBar scrollY={scrollY} visibility={expandedVisibility} />}
      {toolbar && (
        <motion.div className="pointer-events-none absolute inset-x-0 z-20" style={{ top: "var(--safe-top)", opacity: pageOpacity }}>
          {toolbar(scrollY)}
        </motion.div>
      )}
      {/* Outside the clip and never faded: glass can't refract through an opacity or clip-path ancestor. */}
      <motion.div className="pointer-events-auto absolute left-4 z-20" style={{ top: "var(--safe-top)", scale: buttonScale, visibility: buttonVisibility }}>
        {button(close)}
      </motion.div>
    </div>
  )
}
