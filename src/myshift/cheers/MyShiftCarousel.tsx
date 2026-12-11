import type { ReactNode } from "react"
import { Carousel } from "@/components/ios/Carousel"
import { DEFAULT_PADDING } from "../ui"

/**
 * Swift `MyShiftCarousel`: a row of cards that scrolls sideways and settles on a card. Built on the sketch's
 * `<Carousel>` (scroll-snap, plus click-and-drag for a mouse), which bleeds the row to the screen edges by the
 * page's side padding, as the Swift's `scrollClipDisabled()` does, and snaps each card to the content column.
 *
 * A full card is the column's width less `peek` (so the next one shows), at most `maxCardWidth`; with one item
 * it takes the whole column. An item that isn't a full card sizes itself. Cards line up at the top, so one that
 * grows doesn't pull the others with it.
 */
export function MyShiftCarousel<Item extends { id: string | number }>({
  items,
  spacing = 12,
  peek = 40,
  maxCardWidth = 420,
  fillsWidth = () => true,
  label,
  children,
}: {
  items: Item[]
  spacing?: number
  /** How much of the next card shows, from the column's trailing edge. */
  peek?: number
  /** The widest a card gets. */
  maxCardWidth?: number
  /** Whether an item is a full card. One that isn't sizes itself. */
  fillsWidth?: (item: Item) => boolean
  /** Accessible name for the row. */
  label?: string
  children: (item: Item) => ReactNode
}) {
  // `cqw` is the content column's width: the wrapper is the size container, the row bleeds past it.
  const cardWidth = `min(${items.length > 1 ? `calc(100cqw - ${peek}px)` : "100cqw"}, ${maxCardWidth}px)`
  return (
    <div className="[container-type:inline-size]">
      <Carousel gap={spacing} inset={DEFAULT_PADDING} shadowRoom={{ top: 0, bottom: 0 }} label={label}>
        {items.map((item) =>
          fillsWidth(item) ? (
            <div key={item.id} style={{ width: cardWidth }}>
              {children(item)}
            </div>
          ) : (
            <div key={item.id}>{children(item)}</div>
          ),
        )}
      </Carousel>
    </div>
  )
}
