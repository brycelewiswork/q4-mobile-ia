import { useEffect, useRef, useState } from "react"
import { useResetState } from "@/store/useResetStore"
import { animate, AnimatePresence, motion } from "motion/react"
import type { BlossomCarouselHandle } from "@blossom-carousel/react"
import { Carousel } from "@/components/ios/Carousel"
import { PromoCard, type PromoCardContent } from "@/components/ios/PromoCard"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"

const GAP = 8

/**
 * A row of promo cards that pages sideways, one card at a time, with an iOS page control under it (Figma 400:35332).
 * Shared: pass any mix of cards; the ones marked `dismissible` get a close button.
 *
 * Dismissing plays two beats: the card fades and settles toward its X, then its slot closes sideways so the next card
 * slides into place (and the dots drop one). The last card closes the whole group's height instead, so the page below
 * glides up. The page control hides when only one card is left, like iOS's.
 */
export function CardCarousel({ cards, label, onDismiss, className }: { cards: PromoCardContent[]; label: string; /** Told once a card has finished leaving. */ onDismiss?: (id: string) => void; /** Spacing above it goes here (padding), so it collapses with the group when the last card goes. */ className?: string }) {
  const [gone, setGone] = useResetState<string[]>(() => [])
  const [leaving, setLeaving] = useState<string | null>(null)
  const [page, setPage] = useState(0)
  const carousel = useRef<BlossomCarouselHandle>(null)
  const visible = cards.filter((c) => !gone.includes(c.id))
  const current = Math.min(page, Math.max(visible.length - 1, 0))

  const finish = (id: string) => {
    setGone((g) => [...g, id])
    setLeaving(null)
    onDismiss?.(id)
  }
  const goTo = (i: number) => {
    const el = carousel.current?.element
    const slide = el?.querySelector<HTMLElement>("[data-blossom-slide]")
    if (el && slide) el.scrollTo({ left: i * (slide.offsetWidth + GAP), behavior: "smooth" })
  }

  return (
    <AnimatePresence initial={false}>
      {visible.length > 0 && (
        <motion.div
          key="group"
          exit={{ height: 0, opacity: 0, transition: { duration: DURATION.normal, ease: EASE.easeInOut } }}
          className={cn("flex flex-col", className)}
        >
          {/* No shadows on these cards, so no room is needed for them. */}
          <Carousel ref={carousel} label={label} paging gap={GAP} shadowRoom={{ top: 0, bottom: 0 }} onPageChange={setPage}>
            {visible.map((c) => (
              <Slide
                key={c.id}
                card={c}
                leaving={leaving === c.id}
                // The last card closes the group instead of its own slot.
                collapse={visible.length > 1}
                onDismiss={() => setLeaving(c.id)}
                onGone={() => finish(c.id)}
              />
            ))}
          </Carousel>
          <AnimatePresence initial={false}>
            {visible.length > 1 && (
              <motion.div
                key="dots"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 28, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: DURATION.normal, ease: EASE.easeInOut }}
                className="overflow-hidden"
              >
                <PageControl count={visible.length} current={current} onSelect={goTo} />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Slide({ card, leaving, collapse, onDismiss, onGone }: { card: PromoCardContent; leaving: boolean; collapse: boolean; onDismiss: () => void; onGone: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!leaving) return
    const inner = ref.current
    const slide = inner?.parentElement
    if (!inner || !slide) return
    if (!collapse) {
      // The group collapses once this card has faded.
      const t = window.setTimeout(onGone, DURATION.fast * 1000)
      return () => window.clearTimeout(t)
    }
    // Pin the card's width so its text doesn't reflow (and grow the row) while the slot narrows, then close the slot
    // and its gap. The slot is Carousel's wrapper, so it's animated directly.
    inner.style.width = `${inner.offsetWidth}px`
    slide.style.overflow = "hidden"
    const controls = animate(slide, { width: [slide.offsetWidth, 0], marginRight: [0, -GAP] }, { duration: DURATION.normal, ease: EASE.easeInOut, delay: 0.05 })
    controls.then(onGone)
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leaving])
  return (
    <motion.div
      ref={ref}
      className="h-full origin-top-right"
      initial={false}
      animate={leaving ? { opacity: 0, transform: "scale(0.96)", filter: "blur(2px)" } : { opacity: 1, transform: "scale(1)", filter: "blur(0px)" }}
      transition={{ duration: DURATION.fast, ease: EASE.apple }}
    >
      <PromoCard card={card} onDismiss={onDismiss} />
    </motion.div>
  )
}

/**
 * iOS page control (Figma's, inside 400:35332): 8pt dots 8pt apart on an ultrathin pill, 24pt tall in a 28pt row. The
 * current dot is the vibrant primary label, the rest vibrant tertiary. Each dot jumps to its page; its tap area
 * reaches past the 8pt dot.
 */
function PageControl({ count, current, onSelect }: { count: number; current: number; onSelect: (i: number) => void }) {
  return (
    <div className="flex h-7 items-center justify-center">
      {/* The pill isn't clipped, so the dots' tap areas can reach past it. */}
      <div className="relative flex h-6 items-center gap-2 px-3 py-2">
        <span aria-hidden className="absolute inset-0 rounded-[50px] bg-white/[0.07] backdrop-blur-[50px]" />
        <span aria-hidden className="absolute inset-0 rounded-[50px] bg-white/[0.03] mix-blend-color-dodge" />
        {Array.from({ length: count }, (_, i) => (
          <button
            key={i}
            onClick={() => onSelect(i)}
            aria-label={`Page ${i + 1} of ${count}`}
            aria-current={i === current ? "page" : undefined}
            className="relative size-2 rounded-full transition-colors duration-200 ease-out [mix-blend-mode:var(--ios-dot-blend)] before:absolute before:-inset-x-1 before:-inset-y-[18px]"
            style={{ backgroundColor: i === current ? "var(--ios-dot-active)" : "var(--ios-dot)" }}
          />
        ))}
      </div>
    </div>
  )
}
