import { useEffect, useLayoutEffect, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { AnimatePresence, motion } from "motion/react"
import { IconCheck } from "@tabler/icons-react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING_FAST } from "@/lib/motion"
import { useOverlayRoot } from "@/components/ios/HalfSheet"

export type MenuItem = {
  id: string
  label: string
  /** Sits in the leading slot, where a check would go. */
  icon?: ReactNode
  /** A toggle's state: a check in the leading slot when on. Use `selectedId` instead for a pick-one list. */
  checked?: boolean
  /** With `checked`: one of a pick-one group of its own, beside the menu's `selectedId` group. */
  radio?: boolean
  disabled?: boolean
  destructive?: boolean
}
/** A hairline between groups of items. */
export type MenuSeparator = { separator: true }
export type MenuEntry = MenuItem | MenuSeparator
const isSeparator = (e: MenuEntry): e is MenuSeparator => "separator" in e

// Designbase iOS Menu (Figma 60397:44075): 238 wide, 10 top and bottom, items inset 16, each row 40 tall.
const ROW = 40
const SEPARATOR = 21
const PAD = 10
// content/labels/vibrant: primary, tertiary; tints/red/500; divider/non-opaque.
const LABEL = "var(--db-label-vibrant-primary)"
const LABEL_DISABLED = "var(--db-label-vibrant-tertiary)"
const DESTRUCTIVE = "var(--db-destructive)"
const DIVIDER = "var(--db-divider-non-opaque)"

const tone = (it: MenuItem) => (it.disabled ? LABEL_DISABLED : it.destructive ? DESTRUCTIVE : LABEL)

/**
 * iOS pull-down context menu. Pops from the tapped element, right-aligned to it,
 * below by default and above when there isn't room. Renders into the nearest
 * overlay layer (see HalfSheet) so it's real glass over the whole screen.
 */
export function ContextMenu({
  anchor,
  items,
  selectedId,
  onSelect,
  onClose,
  container,
  align = "right",
}: {
  /** The element that was tapped. `null` = closed. */
  anchor: HTMLElement | null
  items: MenuEntry[]
  /** The picked item in a pick-one list. Omit for an action menu. */
  selectedId?: string
  /** Which edge of the anchor the menu lines up with. Right (default) suits an anchor on the right of the screen; use left for one on the left. */
  align?: "left" | "right"
  /** Where to render, when not inside a HalfSheet. Must be a screen-sized positioned element. */
  container?: HTMLElement | null
  onSelect: (id: string) => void
  onClose: () => void
}) {
  const overlay = useOverlayRoot()
  const root = container ?? overlay
  const [pos, setPos] = useState<{ right?: number; left?: number; top?: number; bottom?: number; above: boolean } | null>(null)

  const menuH = items.reduce((h, e) => h + (isSeparator(e) ? SEPARATOR : ROW), PAD * 2)

  useLayoutEffect(() => {
    if (!anchor || !root) return setPos(null)
    const a = anchor.getBoundingClientRect()
    const r = root.getBoundingClientRect()
    const s = r.width / root.offsetWidth // the phone frame is scaled; position in local px
    const below = (r.bottom - a.bottom) / s
    const side = align === "left" ? { left: (a.left - r.left) / s } : { right: (r.right - a.right) / s }
    if (below >= menuH + 12) setPos({ ...side, top: (a.bottom - r.top) / s + 6, above: false })
    else setPos({ ...side, bottom: (r.bottom - a.top) / s + 6, above: true })
  }, [anchor, root, menuH, align])

  useEffect(() => {
    if (!anchor) return
    // Capture + stop, so Escape closes the menu and not the sheet underneath it.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener("keydown", onKey, true)
    return () => window.removeEventListener("keydown", onKey, true)
  }, [anchor, onClose])

  if (!root) return null
  // Every row keeps the leading slot when any row can show a check or an icon, so labels line up.
  const leadingSlot = selectedId !== undefined || items.some((e) => !isSeparator(e) && (e.checked !== undefined || e.icon))
  return createPortal(
    <AnimatePresence>
      {anchor && pos && (
        <div className="pointer-events-auto absolute inset-0 z-50" onPointerDown={onClose}>
          <motion.div
            role="menu"
            // NO opacity on this element: an ancestor with opacity < 1 is a backdrop root, so the
            // glass would refract nothing until opacity hit 1, then snap in. Scale the glass; fade its items.
            initial={{ scale: 0.7 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0.85, transition: { duration: 0.12 } }}
            transition={{ type: "spring", ...SPRING_FAST.snappy }}
            style={{
              right: pos.right,
              left: pos.left,
              top: pos.top,
              bottom: pos.bottom,
              transformOrigin: `${pos.above ? "bottom" : "top"} ${align}`,
            }}
            className="absolute w-max min-w-[238px] max-w-[calc(100%-32px)]"
            onPointerDown={(e) => e.stopPropagation()}
          >
            <IosGlass size="medium" radius={34} className="py-[10px]">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.08 } }}
                transition={{ duration: 0.16, delay: 0.04 }}
                // isolate: the labels' mix-blend-hard-light must blend inside this group. Unisolated, a blending
                // descendant switches off the glass's backdrop-filter once the fade ends (opacity 1 drops the group),
                // so the menu went clear the moment it settled.
                className="isolate"
              >
              {items.map((it, k) => {
                if (isSeparator(it)) {
                  return (
                    <div key={`sep-${k}`} role="separator" className="px-6 py-[10px]">
                      <div className="h-px" style={{ background: DIVIDER }} />
                    </div>
                  )
                }
                const checked = it.checked ?? (selectedId !== undefined && it.id === selectedId)
                const radio = it.radio || (selectedId !== undefined && it.checked === undefined)
                const toggle = it.checked !== undefined && !it.radio
                return (
                  <button
                    key={it.id}
                    role={toggle ? "menuitemcheckbox" : radio ? "menuitemradio" : "menuitem"}
                    aria-checked={toggle || radio ? checked : undefined}
                    disabled={it.disabled}
                    onClick={() => {
                      onSelect(it.id)
                      window.setTimeout(onClose, 120)
                    }}
                    className="flex h-10 w-full items-center gap-[6px] pl-[22px] pr-6 text-left enabled:active:bg-(--db-fill-tertiary)"
                  >
                    <span className="flex flex-1 items-center gap-2 min-w-0">
                      {leadingSlot && (
                        <span aria-hidden className="flex h-5 w-7 shrink-0 items-center justify-center mix-blend-hard-light" style={{ color: tone(it) }}>
                          {checked ? <IconCheck size={20} stroke={2.5} /> : it.icon}
                        </span>
                      )}
                      <span className="truncate type-body-large mix-blend-hard-light" style={{ color: tone(it) }}>
                        {it.label}
                      </span>
                    </span>
                  </button>
                )
              })}
              </motion.div>
            </IosGlass>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    root,
  )
}
