import { Children, type CSSProperties, type ReactNode, type Ref, type UIEvent } from "react"
import { BlossomCarousel, type BlossomCarouselHandle } from "@blossom-carousel/react"
import "@blossom-carousel/react/style.css"

export type CarouselProps = {
  children: ReactNode
  /** Space between items, px. */
  gap?: number
  /**
   * The page's side padding, px. The track bleeds to the screen edges by this much and the first and last items line
   * up with the content column (and snap to it).
   */
  inset?: number
  /**
   * Room above and below the items for their drop shadows, px. A scroller clips on both axes, so without it shadows
   * are cut off. Given back with negative margins, so the layout doesn't move.
   */
  shadowRoom?: { top: number; bottom: number }
  /** Accessible name for the scrolling region. */
  label?: string
  /** One item per page: each slide is the content column's full width and a swipe moves exactly one (banners). */
  paging?: boolean
  /** With `paging`: called with the page in view as the row scrolls. */
  onPageChange?: (page: number) => void
  /** Blossom's handle: `element` is the scroller (for scrolling to a page), plus `prev()` / `next()`. */
  ref?: Ref<BlossomCarouselHandle>
}

/**
 * A row of cards that scrolls sideways: native scroll-snap for touch, trackpad and wheel, with Blossom's
 * click-and-drag (and throw) on top for a mouse. A drag doesn't click the card it started on.
 *
 * The shadow room is click-through (`pointer-events: none` on the track, back on for each item), so it never steals
 * taps from what's above or below.
 */
export function Carousel({ children, gap = 8, inset = 16, shadowRoom = { top: 24, bottom: 40 }, label, paging, onPageChange, ref }: CarouselProps) {
  // Blossom's stylesheet is in a cascade layer that sits after Tailwind's, so layout goes in inline styles.
  const style: CSSProperties = {
    display: "flex",
    gap,
    scrollSnapType: "x mandatory",
    paddingInline: inset,
    scrollPaddingInline: inset,
    marginInline: -inset,
    maxInlineSize: "none",
    inlineSize: `calc(100% + ${inset * 2}px)`,
    paddingTop: shadowRoom.top,
    paddingBottom: shadowRoom.bottom,
    marginTop: -shadowRoom.top,
    marginBottom: -shadowRoom.bottom,
    pointerEvents: "none",
  }
  // The page in view: how many slide widths (plus gaps) the row has scrolled, to the nearest.
  const onScroll = onPageChange
    ? (e: UIEvent<HTMLElement>) => {
        const el = e.currentTarget
        const first = el.querySelector<HTMLElement>("[data-blossom-slide]")
        if (first) onPageChange(Math.round(el.scrollLeft / (first.offsetWidth + gap)))
      }
    : undefined
  return (
    <BlossomCarousel ref={ref} role="region" aria-label={label} style={style} onScroll={onScroll}>
      {Children.map(children, (child) => (
        <div data-blossom-slide className={paging ? "pointer-events-auto w-full shrink-0 snap-start snap-always" : "pointer-events-auto shrink-0 snap-start"}>
          {child}
        </div>
      ))}
    </BlossomCarousel>
  )
}
