import { useEffect } from "react"
import { animate, type AnimationPlaybackControls } from "motion/react"
import { SPRING_FAST } from "@/lib/motion"

/**
 * iOS-style rubber banding for every vertical scroller in the prototype. Pull or scroll past the top or bottom and the
 * scroller follows with growing resistance, then springs back when you let go.
 *
 * One set of listeners on the document covers every page, so no page has to opt in. It handles:
 * - Wheel and trackpad (the desktop preview), where Chromium doesn't bounce nested scrollers on its own.
 * - Touch off iOS, and on iOS only for a scroller too short to scroll, where Safari doesn't bounce on its own.
 *   Overflowing scrollers on iOS already rubber-band natively; doing it twice would double the stretch.
 *
 * Out: anything inside `[data-no-elastic]`, horizontal scrolls, and touch pulls inside a sheet (it drags to dismiss).
 */

/** How far it can stretch, as a share of the scroller's height (UIScrollView's constant). */
const C = 0.55
/** No wheel input for this long means the fingers are off the trackpad (and momentum is over). */
const RELEASE_MS = 90

const isIOS = typeof navigator !== "undefined" && (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))

/** Distance pulled → distance moved, flattening as it goes. */
const rubber = (raw: number, dim: number) => Math.sign(raw) * (1 - 1 / ((Math.abs(raw) * C) / dim + 1)) * dim
/** Distance moved → the pull that produced it, to resume a stretch mid-spring. */
const unrubber = (off: number, dim: number) => Math.sign(off) * (dim * (1 / (1 - Math.min(Math.abs(off) / dim, 0.99)) - 1)) / C

type Stretch = { raw: number; off: number; spring?: AnimationPlaybackControls; timer?: number }
const stretches = new WeakMap<HTMLElement, Stretch>()

const scrollsY = (el: HTMLElement) => {
  const o = getComputedStyle(el).overflowY
  return o === "auto" || o === "scroll"
}
/** Room left to scroll in a direction (+1 down, -1 up). */
const room = (el: HTMLElement, dir: number) => (dir > 0 ? el.scrollHeight - el.clientHeight - el.scrollTop : el.scrollTop) > 1
/** Local px per screen px: the phone is CSS-scaled in the desktop preview. */
const scaleOf = (el: HTMLElement) => (el.offsetHeight ? el.getBoundingClientRect().height / el.offsetHeight : 1) || 1

/**
 * The scroller that should stretch for input moving content in `dir` (+1 shows more below, -1 more above), or null
 * when some scroller can still scroll that way (the browser handles it) or nothing qualifies.
 */
function edgeScroller(from: EventTarget | null, dir: number): HTMLElement | null {
  let n = from instanceof Element ? (from as HTMLElement) : null
  let edge: HTMLElement | null = null
  while (n && n !== document.body) {
    if (n.closest("[data-no-elastic]")) return null
    if (scrollsY(n)) {
      if (room(n, dir)) return null
      edge ??= n
    }
    n = n.parentElement
  }
  return edge
}

function set(el: HTMLElement, s: Stretch, off: number) {
  s.off = off
  // `translate`, not `transform`, so it never fights a transform the page or motion has set on the same element.
  el.style.translate = off ? `0 ${off}px` : ""
}

function stop(s: Stretch) {
  s.spring?.stop()
  s.spring = undefined
  window.clearTimeout(s.timer)
}

function release(el: HTMLElement) {
  const s = stretches.get(el)
  if (!s || !s.off) return
  stop(s)
  s.raw = 0
  s.spring = animate(s.off, 0, {
    type: "spring",
    ...SPRING_FAST.smooth,
    onUpdate: (v) => set(el, s, v),
    onComplete: () => {
      set(el, s, 0)
      stretches.delete(el)
    },
  })
}

/** Moves a stretch by a pull of `delta` local px (positive pulls content down). */
function pull(el: HTMLElement, delta: number) {
  let s = stretches.get(el)
  if (!s) stretches.set(el, (s = { raw: 0, off: 0 }))
  if (s.spring) {
    stop(s)
    s.raw = unrubber(s.off, el.clientHeight)
  }
  const raw = s.raw + delta
  // Pulling back past the rest position ends the stretch; the scroller takes over from there.
  s.raw = Math.sign(raw) !== Math.sign(s.raw) && s.raw !== 0 ? 0 : raw
  set(el, s, rubber(s.raw, el.clientHeight))
}

export function useElasticScroll() {
  useEffect(() => {
    // ---- Wheel and trackpad ------------------------------------------------
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return
      const dir = Math.sign(e.deltaY)
      let el: HTMLElement | null = null
      for (let n = e.target instanceof Element ? (e.target as HTMLElement) : null; n; n = n.parentElement) {
        const s = stretches.get(n)
        if (s?.off) {
          el = n
          break
        }
      }
      if (el) {
        const s = stretches.get(el)!
        // Already stretched and moving back toward rest: undo the stretch before anything scrolls.
        if (Math.sign(s.off) === -dir) e.preventDefault()
      } else {
        el = edgeScroller(e.target, dir)
        if (!el) return
      }
      const px = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY
      pull(el, -px / scaleOf(el))
      const s = stretches.get(el)!
      window.clearTimeout(s.timer)
      s.timer = window.setTimeout(() => release(el), RELEASE_MS)
    }

    // ---- Touch -------------------------------------------------------------
    let touch: { el: HTMLElement | null; y: number; decided: boolean } | null = null
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return (touch = null)
      touch = { el: null, y: e.touches[0].clientY, decided: false }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!touch || e.touches.length !== 1 || e.defaultPrevented) return
      const y = e.touches[0].clientY
      const dy = y - touch.y
      touch.y = y
      if (!touch.decided) {
        if (Math.abs(dy) < 1) return
        touch.decided = true
        const el = edgeScroller(e.target, -Math.sign(dy))
        // Native rubber banding covers iOS scrollers that overflow; a pull down in a sheet drags the sheet.
        if (!el || (isIOS && el.scrollHeight > el.clientHeight + 1) || (dy > 0 && el.closest("[role=dialog]"))) return
        touch.el = el
      }
      if (!touch.el) return
      e.preventDefault()
      pull(touch.el, dy / scaleOf(touch.el))
      // Pulled all the way back: hand the gesture back to the browser.
      if (!stretches.get(touch.el)?.off) touch.el = null
    }
    const onTouchEnd = () => {
      if (touch?.el) release(touch.el)
      touch = null
    }

    document.addEventListener("wheel", onWheel, { passive: false })
    document.addEventListener("touchstart", onTouchStart, { passive: true })
    document.addEventListener("touchmove", onTouchMove, { passive: false })
    document.addEventListener("touchend", onTouchEnd)
    document.addEventListener("touchcancel", onTouchEnd)
    return () => {
      document.removeEventListener("wheel", onWheel)
      document.removeEventListener("touchstart", onTouchStart)
      document.removeEventListener("touchmove", onTouchMove)
      document.removeEventListener("touchend", onTouchEnd)
      document.removeEventListener("touchcancel", onTouchEnd)
    }
  }, [])
}
