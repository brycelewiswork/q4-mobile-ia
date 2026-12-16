import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { StageBackdrop } from "@/components/StageBackdrop"
import { useVersionsStore } from "@/store/useVersionsStore"
import { VersionsButton } from "@/components/ios/VersionsOverlay"
import { FOOTER_H, HEADER_H, useFit, type Size } from "@/lib/device"

export type ScreenRect = { x: number; y: number; w: number; h: number; radius: number }

/**
 * The stage a device sits on: page controls above and below, the device scaled to fit, centred.
 *
 * `box` is the device's outer size at 1:1 (screen plus bezel). `screen` is where the live screen sits inside it.
 * `art` paints the bezel / body (and any shadow) inside the box; `overlay` paints on top of the screen
 * (bezel art that must cover the corners, camera, home bar). Children are the app.
 */
/** The Versions button under the device, and the gap above it. */
const BELOW_H = 48

export function DeviceShell({
  box,
  screen,
  screenClass,
  screenStyle,
  art,
  chrome,
  overlay,
  controls,
  side,
  header,
  footer,
  children,
}: {
  box: Size
  screen: ScreenRect
  screenClass: string
  screenStyle: CSSProperties
  art: ReactNode
  /** Drawn inside the screen, over the app: status bar, camera cutout. */
  chrome?: ReactNode
  overlay?: ReactNode
  /** Page controls just above the device (which device, how it's held). */
  controls?: ReactNode
  /** A control beside the device, centred on its right edge (prototype-only toggles, like adding example cards). */
  side?: ReactNode
  header?: ReactNode
  footer?: ReactNode
  children: ReactNode
}) {
  // The page controls wrap on a narrow window, so the room they take is measured, not fixed.
  const headerRef = useRef<HTMLDivElement>(null)
  const [headerH, setHeaderH] = useState(HEADER_H)
  useLayoutEffect(() => {
    const el = headerRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setHeaderH(Math.max(HEADER_H, el.offsetHeight)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [header])
  const controlsRef = useRef<HTMLDivElement>(null)
  const [controlsH, setControlsH] = useState(0)
  useLayoutEffect(() => {
    const el = controlsRef.current
    if (!el) return setControlsH(0)
    const ro = new ResizeObserver(() => setControlsH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [controls])
  const deviceRef = useRef<HTMLDivElement>(null)
  // A section picked in versions mode: the phone blurs and falls back and away, leaving the stage to the versions.
  const receded = useVersionsStore((s) => !!s.picked && !s.confirming)
  const scale = useFit(box, screen.w, (header ? headerH : 0) + (footer ? FOOTER_H + BELOW_H : 0) + controlsH)
  return (
    <div
      className="relative flex h-svh w-full items-center justify-center overflow-hidden"
      style={{ paddingTop: header ? headerH : 0, paddingBottom: footer ? FOOTER_H : 0 }}
    >
      <StageBackdrop />
      {footer && (
        <div className="absolute inset-x-0 bottom-0 z-[60] flex items-center justify-center" style={{ height: FOOTER_H }}>
          {footer}
        </div>
      )}
      {header && (
        <div ref={headerRef} className="absolute inset-x-0 top-0 z-[60] flex items-center justify-center py-2" style={{ minHeight: HEADER_H }}>
          {header}
        </div>
      )}
      <div className="flex shrink-0 flex-col items-center">
      {controls && <div ref={controlsRef} className="relative z-[60] flex shrink-0 justify-center pb-3">{controls}</div>}
      <div className="relative shrink-0">
      <div ref={deviceRef} className="relative shrink-0" style={{ width: box.w * scale, height: box.h * scale }}>
        {/* Only the phone falls back; the controls beside it fade out. */}
        <div
          className="size-full transition-[transform,filter] duration-700 ease-[cubic-bezier(0.32,0.72,0,1)]"
          style={{
            transform: receded ? "perspective(1400px) scale(0.84) rotateX(34deg)" : undefined,
            transformOrigin: "50% 62%",
            filter: receded ? "blur(18px)" : undefined,
            pointerEvents: receded ? "none" : undefined,
          }}
        >
        <div className="relative origin-top-left" style={{ width: box.w, height: box.h, transform: `scale(${scale})` }}>
          {art}
          <div
            className={`${screenClass} absolute overflow-hidden`}
            style={{ left: screen.x, top: screen.y, width: screen.w, height: screen.h, borderRadius: screen.radius, ...screenStyle }}
          >
            {children}
            {chrome}
          </div>
          {overlay}
        </div>
        </div>
        {/* Rides on the device's drift, plus a little of its own. */}
        {side && <div className="absolute left-full top-1/2 z-[60] ml-6 -translate-y-1/2 transition-opacity duration-300" style={receded ? { opacity: 0, pointerEvents: "none" } : undefined}>{side}</div>}
      </div>
      </div>
      {/* Right under the phone. */}
      {footer && <div className="relative z-[9999] flex shrink-0 justify-center" style={{ height: BELOW_H, paddingTop: 12 }}><VersionsButton /></div>}
      </div>
    </div>
  )
}
