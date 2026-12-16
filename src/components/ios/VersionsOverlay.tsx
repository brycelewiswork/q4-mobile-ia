import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { motion, useMotionTemplate, useMotionValue, useSpring } from "motion/react"
import { IconVersions } from "@tabler/icons-react"
import { useVersionsStore } from "@/store/useVersionsStore"
import { cn } from "@/lib/utils"

/** Sections with versions mark themselves with this attribute; its value names the section. */
export const VERSIONS_ATTR = "data-versions"

const BLUE = "#0a7aff"
const SPRING = { stiffness: 520, damping: 42, mass: 0.7 }
const PAD = 6
const RADIUS = 32

/** The phone screen's corner radius as drawn (the screen or the frame around it carries it, and the stage may scale it). */
function screenRadius(screen: HTMLElement, scale: number) {
  for (let el: HTMLElement | null = screen; el && el !== document.body; el = el.parentElement) {
    const r = parseFloat(getComputedStyle(el).borderTopLeftRadius)
    if (r > 0) return r * (el === screen ? scale : el.getBoundingClientRect().width / (el.offsetWidth || 1))
  }
  return RADIUS
}

/** The button under the phone that turns versions mode on and off. Mouse only: the footer isn't shown on a phone. */
export function VersionsButton() {
  const on = useVersionsStore((s) => s.on)
  const toggle = useVersionsStore((s) => s.toggle)
  return (
    <>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={on}
        className={cn(
          "type-body-medium flex h-9 items-center gap-1.5 rounded-full px-3.5 transition-colors",
          on ? "text-white" : "bg-(--db-fill-primary) text-(--db-label-vibrant-primary)",
        )}
        style={on ? { backgroundColor: BLUE } : undefined}
      >
        <IconVersions size={18} stroke={1.75} />
        Versions
      </button>
      {on && <VersionsOverlay />}
    </>
  )
}

/** A blue rectangle that glides to whichever versioned section the pointer is over. */
function VersionsOverlay() {
  const set = useVersionsStore((s) => s.set)
  const pick = useVersionsStore((s) => s.pick)
  const clear = useVersionsStore((s) => s.clear)
  const picked = useVersionsStore((s) => !!s.picked)
  const pickedRef = useRef(false)
  pickedRef.current = picked
  const [shown, setShown] = useState(false)
  const target = useRef<HTMLElement | null>(null)
  const x = useMotionValue(0), y = useMotionValue(0), w = useMotionValue(0), h = useMotionValue(0)
  const sx = useSpring(x, SPRING), sy = useSpring(y, SPRING), sw = useSpring(w, SPRING), sh = useSpring(h, SPRING)
  const rt = useMotionValue(RADIUS), rb = useMotionValue(RADIUS)
  const srt = useSpring(rt, SPRING), srb = useSpring(rb, SPRING)
  const radius = useMotionTemplate`${srt}px ${srt}px ${srb}px ${srb}px`
  const visible = useRef(false)

  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) { set(false); return }
    const place = (snap: boolean) => {
      const el = target.current
      if (!el) return
      const r = el.getBoundingClientRect()
      let l = r.left - PAD, t = r.top - PAD, rr = r.right + PAD, b = r.bottom + PAD
      let top = RADIUS, bottom = RADIUS
      // A section that runs off the screen is cut to it, and its cut edge takes the phone's own corner rounding.
      const screen = el.closest<HTMLElement>(".ios-screen")
      if (screen) {
        const s = screen.getBoundingClientRect()
        const phone = screenRadius(screen, s.width / (screen.offsetWidth || 1))
        // Top and bottom keep the same gap to the screen edge as the sides do, and round concentrically with the phone.
        const gap = Math.max(0, Math.min(l - s.left, s.right - rr))
        if (t < s.top + gap) { t = s.top + gap; top = Math.max(RADIUS / 2, phone - gap) }
        if (b > s.bottom - gap) { b = s.bottom - gap; bottom = Math.max(RADIUS / 2, phone - gap) }
        l = Math.max(l, s.left + gap); rr = Math.min(rr, s.right - gap)
      }
      x.set(l); y.set(t); w.set(Math.max(0, rr - l)); h.set(Math.max(0, b - t)); rt.set(top); rb.set(bottom)
      if (snap) { sx.jump(x.get()); sy.jump(y.get()); sw.jump(w.get()); sh.jump(h.get()); srt.jump(top); srb.jump(bottom) }
    }
    const move = (e: MouseEvent) => {
      if (pickedRef.current) return
      const under = document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null
      const el = under?.closest<HTMLElement>(`[${VERSIONS_ATTR}]`) ?? null
      if (!el) {
        // The gaps between sections keep the outline where it was, so it can glide across them; it only goes away off the screen.
        if (!under?.closest(".ios-screen")) { target.current = null; visible.current = false; setShown(false) }
        return
      }
      if (el === target.current) return
      target.current = el
      // Coming from nothing, appear in place; between sections, morph to the new shape.
      place(!visible.current)
      visible.current = true
      setShown(true)
    }
    // The page scrolls under a still pointer: keep the rectangle on its section.
    const follow = () => { if (target.current && !pickedRef.current) { place(true) } }
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { if (pickedRef.current) clear(); else set(false) } }
    // In versions mode a press on a versioned section picks it instead of operating it.
    const section = (e: Event) => (e.target as HTMLElement | null)?.closest?.<HTMLElement>(`[${VERSIONS_ATTR}]`) ?? null
    const block = (e: Event) => {
      if (pickedRef.current || !section(e)) return
      e.preventDefault(); e.stopPropagation()
    }
    const click = (e: MouseEvent) => {
      const el = section(e)
      if (pickedRef.current || !el) return
      e.preventDefault(); e.stopPropagation()
      const r = el.getBoundingClientRect()
      pick(el.getAttribute(VERSIONS_ATTR) ?? "", { x: r.left, y: r.top, w: r.width, h: r.height, s: r.width / (el.offsetWidth || r.width) })
    }
    const BLOCKED = ["pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "contextmenu"] as const
    BLOCKED.forEach((n) => window.addEventListener(n, block, true))
    window.addEventListener("click", click, true)
    window.addEventListener("mousemove", move)
    window.addEventListener("scroll", follow, true)
    window.addEventListener("resize", follow)
    window.addEventListener("keydown", key)
    return () => {
      window.removeEventListener("mousemove", move)
      window.removeEventListener("scroll", follow, true)
      window.removeEventListener("resize", follow)
      window.removeEventListener("keydown", key)
      BLOCKED.forEach((n) => window.removeEventListener(n, block, true))
      window.removeEventListener("click", click, true)
    }
  }, [set, pick, clear, x, y, w, h, rt, rb, sx, sy, sw, sh, srt, srb])

  return createPortal(
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[9999]"
      initial={false}
      animate={{ opacity: shown && !picked ? 1 : 0 }}
      transition={{ duration: 0.15 }}
      style={{ x: sx, y: sy, width: sw, height: sh, borderRadius: radius, border: `2px solid ${BLUE}`, backgroundColor: `${BLUE}14` }}
    />,
    document.body,
  )
}
