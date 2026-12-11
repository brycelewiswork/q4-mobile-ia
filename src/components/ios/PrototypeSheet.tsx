import type { ReactNode } from "react"
import { useMotionValue } from "motion/react"
import { IconArrowBackUp, IconArrowsShuffle, IconCircleHalf2, IconMinus, IconMoon, IconPlus, IconSun } from "@tabler/icons-react"
import { HalfSheet } from "@/components/ios/HalfSheet"
import { Card, Switch } from "@/components/ios/list"
import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { LOCATIONS } from "@/data/locations"
import { HEADER_REMIXES } from "@/data/headerRemix"
import { useAssistantStore } from "@/store/useAssistantStore"
import { useGetMoreStore } from "@/store/useGetMoreStore"
import { useHeaderRemixStore } from "@/store/useHeaderRemixStore"
import { useHomeStyleStore } from "@/store/useHomeStyleStore"
import { useLocationStore } from "@/store/useLocationStore"
import { MAX_PROMO_CARDS, usePromoCardsStore } from "@/store/usePromoCardsStore"
import { useResetStore } from "@/store/useResetStore"
import { USER_TYPES, canSwitchLocation, useUserTypeStore } from "@/store/useUserTypeStore"
import { useThemeChoice } from "@/lib/theme"
import { cn } from "@/lib/utils"

/** The name sits level with the close button (16 down, 44 tall): 25pt lines start at 26. */
const TOP = 26

/**
 * The prototype's own switches, inside the app, from More: everything that sits outside the phone on the desktop
 * stage (who is looking, light or dark, and the side panel), for someone viewing it on a phone with no stage around it.
 */
export function PrototypeSheet({ onClosed }: { onClosed: () => void }) {
  const p = useMotionValue(0)
  const type = useUserTypeStore((s) => s.type)
  const setType = useUserTypeStore((s) => s.setType)
  const setLocation = useLocationStore((s) => s.setLocation)
  const [theme, setTheme] = useThemeChoice()
  const count = usePromoCardsStore((s) => s.cards.length)
  const add = usePromoCardsStore((s) => s.add)
  const removeLast = usePromoCardsStore((s) => s.removeLast)
  const getMore = useGetMoreStore((s) => s.on)
  const toggleGetMore = useGetMoreStore((s) => s.toggle)
  const persona = useHeaderRemixStore((s) => s.active)
  const turn = useHeaderRemixStore((s) => (s.active ? s.index[s.active] : 0))
  const remix = useHeaderRemixStore((s) => s.remix)
  const inboxTop = useHomeStyleStore((s) => s.inboxTop)
  const toggleInboxTop = useHomeStyleStore((s) => s.toggle)
  const assistant = useAssistantStore((s) => s.on)
  const toggleAssistant = useAssistantStore((s) => s.toggle)
  const reset = useResetStore((s) => s.reset)
  const total = persona ? HEADER_REMIXES[persona].length + 1 : 0
  return (
    <HalfSheet progress={p} variant="slide" glass title="Prototype" hideTitle collapsed={null} onClosed={onClosed}>
      <div className="absolute inset-0 overflow-y-auto px-4 pb-11 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" style={{ paddingTop: TOP, touchAction: "pan-y" }}>
        <h2 className="px-1 pr-14 type-title-large text-(--db-label-vibrant-primary)">Prototype</h2>
        <div className="mt-6 flex flex-col gap-2">
          <p className="px-1 type-body-medium text-(--db-label-secondary)">Viewing as</p>
          <SegmentedControl
            className="w-full"
            value={type}
            onChange={(t) => {
              setType(t)
              // A single-location owner/manager is pinned to their location, as on the stage.
              if (!canSwitchLocation(t)) setLocation(LOCATIONS[0].id)
            }}
            options={USER_TYPES.map((t) => ({ ...t, label: <span className="whitespace-nowrap">{t.label}</span> }))}
          />
        </div>
        <div className="mt-5 flex flex-col gap-2">
          <p className="px-1 type-body-medium text-(--db-label-secondary)">Appearance</p>
          <SegmentedControl
            className="w-full"
            value={theme}
            onChange={setTheme}
            options={[
              { id: "system", label: <span className="flex items-center gap-1.5"><IconCircleHalf2 size={18} stroke={1.75} />Automatic</span> },
              { id: "light", label: <span className="flex items-center gap-1.5"><IconSun size={18} stroke={1.75} />Light</span> },
              { id: "dark", label: <span className="flex items-center gap-1.5"><IconMoon size={18} stroke={1.75} />Dark</span> },
            ]}
          />
        </div>
        <Card className="mt-6 overflow-hidden">
          <Row label="Cards">
            <span className="-mr-2 flex items-center">
              <Step label="Remove a card" disabled={count === 0} onClick={removeLast}>
                <IconMinus size={18} stroke={2} />
              </Step>
              <span aria-live="polite" className="w-5 text-center type-body-large-emphasized tabular-nums text-(--db-label-vibrant-primary)">{count}</span>
              <Step label="Add a card" disabled={count >= MAX_PROMO_CARDS} onClick={add}>
                <IconPlus size={18} stroke={2} />
              </Step>
            </span>
          </Row>
          <Row label="Get more" divider>
            <Switch checked={getMore} onChange={toggleGetMore} label="Get more from Homebase" />
          </Row>
          <Row label="Inbox on top" divider>
            <Switch checked={inboxTop} onChange={toggleInboxTop} label="Inbox on top" />
          </Row>
          <Row label="Assistant" divider>
            <Switch checked={assistant} onChange={toggleAssistant} label="Assistant" />
          </Row>
          <Row label="Remix heading" sub={persona ? `${(turn % total) + 1} of ${total}` : "Open Home first"} divider>
            <Step label="Remix heading" disabled={!persona} onClick={remix}>
              <IconArrowsShuffle size={18} stroke={2} />
            </Step>
          </Row>
          <Row label="Reset" sub="Brings back anything dismissed or done" divider>
            <Step label="Reset" onClick={reset}>
              <IconArrowBackUp size={18} stroke={2} />
            </Step>
          </Row>
        </Card>
      </div>
    </HalfSheet>
  )
}

function Row({ label, sub, divider, children }: { label: string; sub?: string; divider?: boolean; children: ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-center pl-4 pr-4">
      <div className={cn("flex min-h-[52px] flex-1 items-center justify-between gap-3 py-1", divider && "border-t border-(--db-divider-non-opaque)")}>
        <span className="flex min-w-0 flex-col">
          <span className="type-body-large text-(--db-label-vibrant-primary)">{label}</span>
          {sub && <span className="type-body-small text-(--db-label-secondary)">{sub}</span>}
        </span>
        {children}
      </div>
    </div>
  )
}

function Step({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex size-11 items-center justify-center rounded-full text-(--db-label-vibrant-primary) active:bg-(--db-fill-primary) disabled:opacity-30"
    >
      {children}
    </button>
  )
}
