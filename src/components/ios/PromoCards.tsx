import { AnimatePresence, motion } from "motion/react"
import { PromoCard } from "@/components/ios/PromoCard"
import { DURATION, EASE } from "@/lib/motion"
import { usePromoCardsStore } from "@/store/usePromoCardsStore"

/** Example content per persona (the Figma card, 402:38170, is a template). Card ids pick from the list in order. */
type Promo = { title: string; text: string; action: string; dismissible: boolean }
const PROMOS: Record<"employee" | "manager" | "multi", Promo[]> = {
  // Sign your W-4 (from the old banner carousel, src/data/banners.ts) can't be dismissed: only the stepper removes it.
  employee: [
    { title: "Sign your W-4", text: "Your manager needs it before your first paycheck.", action: "Sign now", dismissible: false },
    { title: "Set up direct deposit", text: "Get paid straight to your bank account.", action: "Set up", dismissible: true },
    { title: "Turn on notifications", text: "Hear about shift trades and covers the moment they happen.", action: "Turn on", dismissible: true },
  ],
  manager: [
    { title: "Set up payroll", text: "Run your first payroll in a few minutes.", action: "Get started", dismissible: true },
    { title: "Collect availability", text: "Schedules fill faster when everyone's availability is in.", action: "Ask your team", dismissible: true },
  ],
  multi: [
    { title: "Add your other locations", text: "See every location's schedule, hours and sales in one place.", action: "Add location", dismissible: true },
    { title: "Set up payroll", text: "Run payroll for all your locations at once.", action: "Get started", dismissible: true },
  ],
}

/**
 * Dismissible cards stacked above Home's title (each a `PromoCard`, Figma 402:38170). Cards open and close their
 * height, so the title below slides instead of jumping. Reduced motion keeps only the fade and height (the root strips
 * transforms).
 */
export function PromoCards({ persona = "manager" }: { persona?: keyof typeof PROMOS }) {
  const cards = usePromoCardsStore((s) => s.cards)
  const dismiss = usePromoCardsStore((s) => s.dismiss)
  return (
    <div className="flex flex-col">
      <AnimatePresence initial={false}>
        {cards.map((id) => {
          const list = PROMOS[persona]
          const p = list[id % list.length]
          return (
            // Two beats on dismiss: the card fades and settles toward its X (fast, so the tap feels answered), then the
            // space it leaves closes and the title glides up. Adding a card plays the same thing in reverse.
            <motion.div
              key={id}
              initial={{ height: 0 }}
              animate={{ height: "auto", transition: { duration: DURATION.normal, ease: EASE.easeInOut } }}
              exit={{ height: 0, transition: { duration: DURATION.normal, ease: EASE.easeInOut, delay: 0.05 } }}
              className="overflow-hidden"
            >
              {/* Bottom padding inside the animated box, so the gap closes along with the card. */}
              <motion.div
                className="origin-top-right pb-3"
                initial={{ opacity: 0, transform: "scale(0.96)", filter: "blur(2px)" }}
                animate={{ opacity: 1, transform: "scale(1)", filter: "blur(0px)", transition: { duration: DURATION.fast, ease: EASE.apple, delay: 0.08 } }}
                exit={{ opacity: 0, transform: "scale(0.96)", filter: "blur(2px)", transition: { duration: DURATION.fast, ease: EASE.apple } }}
              >
                <PromoCard card={{ id: String(id), ...p }} onDismiss={p.dismissible ? () => dismiss(id) : undefined} />
              </motion.div>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
