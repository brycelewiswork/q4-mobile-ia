import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconCheck } from "@tabler/icons-react"
import { Squircle } from "@/components/squircle"
import { cn } from "@/lib/utils"
import type { Option } from "../types"
import { FG, SMOOTH, TYPE } from "../ui"

/** The element the menu keeps inside of (the heading) carries `data-phrase-menu-boundary`. */
const MENU_BOUNDARY = "data-phrase-menu-boundary"

/**
 * The heading's editable phrase as a menu: Swift `Menu { Picker(.inline) }`. Tapping the phrase opens a small
 * dark menu anchored under it, the selected option checked. Picking one, tapping outside, or Escape closes it.
 */
export function PhraseMenu({
  options,
  selectedID,
  onSelect,
  children,
}: {
  options: Option[]
  selectedID?: number
  onSelect: (id: number) => void
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [shift, setShift] = useState(0)

  // Keep the menu inside the heading: slide it left when the phrase sits near the right edge.
  useLayoutEffect(() => {
    if (!open || !wrap.current || !menu.current) return
    const boundary = wrap.current.closest(`[${MENU_BOUNDARY}]`) ?? wrap.current.parentElement
    if (!boundary) return
    const b = boundary.getBoundingClientRect()
    const left = wrap.current.getBoundingClientRect().left
    const width = menu.current.offsetWidth
    setShift(Math.max(Math.min(0, b.right - (left + width)), b.left - left))
  }, [open])

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return
      e.stopPropagation()
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener("pointerdown", onDown)
    document.addEventListener("keydown", onKey, true)
    // Focus the checked row, as a menu does.
    const checked = menu.current?.querySelector<HTMLElement>('[aria-checked="true"]') ?? menu.current?.querySelector<HTMLElement>("[role=menuitemradio]")
    checked?.focus({ preventScroll: true })
    return () => {
      document.removeEventListener("pointerdown", onDown)
      document.removeEventListener("keydown", onKey, true)
    }
  }, [open])

  const onMenuKey = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return
    e.preventDefault()
    const items = Array.from(menu.current?.querySelectorAll<HTMLElement>("[role=menuitemradio]") ?? [])
    const at = items.indexOf(document.activeElement as HTMLElement)
    const next = items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]
    next?.focus()
  }

  return (
    <span ref={wrap} className="relative inline-flex max-w-full">
      <button
        ref={button}
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex min-w-0 max-w-full items-center gap-1 rounded-md text-left transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:opacity-70"
      >
        {children}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            ref={menu}
            role="menu"
            onKeyDown={onMenuKey}
            className="absolute top-full z-50 mt-2"
            style={{ left: shift, transformOrigin: `${-shift + 16}px top` }}
            initial={{ opacity: 0, scale: 0.9, filter: "blur(6px)" }}
            animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
            exit={{ opacity: 0, scale: 0.95, filter: "blur(4px)", transition: { duration: 0.15, ease: SMOOTH } }}
            transition={{ duration: 0.3, ease: SMOOTH }}
          >
            <Squircle
              cornerRadius={22}
              shadow="lg"
              shadowClassName="block"
              className="flex w-max max-w-[280px] min-w-[200px] flex-col rounded-[22px] bg-(--db-bg-tertiary-elevated) py-1.5"
            >
              {options.map((option) => {
                const checked = option.id === selectedID
                return (
                  <button
                    key={option.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={checked}
                    onClick={() => {
                      setOpen(false)
                      button.current?.focus({ preventScroll: true })
                      if (!checked) onSelect(option.id)
                    }}
                    className={cn(
                      "flex min-h-11 w-full items-center gap-2 px-4 text-left outline-none",
                      "hover:bg-(--db-fill-quaternary) focus-visible:bg-(--db-fill-tertiary) active:bg-(--db-fill-tertiary)",
                      TYPE.body1,
                      FG.primary,
                    )}
                  >
                    <span className="flex w-5 shrink-0 justify-center" aria-hidden>
                      {checked && <IconCheck size={18} stroke={2.5} />}
                    </span>
                    <span className="min-w-0 flex-1 py-2.5">{option.title}</span>
                  </button>
                )
              })}
            </Squircle>
          </motion.div>
        )}
      </AnimatePresence>
    </span>
  )
}
