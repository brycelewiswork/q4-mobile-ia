import { IconArrowBackUp, IconArrowsShuffle, IconChevronRight, IconMinus, IconPlus } from "@tabler/icons-react"
import { motion } from "motion/react"
import { Switch } from "@/components/ios/list"
import { IosGlass } from "@/components/ios/IosGlass"
import { MAX_PROMO_CARDS, usePromoCardsStore } from "@/store/usePromoCardsStore"
import { useGetMoreStore } from "@/store/useGetMoreStore"
import { useAssistantStore } from "@/store/useAssistantStore"
import { useHeaderRemixStore } from "@/store/useHeaderRemixStore"
import { useResetStore } from "@/store/useResetStore"
import { HERO_CHARTS, HERO_RANGES, useHeroChartStore } from "@/store/useHeroChartStore"
import { TREND_MODES, useTrendStore } from "@/store/useTrendStore"
import { HEADER_REMIXES, type HeaderPersona } from "@/data/headerRemix"
import { DURATION, EASE } from "@/lib/motion"

/** How the Remix control names whose heading is on screen. */
const PERSONA_LABEL: Record<HeaderPersona, string> = { employee: "Employee", manager: "Manager", multi: "Multi-location" }

const ROW = "flex h-11 items-center justify-between gap-6 pl-3"
const LABEL = "text-[15px] font-medium tracking-[-0.23px] text-[#2c2935] dark:text-neutral-100"
const STEP =
  "flex size-11 items-center justify-center rounded-full text-[#2c2935] transition-transform duration-150 active:scale-[0.92] active:bg-black/5 disabled:opacity-30 dark:text-neutral-100 dark:active:bg-white/10"

/**
 * Beside the phone, on the web page: the prototype-only switches, grouped in one glass panel so reviewers can see how
 * Home behaves. Cards adds and removes the dismissible cards above Home's title; Get more shows or hides the
 * Get more from Homebase section at the bottom of every home; Remix heading steps Home's title and subtitle through other versions the persona on screen might see. Reset brings back
 * everything dismissed, decided or done, in place (see useResetStore).
 */
export function StageSideControls() {
  const count = usePromoCardsStore((s) => s.cards.length)
  const add = usePromoCardsStore((s) => s.add)
  const removeLast = usePromoCardsStore((s) => s.removeLast)
  const getMore = useGetMoreStore((s) => s.on)
  const toggleGetMore = useGetMoreStore((s) => s.toggle)
  const persona = useHeaderRemixStore((s) => s.active)
  const turn = useHeaderRemixStore((s) => (s.active ? s.index[s.active] : 0))
  const remix = useHeaderRemixStore((s) => s.remix)
  const reset = useResetStore((s) => s.reset)
  const assistant = useAssistantStore((s) => s.on)
  const toggleAssistant = useAssistantStore((s) => s.toggle)
  const trend = useTrendStore((s) => s.mode)
  const nextTrend = useTrendStore((s) => s.next)
  const hero = useHeroChartStore((s) => s.mode)
  const nextHero = useHeroChartStore((s) => s.next)
  const range = useHeroChartStore((s) => s.range)
  const nextRange = useHeroChartStore((s) => s.nextRange)
  const total = persona ? HEADER_REMIXES[persona].length + 1 : 0
  const spot = total ? (turn % total) + 1 : 0
  return (
    <IosGlass size="small" radius={22} className="flex w-[240px] flex-col p-1.5">
      <div role="group" aria-label="Example cards" className={ROW}>
        <span className={LABEL}>Cards</span>
        <div className="flex items-center">
          <button onClick={removeLast} disabled={count === 0} aria-label="Remove a card" className={STEP}>
            <IconMinus size={18} stroke={2} />
          </button>
          <span aria-live="polite" className="w-4 text-center text-[15px] font-semibold tabular-nums text-[#2c2935] dark:text-neutral-100">
            {count}
          </span>
          <button onClick={add} disabled={count >= MAX_PROMO_CARDS} aria-label="Add a card" className={STEP}>
            <IconPlus size={18} stroke={2} />
          </button>
        </div>
      </div>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      <label className={`${ROW} pr-2`}>
        <span className={LABEL}>Get more</span>
        <Switch checked={getMore} onChange={toggleGetMore} label="Get more from Homebase" />
      </label>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      <div className={ROW}>
        <span className="flex flex-col">
          <span className={LABEL}>Remix heading</span>
          <span className="text-[12px] text-[#2c2935]/60 dark:text-neutral-100/60">{persona ? `${PERSONA_LABEL[persona]} · ${spot} of ${total}` : "Not on Home"}</span>
        </span>
        <button onClick={remix} disabled={!persona} aria-label="Remix heading" className={STEP}>
          <motion.span className="flex" animate={{ rotate: turn * 180 }} transition={{ duration: DURATION.slow, ease: EASE.apple }}>
            <IconArrowsShuffle size={18} stroke={2} />
          </motion.span>
        </button>
      </div>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      {/* How the data widgets show this week against last: steps through the options being explored. */}
      <div className={ROW}>
        <span className="flex flex-col">
          <span className={LABEL}>Week over week</span>
          <span className="text-[12px] text-[#2c2935]/60 dark:text-neutral-100/60">{TREND_MODES.find((m) => m.id === trend)!.label}</span>
        </span>
        <button onClick={nextTrend} aria-label="Next week-over-week option" className={STEP}>
          <IconChevronRight size={18} stroke={2} />
        </button>
      </div>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      {/* What span the home's sales-versus-labor chart covers. */}
      <div className={ROW}>
        <span className="flex flex-col">
          <span className={LABEL}>Sales and labor span</span>
          <span className="text-[12px] text-[#2c2935]/60 dark:text-neutral-100/60">{HERO_RANGES.find((m) => m.id === range)!.label}</span>
        </span>
        <button onClick={nextRange} aria-label="Switch sales and labor span" className={STEP}>
          <IconChevronRight size={18} stroke={2} />
        </button>
      </div>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      {/* Which way the home's sales-versus-labor chart is drawn. */}
      <div className={ROW}>
        <span className="flex flex-col">
          <span className={LABEL}>Sales and labor</span>
          <span className="text-[12px] text-[#2c2935]/60 dark:text-neutral-100/60">{HERO_CHARTS.find((m) => m.id === hero)!.label}</span>
        </span>
        <button onClick={nextHero} aria-label="Next sales and labor chart" className={STEP}>
          <IconChevronRight size={18} stroke={2} />
        </button>
      </div>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      <button onClick={reset} className={`${ROW} w-full pr-2 text-left active:opacity-60`}>
        <span className={LABEL}>Reset</span>
        <span className="flex size-11 items-center justify-center text-[#2c2935] dark:text-neutral-100">
          <IconArrowBackUp size={18} stroke={2} />
        </span>
      </button>
      <div className="mx-3 h-px bg-black/[0.06] dark:bg-white/10" />
      {/* Off is today's product for managers: real notifications only, no Assistant items, ideas or Ask field. */}
      <label className={`${ROW} pr-2`}>
        <span className={LABEL}>Assistant</span>
        <Switch checked={assistant} onChange={toggleAssistant} label="Assistant" />
      </label>
    </IosGlass>
  )
}
