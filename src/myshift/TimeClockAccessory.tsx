import { useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { ContextMenu, type MenuEntry } from "@/components/ios/ContextMenu"
import { IosGlass } from "@/components/ios/IosGlass"
import { cn } from "@/lib/utils"
import { accessoryState } from "./moment"
import { BREAK_RULES, currentShiftOf, useMyShiftStore, useSimNow } from "./store"
import type { Location } from "@/data/locations"
import type { AccessoryAction, MyShiftLaunchAction, TimeClockAccessoryViewState } from "./types"
import { ActionIconView, SMOOTH, TimeClockGlyph, stopSymbol } from "./ui"

/**
 * Swift `TimeClockAccessoryView` (`mobile/Main/Main/TimeClockAccessory/`): the time clock above the tab bar
 * while the employee is clocked in. How the shift is going, and a menu for each thing they can do next.
 * Picking from a menu is the confirmation, and opens My Shift to do it. Tapping the rest opens My Shift.
 *
 * `inline` is the tab bar's minimized placement: the title and one action.
 */
export function TimeClockAccessory({ loc, inline, onOpen, className, menuContainer }: { loc: Location; inline?: boolean; onOpen: (launch: MyShiftLaunchAction | null) => void; className?: string; /** Where its menus render: the phone screen's overlay layer. */ menuContainer?: HTMLElement | null }) {
  const now = useSimNow()
  const record = useMyShiftStore((s) => s.byLocation[loc.id] ?? s.get(loc))
  const state = accessoryState(currentShiftOf(loc, record), BREAK_RULES, now)
  return (
    <IosGlass size="small" radius={999} className={cn("flex h-12 items-center", className)}>
      <TimeClockAccessoryContent state={state} inline={inline} onOpen={onOpen} menuContainer={menuContainer} />
    </IosGlass>
  )
}

/** The bar for one state; separate from the clock so any state can be shown. */
export function TimeClockAccessoryContent({ state, inline, onOpen, menuContainer }: { state: TimeClockAccessoryViewState; inline?: boolean; onOpen: (launch: MyShiftLaunchAction | null) => void; menuContainer?: HTMLElement | null }) {
  const actions = inline ? state.actions.slice(0, 1) : state.actions
  return (
    // The content color, not the system's blue tint. 16 leading, 8 trailing.
    <div className="flex h-full min-w-0 flex-1 items-center pl-4 pr-2 text-(--db-label-vibrant-primary)">
      <button onClick={() => onOpen(null)} aria-haspopup="dialog" className="flex h-full min-w-0 flex-1 items-center gap-2 text-left">
        <TimeClockGlyph size={20} />
        <span className="flex min-w-0 flex-col">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={state.title}
              initial={{ opacity: 0, filter: "blur(4px)" }}
              animate={{ opacity: 1, filter: "blur(0px)" }}
              exit={{ opacity: 0, filter: "blur(4px)" }}
              transition={{ duration: 0.35, ease: SMOOTH }}
              className="truncate type-body-medium-emphasized"
            >
              {state.title}
            </motion.span>
          </AnimatePresence>
          {!inline && state.subtitle && <span className="-mt-[2px] truncate type-label-medium text-(--db-label-secondary)">{state.subtitle}</span>}
        </span>
      </button>
      {actions.map((a, i) => (
        <ActionMenu key={`${a.kind}-${i}`} action={a} onOpen={onOpen} container={menuContainer} />
      ))}
    </div>
  )
}

function ActionMenu({ action, onOpen, container }: { action: AccessoryAction; onOpen: (launch: MyShiftLaunchAction) => void; container?: HTMLElement | null }) {
  const ref = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const enabled = action.kind === "meal" || action.kind === "rest" ? action.isEnabled : true

  let label: string
  let icon: React.ReactNode
  let items: MenuEntry[]
  let pick: (id: string) => MyShiftLaunchAction
  switch (action.kind) {
    case "meal":
    case "rest": {
      label = action.kind === "meal" ? "Take a meal" : "Take a break"
      icon = <ActionIconView icon={{ symbol: stopSymbol(action.kind) }} size={20} stroke={2.25} />
      // The menu's section title, then each of the location's breaks of this kind.
      items = [{ id: "title", label, disabled: true }, { separator: true }, ...action.options.map((o) => ({ id: String(o.id), label: o.title }))]
      pick = (id) => ({ kind: "startBreak", mandatedBreakId: Number(id) })
      break
    }
    case "endBreak":
      label = action.stop === "meal" ? "End meal" : "End break"
      icon = <ActionIconView icon={{ symbol: stopSymbol(action.stop) }} size={20} stroke={2.25} />
      items = [{ id: "end", label }]
      pick = () => ({ kind: "endBreak" })
      break
    case "clockOut":
      label = "Clock out"
      icon = <ActionIconView icon={{ image: "dbClockOut" }} size={22} />
      items = [{ id: "out", label: "Clock out" }]
      pick = () => ({ kind: "clockOut" })
      break
  }

  return (
    <>
      <button
        ref={ref}
        aria-label={label}
        aria-haspopup="menu"
        disabled={!enabled}
        onClick={() => setOpen(true)}
        className={cn("flex size-10 shrink-0 items-center justify-center rounded-full transition-opacity active:opacity-60", !enabled && "opacity-35")}
      >
        {icon}
      </button>
      <ContextMenu
        anchor={open ? ref.current : null}
        items={items}
        container={container ?? null}
        onSelect={(id) => {
          setOpen(false)
          if (id !== "title") onOpen(pick(id))
        }}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
