import { useEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { animate, motion, useDragControls, useMotionValue } from "motion/react"
import { useVersionsStore, type PickedRect } from "@/store/useVersionsStore"
import { VERSIONS_ATTR } from "@/components/ios/VersionsOverlay"
import { FOOTER_H } from "@/lib/device"
import { cn } from "@/lib/utils"

export type Version = { id: string; label: string; render: () => ReactNode }

const GAP = 28
const SPRING = { type: "spring", stiffness: 380, damping: 38 } as const

/**
 * A part of the page that has versions. The first version is the one the page shows. In versions mode a click picks the
 * section: this copy stays put in the (receding) phone, hidden, and the versions are drawn in a row over the page
 * where the section was, the live one in its place. They render here, in the tree, so they keep the section's context.
 */
export function VersionedSection({ name, versions, fallback, onChoose }: { name: string; versions: Version[]; /** The version shown until one is chosen (the first, if left out). */ fallback?: string; /** A version was chosen: lets whatever else holds that setting follow. */ onChoose?: (id: string) => void }) {
  const picked = useVersionsStore((s) => (s.picked?.name === name ? s.picked : null))
  // With onChoose the setting lives elsewhere and `fallback` follows it; otherwise the choice is kept here.
  const chosen = useVersionsStore((s) => (onChoose ? undefined : s.chosen[name]))
  const live = Math.max(0, versions.findIndex((v) => v.id === (chosen ?? fallback)))
  const viewed = useVersionsStore((s) => s.viewed[name])
  // Where the carousel opens: where it was left, else on the live one.
  const left = versions.findIndex((v) => v.id === viewed)
  const opensAt = left >= 0 ? left : live
  // After a choice the carousel's copy stays over the live one for a moment and fades, so the swap can't be seen.
  const [ghost, setGhost] = useState<PickedRect | null>(null)
  useEffect(() => { if (picked) setGhost(picked.rect) }, [picked])
  const rect = picked?.rect ?? ghost
  return (
    <>
      <div {...{ [VERSIONS_ATTR]: name }} style={picked ? { visibility: "hidden" } : undefined}>
        {versions[live].render()}
      </div>
      {rect && createPortal(<Carousel name={name} versions={versions} start={opensAt} rect={rect} onChoose={onChoose} closed={!picked} onGone={() => setGhost(null)} />, document.body)}
    </>
  )
}

function Carousel({ name, versions, start, rect, onChoose, closed, onGone }: { name: string; versions: Version[]; start: number; rect: PickedRect; onChoose?: (id: string) => void; /** The page has the live version back: fade this copy away. */ closed: boolean; onGone: () => void }) {
  const clear = useVersionsStore((s) => s.clear)
  const choose = useVersionsStore((s) => s.choose)
  const view = useVersionsStore((s) => s.view)
  const setMode = useVersionsStore((s) => s.set)
  const confirm = useVersionsStore((s) => s.confirm)
  const [leaving, setLeaving] = useState(false)
  const controls = useDragControls()
  const finished = useRef(false)
  if (!closed) finished.current = false
  const [index, setIndex] = useState(start)
  const x = useMotionValue(-start * (rect.w + GAP))
  const step = rect.w + GAP
  // The versions are centered on the viewport, whichever section was clicked; the live one glides there from where it sat.
  const cx = Math.round((window.innerWidth - rect.w) / 2)
  const cy = Math.round((window.innerHeight - rect.h) / 2)
  const glow = { w: Math.max(rect.w * 4, 920), h: rect.h + 620 }
  const go = (i: number) => {
    const next = Math.max(0, Math.min(versions.length - 1, i))
    setIndex(next)
    view(name, versions[next].id)
    animate(x, -next * step, SPRING)
  }
  // A drag ends in a click on whatever is under the pointer; that is not a choice.
  const dragged = useRef(false)
  const indexRef = useRef(start)
  indexRef.current = index
  // Use the version in the middle: the rest fade away, it travels back to its place and the phone comes forward to meet it.
  const accept = () => {
    if (leaving) return
    const v = versions[indexRef.current]
    if (onChoose) onChoose(v.id)
    else choose(name, v.id)
    confirm()
    setLeaving(true)
  }
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Enter" && !(e.target as HTMLElement | null)?.closest?.("button, input, textarea, select")) accept()
      else if (e.key === "ArrowRight") go(indexRef.current + 1)
      else if (e.key === "ArrowLeft") go(indexRef.current - 1)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  })
  return (
    <motion.div className="pointer-events-none fixed inset-0 z-[9998]" animate={{ opacity: closed ? 0 : 1 }} transition={{ duration: 0.18, ease: "linear" }} onAnimationComplete={() => { if (closed && !finished.current) { finished.current = true; onGone() } }}>
      {/* Anywhere but the page controls under the phone (the theme switch stays usable): a click puts the versions away. */}
      <div className={cn("absolute inset-x-0 top-0", !closed && !leaving && "pointer-events-auto")} style={{ bottom: FOOTER_H }} onPointerDown={(e) => { if (!leaving) controls.start(e) }} onClick={() => { if (!leaving && !dragged.current) clear() }} />
      {/* A soft glow of the phone's own background color behind the versions, so they lift off the stage. */}
      <motion.div
        aria-hidden
        className="ios-screen pointer-events-none absolute"
        style={{
          left: cx + rect.w / 2 - glow.w / 2,
          top: cy + rect.h / 2 - glow.h / 2,
          width: glow.w,
          height: glow.h,
          background: "radial-gradient(closest-side, var(--db-bg-grouped-primary) 0%, var(--db-bg-grouped-primary) 40%, color-mix(in srgb, var(--db-bg-grouped-primary) 55%, transparent) 70%, transparent 100%)",
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: leaving ? 0.4 : 0.5 }}
      />
      {/* At the viewport's edges: previous and next version. */}
      {([-1, 1] as const).map((d) => {
        const off = index + d < 0 || index + d > versions.length - 1
        return (
          <button
            key={d}
            type="button"
            aria-label={d < 0 ? "Previous version" : "Next version"}
            disabled={off || leaving}
            onClick={(e) => { e.stopPropagation(); go(index + d) }}
            className={cn(
              "ios-screen pointer-events-auto absolute z-10 top-1/2 flex size-12 -translate-y-1/2 items-center justify-center rounded-full text-(--db-label-vibrant-primary) shadow-[0_2px_12px_rgba(0,0,0,0.12)] backdrop-blur-md transition-[opacity,transform,box-shadow] duration-200",
              d < 0 ? "left-5" : "right-5",
              leaving ? "pointer-events-none opacity-0" : off ? "pointer-events-none opacity-25" : "hover:scale-110 hover:shadow-[0_4px_18px_rgba(0,0,0,0.2)] active:scale-95",
            )}
            style={{ background: "color-mix(in srgb, var(--db-bg-grouped-primary) 80%, transparent)" }}
          >
            {d < 0 ? <IconChevronLeft size={22} stroke={2} /> : <IconChevronRight size={22} stroke={2} />}
          </button>
        )
      })}
      <div className="absolute inset-x-0 flex justify-center" style={{ bottom: FOOTER_H + 28 }}>
        <button
          type="button"
          onClick={accept}
          disabled={leaving}
          className={cn("type-body-large-emphasized pointer-events-auto h-11 rounded-full bg-[#0a7aff] px-5 text-white transition-[opacity,transform] duration-200 hover:scale-105 active:scale-95", leaving && "pointer-events-none opacity-0")}
        >
          Use this version
        </button>
      </div>
      <motion.div
        className="ios-screen pointer-events-auto absolute"
        style={{ width: rect.w, x, background: "transparent" }}
        drag="x"
        dragControls={controls}
        dragMomentum={false}
        dragElastic={0.12}
        onDragStart={() => { dragged.current = true }}
        dragListener={false}
        onDragEnd={(_, info) => {
          setTimeout(() => { dragged.current = false }, 60)
          const moved = x.get() + index * step
          go(index + (moved < -step / 4 || info.velocity.x < -300 ? 1 : moved > step / 4 || info.velocity.x > 300 ? -1 : 0))
        }}
        initial={{ left: rect.x, top: rect.y }}
        animate={leaving ? { left: rect.x, top: rect.y } : { left: cx, top: cy }}
        transition={SPRING}
        onAnimationComplete={() => { if (leaving) setMode(false) }}
      >
        {versions.map((v, i) => (
          <div
            key={v.id}
            // The neighbors are for looking: a press on one starts a drag, a click brings it to the middle.
            onPointerDown={(e) => { if (i !== index && !leaving) controls.start(e) }}
            onClick={(e) => {
              e.stopPropagation()
              if (dragged.current || i === index) return
              go(i)
            }}
            className={cn("absolute top-0 origin-top transition-[transform,opacity] duration-300 ease-out", i !== index && "cursor-pointer")}
            style={{ left: i * step, width: rect.w, opacity: i === index ? 1 : leaving ? 0 : 0.45, transform: i === index ? "none" : "scale(0.94)" }}
          >
            {/* Above the version, out of its flow, so the live one stays exactly where the section was. */}
            <p className={cn("type-body-large-emphasized pointer-events-none absolute inset-x-0 bottom-full mb-4 text-center text-(--db-label-secondary) transition-opacity duration-200", leaving && "opacity-0", i === index && "text-(--db-label-vibrant-primary)")}>{v.label}</p>
            {/* The one in the middle works, for what stays inside the section (marked data-live); anything that would leave it does nothing here. The others only look. */}
            <div
              className={cn("select-none", i !== index && "pointer-events-none")}
              style={{ width: rect.w / rect.s, transform: `scale(${rect.s})`, transformOrigin: "0 0" }}
              onClickCapture={(e) => { if (!(e.target as HTMLElement).closest("[data-live]")) { e.preventDefault(); e.stopPropagation() } }}
              onPointerDownCapture={(e) => { if (!(e.target as HTMLElement).closest("[data-live]")) e.stopPropagation() }}
            >
              {v.render()}
            </div>
          </div>
        ))}
      </motion.div>
    </motion.div>
  )
}
