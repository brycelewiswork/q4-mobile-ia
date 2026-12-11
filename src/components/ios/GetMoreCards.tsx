import type { ComponentType } from "react"
import { useResetState } from "@/store/useResetStore"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  IconArrowsExchange,
  IconBellRingingFilled,
  IconBriefcaseFilled,
  IconCashRegister,
  IconCashBanknoteFilled,
  IconCoinFilled,
  IconCurrencyDollar,
  IconX,
} from "@tabler/icons-react"
import { Card, HomeSectionTitle } from "@/components/ios/list"
import { Squircle } from "@/components/squircle"
import { WireList } from "@/components/wire/Wire"
import type { GetMoreItem } from "@/data/getMore"
import { DURATION, EASE } from "@/lib/motion"

type Tile = "cyan" | "purple" | "green"

/** Each feature's tile, in the Updates stack's gradient tiles so the two read as one family. */
const ICONS: Record<string, { tile: Tile; Icon: ComponentType<{ size?: number; stroke?: number }> }> = {
  pos: { tile: "green", Icon: IconCashRegister },
  payroll: { tile: "cyan", Icon: IconCurrencyDollar },
  hiring: { tile: "green", Icon: IconBriefcaseFilled },
  tips: { tile: "purple", Icon: IconCoinFilled },
  "cash-out": { tile: "cyan", Icon: IconCashBanknoteFilled },
  reminders: { tile: "purple", Icon: IconBellRingingFilled },
  trades: { tile: "green", Icon: IconArrowsExchange },
}

/** The card's visual, standing where the template's illustration sits: a large gradient tile over the text. */
function FeatureTile({ id }: { id: string }) {
  const { tile, Icon } = ICONS[id] ?? ICONS.payroll
  return (
    <Squircle
      cornerRadius={18}
      aria-hidden
      className="mb-2 flex size-16 shrink-0 items-center justify-center rounded-[18px] text-white"
      style={{ backgroundImage: `linear-gradient(163.82deg, var(--ios-tile-${tile}-from) 7.94%, var(--ios-tile-${tile}-to) 91.98%)` }}
    >
      <Icon size={34} stroke={2} />
    </Squircle>
  )
}

/**
 * Get more from Homebase: one card per feature this business isn't using, laid out like Figma Mobile-Mockups 137:5012
 * (a large icon tile over the title and detail, no action button) with a close button at the top right. A dismissed card closes its height so the page never jumps; when
 * the last one goes, the section title goes with it. Dismissals aren't saved: they come back when the section is
 * switched off and on again.
 */
export function GetMoreCards({ items, wire }: { items: GetMoreItem[]; wire: boolean }) {
  const [gone, setGone] = useResetState<string[]>(() => [])
  const reduced = useReducedMotion()
  const shown = items.filter((i) => !gone.includes(i.id))
  const collapse = reduced
    ? { duration: 0 }
    : { height: { duration: DURATION.normal, ease: EASE.easeInOut }, opacity: { duration: DURATION.fast, ease: EASE.apple } }
  return (
    <AnimatePresence initial={false}>
      {shown.length > 0 && (
        <motion.section key="get-more" className="overflow-hidden" exit={{ height: 0, opacity: 0 }} transition={collapse}>
          <HomeSectionTitle>Get more from Homebase</HomeSectionTitle>
          {wire ? (
            <WireList rows={3} avatar={false} trailing />
          ) : (
            <div className="-mb-2">
              <AnimatePresence initial={false}>
                {shown.map((item) => (
                  // The 8pt gap is padding inside each card's wrapper, so it closes with the card.
                  <motion.div key={item.id} className="overflow-hidden pb-2" exit={{ height: 0, opacity: 0 }} transition={collapse}>
                    {/* Figma Mobile-Mockups 137:5012: visual on top, then title and detail, stacked on a 4pt gap. No action button. */}
                    <Card className="relative flex flex-col items-start gap-1 p-4">
                      <FeatureTile id={item.id} />
                      <p className="pr-7 text-[19px] font-[650] leading-[22px] tracking-[-0.8px] text-(--ios-content-primary)">{item.title}</p>
                      <p className="text-[16px] font-medium leading-[22px] tracking-[-0.43px] text-[#928fa0]">{item.detail}</p>
                      <button
                        aria-label={`Dismiss ${item.title}`}
                        onClick={() => setGone((g) => [...g, item.id])}
                        className="absolute right-1.5 top-1.5 flex size-11 items-center justify-center active:opacity-60"
                      >
                        <span className="flex size-7 items-center justify-center rounded-full bg-(--ios-fill) text-(--ios-label-secondary)">
                          <IconX size={16} stroke={2.5} />
                        </span>
                      </button>
                    </Card>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </motion.section>
      )}
    </AnimatePresence>
  )
}
