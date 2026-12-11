import { useState, type ReactNode } from "react"
import { IconMessage, IconUserCircle } from "@tabler/icons-react"
import { ContextMenu, type MenuItem } from "@/components/ios/ContextMenu"
import type { ShiftmatesPerson } from "../types"
import { useShiftmatesHandler } from "./events"

/**
 * A row that opens a menu of what to do with a person: their profile, and a message when the location allows it.
 *
 * The menu is a clear overlay on the row rather than the row itself, so the row stays as it is while the menu
 * grows out of it.
 */
export function ShiftmateMenuButton({ person, canMessage, children }: { person: ShiftmatesPerson; canMessage: boolean; children: ReactNode }) {
  const handler = useShiftmatesHandler()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const [container, setContainer] = useState<HTMLElement | null>(null)

  const items: MenuItem[] = [
    { id: "profile", label: "Profile", icon: <IconUserCircle size={20} stroke={1.75} /> },
    ...(canMessage ? [{ id: "message", label: "Message", icon: <IconMessage size={20} stroke={1.75} /> }] : []),
  ]

  return (
    <div className="relative">
      {/* The menu on top stands in for the row with assistive tech. */}
      <div aria-hidden>{children}</div>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        aria-label={[person.name, person.role].filter(Boolean).join(", ")}
        className="absolute inset-0 outline-none focus-visible:bg-white/[0.06]"
        onClick={(e) => {
          const el = e.currentTarget
          // The page the row sits on: screen-sized and positioned, so the menu lays out against it.
          setContainer(el.closest<HTMLElement>('[role="dialog"]'))
          setAnchor(el)
        }}
      />
      <ContextMenu
        anchor={anchor}
        container={container}
        items={items}
        onSelect={(id) => (id === "message" ? handler.message(person) : handler.showProfile(person))}
        onClose={() => setAnchor(null)}
      />
    </div>
  )
}
