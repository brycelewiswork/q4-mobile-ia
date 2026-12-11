import { Card, GroupLabel } from "@/components/ios/list"
import { VitalsChart } from "@/components/ios/TeamHealthCard"
import { SIGNAL_ICON as ICON } from "@/components/ios/teamHealthIcons"
import type { Location } from "@/data/locations"
import { BAND, BAND_HI, BAND_LO, IN_RANGE, OUT_OF_RANGE, headline, outliers, placeOf, side, teamSignals, usual, type TeamSignal } from "@/data/teamHealth"
import { cn } from "@/lib/utils"


/** One signal's usual range laid flat: the band in the middle, and this week's dot inside it or past either end. */
function RangeBar({ s }: { s: TeamSignal }) {
  const at = placeOf(s)
  return (
    <span aria-hidden className="relative block h-3">
      <span className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 rounded-full bg-(--db-fill-tertiary)" />
      <span className="absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full" style={{ left: `${BAND_LO * 100}%`, right: `${(1 - BAND_HI) * 100}%`, backgroundColor: BAND }} />
      <span
        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${at * 100}%`, backgroundColor: side(s) ? OUT_OF_RANGE : IN_RANGE, boxShadow: "0 0 0 2px var(--db-bg-grouped-secondary)" }}
      />
    </span>
  )
}

function SignalRow({ s, first }: { s: TeamSignal; first: boolean }) {
  const Icon = ICON[s.id]
  const where = side(s)
  return (
    <div className={cn("flex gap-3 px-4 py-3", !first && "border-t border-(--db-divider-non-opaque)")}>
      <Icon size={22} stroke={1.75} className="mt-px shrink-0 text-(--db-label-secondary)" />
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="type-body-large text-(--db-label-vibrant-primary)">{s.label}</span>
          <span className="type-body-large-emphasized tabular-nums text-(--db-label-vibrant-primary)">{s.format(s.value)}</span>
        </div>
        <RangeBar s={s} />
        <div className="flex justify-between gap-3 type-body-small">
          <span className="text-(--db-label-secondary)">{usual(s)}</span>
          {where && <span className="text-(--ios-bad-ink)">{where === "above" ? "Above usual" : "Below usual"}</span>}
        </div>
      </div>
    </div>
  )
}

/**
 * Team Health in full: the Vitals chart large, with each column's icon under it, then every signal with its usual range,
 * the outliers first.
 */
export function TeamHealthPage({ loc }: { loc: Location }) {
  const signals = teamSignals(loc)
  const out = outliers(signals)
  const typical = signals.filter((s) => !side(s))
  return (
    <div className="flex flex-col gap-4 pb-10 pt-2 tracking-[-0.43px]">
      <Card className="flex flex-col gap-5 p-4">
        <div className="flex flex-col items-start gap-1">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">This Week So Far</span>
          <span className="type-display-small text-(--db-label-vibrant-primary)">{headline(signals)}</span>
        </div>
        <VitalsChart signals={signals} dot={11} ring={3.5} icon={20} gap={12} className="h-44 w-full" />
      </Card>

      {out.length > 0 && (
        <section>
          <GroupLabel>Outside Usual Range</GroupLabel>
          <Card className="overflow-hidden">
            {out.map((s, i) => (
              <SignalRow key={s.id} s={s} first={i === 0} />
            ))}
          </Card>
        </section>
      )}

      <section>
        <GroupLabel>Typical</GroupLabel>
        <Card className="overflow-hidden">
          {typical.map((s, i) => (
            <SignalRow key={s.id} s={s} first={i === 0} />
          ))}
        </Card>
        <p className="px-4 pt-2 type-body-small text-(--db-label-secondary)">
          Usual ranges come from this location&rsquo;s last 8 weeks, or from similar businesses until it has that much history.
          Team Health looks at the team as a whole, never at one person.
        </p>
      </section>
    </div>
  )
}
