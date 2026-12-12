import { useState, type MouseEvent } from "react"
import { Sheet } from "@/components/ios/Sheet"
import { ContextMenu } from "@/components/ios/ContextMenu"
import { Card, ListRow } from "@/components/ios/list"
import { CheckAction, FormHeader } from "@/components/ios/formKit"
import { cn } from "@/lib/utils"
import {
  INBOX_DENSITIES,
  INBOX_GROUPINGS,
  INBOX_LINES,
  INBOX_PROPERTIES,
  INBOX_SORTS,
  useInboxViewStore,
  type InboxDensity,
  type InboxGrouping,
  type InboxLines,
  type InboxSort,
} from "@/store/useInboxViewStore"

type MenuKind = "grouping" | "sort" | "lines" | "density"

/**
 * How the Inbox looks, from its "..." menu (View Options). Changes apply as they're made; the checkmark just closes it.
 * Grouping, order, detail length and density are a line each with a menu; row properties are tags, purple when on.
 * Show user photos stays in the "..." menu itself.
 */
export function InboxViewSheet({ onClose }: { onClose: () => void }) {
  const { grouping, sort, lines, density, properties, set } = useInboxViewStore()
  const [menu, setMenu] = useState<{ kind: MenuKind; anchor: HTMLElement } | null>(null)
  const open = (kind: MenuKind) => (e: MouseEvent<HTMLElement>) => setMenu({ kind, anchor: e.currentTarget })
  const close = () => setMenu(null)
  return (
    <Sheet
      title="View Options"
      onClose={onClose}
      closeSide="left"
      action={(dismiss) => <CheckAction ready onDone={dismiss} label="Done" />}
    >
      <div className="flex flex-col gap-2 px-4 pb-10 pt-[10px]">
        <Card className="overflow-hidden">
          <ListRow first chevron="updown" onClick={open("grouping")} title="Grouping" trailing={INBOX_GROUPINGS.find((g) => g.id === grouping)!.label} />
          <ListRow chevron="updown" onClick={open("sort")} title="Order by" trailing={INBOX_SORTS.find((o) => o.id === sort)!.label} />
          <ListRow chevron="updown" onClick={open("lines")} title="Detail length" trailing={INBOX_LINES.find((l) => l.id === String(lines))!.label} />
          <ListRow chevron="updown" onClick={open("density")} title="Density" trailing={INBOX_DENSITIES.find((d) => d.id === density)!.label} />
        </Card>

        <FormHeader title="Row properties" />
        <Card className="flex flex-wrap gap-2 p-3">
          {INBOX_PROPERTIES.map((p) => {
            const on = properties[p.id]
            return (
              <button
                key={p.id}
                onClick={() => set({ properties: { ...properties, [p.id]: !on } })}
                aria-pressed={on}
                className={cn(
                  "flex h-11 items-center rounded-full px-4 type-title-small transition-colors duration-150 active:opacity-70",
                  on ? "bg-(--ios-accent-strong) text-(--ios-on-accent-strong)" : "bg-(--ios-fill) text-(--ios-label-secondary)",
                )}
              >
                {p.label}
              </button>
            )
          })}
        </Card>
      </div>

      <ContextMenu anchor={menu?.kind === "grouping" ? menu.anchor : null} items={INBOX_GROUPINGS} selectedId={grouping} onSelect={(id) => set({ grouping: id as InboxGrouping })} onClose={close} />
      <ContextMenu anchor={menu?.kind === "sort" ? menu.anchor : null} items={INBOX_SORTS} selectedId={sort} onSelect={(id) => set({ sort: id as InboxSort })} onClose={close} />
      <ContextMenu anchor={menu?.kind === "lines" ? menu.anchor : null} items={INBOX_LINES} selectedId={String(lines)} onSelect={(id) => set({ lines: Number(id) as InboxLines })} onClose={close} />
      <ContextMenu anchor={menu?.kind === "density" ? menu.anchor : null} items={INBOX_DENSITIES} selectedId={density} onSelect={(id) => set({ density: id as InboxDensity })} onClose={close} />
    </Sheet>
  )
}
