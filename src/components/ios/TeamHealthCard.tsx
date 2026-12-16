import { DataCard, Figure } from "@/components/ios/DataCard"
import type { Location } from "@/data/locations"
import { BAND, BAND_HI, BAND_OUTER, BAND_LO, IN_RANGE, OUT_OF_RANGE, headline, outliers, placeOf, side, teamSignals, teamSummary, usual, type TeamSignal } from "@/data/teamHealth"
import { SIGNAL_ICON, SIGNAL_ICON_FILLED } from "@/components/ios/teamHealthIcons"
import { cn } from "@/lib/utils"

/** One-word names for under the chart's icons, short enough for one line in a column a fifth of the card wide. */
const SHORT_NAME: Record<TeamSignal["id"], string> = { callouts: "Call-outs", late: "Late", swaps: "Changes", overtime: "Overtime", tone: "Tone" }

/**
 * The Vitals chart (after Apple Watch's): one column per signal, a tinted band for the usual range between fainter zones for above and below it, and a dot for this
 * week. A dot inside the band is typical; one above or below it is an outlier. Each column has its signal's icon
 * underneath. Sized by its parent; `dot` is the dot's diameter, `ring` its outline and `icon` the icon's size.
 */
export function VitalsChart({ signals, dot = 7, ring = 2.5, icon = 14, gap = 4, names, className }: { signals: TeamSignal[]; dot?: number; ring?: number; icon?: number; gap?: number; /** Each signal's name under its icon, which on its own isn't enough to read the chart. */ names?: boolean; className?: string }) {
  // Small icons are filled and all label tertiary; at full size they're outlines, and an outlier's is tinted.
  const small = icon < 18
  return (
    <div aria-hidden className={cn("flex flex-col", className)} style={{ gap }}>
      <div className="relative min-h-0 flex-1">
        {/* High, usual and low zones, top to bottom, with a 2px gap between each, taken from the usual zone so the outer two keep their full share. */}
        <span className="absolute inset-x-0 top-0 rounded-[4px]" style={{ bottom: `${BAND_HI * 100}%`, backgroundColor: BAND_OUTER }} />
        <span className="absolute inset-x-0 rounded-[4px]" style={{ top: `calc(${(1 - BAND_HI) * 100}% + 2px)`, bottom: `calc(${BAND_LO * 100}% + 2px)`, backgroundColor: BAND }} />
        <span className="absolute inset-x-0 bottom-0 rounded-[4px]" style={{ top: `${(1 - BAND_LO) * 100}%`, backgroundColor: BAND_OUTER }} />
        {signals.map((s, i) => {
          const color = side(s) ? OUT_OF_RANGE : IN_RANGE
          return (
            <span
              key={s.id}
              className="absolute rounded-full"
              style={{
                width: dot,
                height: dot,
                left: `calc(${((i + 0.5) / signals.length) * 100}% - ${dot / 2}px)`,
                top: `calc(${(1 - placeOf(s)) * 100}% - ${dot / 2}px)`,
                backgroundColor: color,
                // A ring in the card color keeps a dot crisp where it crosses a zone's edge, and a faint shadow in the
                // dot's own color lifts it off the band.
                boxShadow: `0 0 0 ${ring}px var(--db-bg-grouped-secondary), 0 1px ${ring + 3}px color-mix(in srgb, ${color} 30%, transparent)`,
              }}
            />
          )
        })}
      </div>
      <div className="flex shrink-0">
        {signals.map((s) => {
          const Icon = small ? SIGNAL_ICON_FILLED[s.id] : SIGNAL_ICON[s.id]
          return (
            <span key={s.id} className="flex flex-1 flex-col items-center gap-1">
              <Icon size={icon} stroke={1.75} aria-hidden className={small ? "text-(--db-label-tertiary)" : side(s) ? "text-(--ios-bad-ink)" : "text-(--db-label-secondary)"} />
              {names && <span className="whitespace-nowrap text-center type-label-small text-(--db-label-secondary)">{SHORT_NAME[s.id]}</span>}
            </span>
          )
        })}
      </div>
    </div>
  )
}

const note = "type-body-small text-(--db-label-secondary)"

/**
 * Home's Team Health card, on the data card template: how the team is doing as a group this week, from signals
 * Homebase already has (call-outs, late clock-ins, shift changes, overtime, message tone). The
 * headline counts the outliers, and the row names the two that matter most. Tapping it opens the full page.
 */
export function TeamHealthCard({ loc, onOpen }: { loc: Location; onOpen?: () => void }) {
  const signals = teamSignals(loc)
  const out = outliers(signals)
  // The outliers first; with fewer than two, the signals closest to the edge of their range fill the row.
  const edge = (s: TeamSignal) => Math.abs(placeOf(s) - 0.5)
  const shown = [...out, ...signals.filter((s) => !side(s)).sort((a, b) => edge(b) - edge(a))].slice(0, 2)
  return (
    <DataCard
      anno="team"
      title="Team Health"
      onOpen={onOpen}
      chart={<VitalsChart signals={signals} dot={9} names className="h-[132px] w-full" />}
      chartSize={{ w: 130, h: 132 }}
      wide
      headline={
        <span className="mt-0.5 flex flex-col items-start">
          <span className="type-body-small-emphasized text-(--db-label-secondary)">This week</span>
          <span className="type-headline-small text-(--db-label-vibrant-primary)"><Figure>{headline(signals)}</Figure></span>
        </span>
      }
      stats={shown.map((s) => ({ label: s.label, value: s.format(s.value), sub: <span className={note}>{usual(s)}</span> }))}
      summary={teamSummary(loc, signals)}
    />
  )
}
