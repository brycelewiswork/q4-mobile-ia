import { cn } from "@/lib/utils"
import type { ReactNode } from "react"
import { Card } from "@/components/ios/list"
import { Bar } from "@/components/wire/Wire"
import { useStructure } from "@/store/useViewStore"

/** One figure in a data card's row: a label above, the value, and a sublabel under it (faces, a status pill, a note). */
export type DataStat = { label: string; value: ReactNode; sub?: ReactNode; /** Beside the value instead of under it (Schedule's faces), so the row stays one line shorter. */ aside?: ReactNode; /** Needs attention: the label and value turn red. Only while it does (a late count above zero), so red always means act. */ alert?: boolean; /** A small button beside the value that acts on it (remind who's late). Tappable on its own, above the card's tap. */ action?: ReactNode; /** The whole figure is a button of its own, above the card's tap (Late opens its Inbox item). */ onTap?: () => void }

/** The figures row and the hairline above it are hidden for now; flip to bring them back. */
const SHOW_STATS = false

/**
 * The home data card, first drawn for Schedule (Figma 412:48115) and the template for every card like it:
 * - The title at the top left, 16pt from the card's edges like every Home card's title.
 * - Under the title, one sentence on what the numbers mean, then a row with optionally the headline: the bare figure the chart draws (as Apple Health's cards do). No labels or pills; the summary interprets.
 * - A small chart at the top right, padded on its own so the title never moves.
 * - A hairline, then two or three figures in a row, each label over value over sublabel.
 * The whole card is one button that opens its full page. A figure's `action` sits above it and takes its own taps.
 */
export function DataCard({
  title,
  onOpen,
  chart,
  chartSize = { w: 101, h: 65 },
  stats,
  summary,
  anno,
  headline,
  wide,
  showStats = SHOW_STATS,
}: {
  title: string
  /** The main figure, under the title and beside the chart. */
  headline?: ReactNode
  onOpen?: () => void
  /** The mini chart, about 101×65pt. */
  chart: ReactNode
  /** The chart's placeholder size in the structure view. */
  chartSize?: { w: number; h: number }
  /** The figures row. Empty leaves it out (a location page whose header already shows them). */
  stats: DataStat[]
  summary: ReactNode
  /** A data-anno hook for the annotation layer. */
  anno?: string
  /** The chart spans the card's full width, under the headline, instead of sitting beside it. */
  wide?: boolean
  /** Show the figures row, which Home keeps hidden: the full pages bring it back. */
  showStats?: boolean
}) {
  const wire = useStructure()
  return (
    <div data-anno={anno}>
      <Card className="relative px-4 pb-4 pt-3 tracking-[-0.43px]">
        {/* The card's tap target sits behind the content, so a figure's action can take its own taps (a button can't
            hold a button). Pressing it dims the content, as the whole-card button did. */}
        {onOpen && <button type="button" onClick={onOpen} aria-label={`Open ${title.toLowerCase()}`} className="peer absolute inset-0" />}
        <div className="pointer-events-none relative flex w-full flex-col gap-3 text-left transition-opacity duration-150 ease-out peer-active:opacity-70">
          <div className="flex w-full flex-col items-start">
            <p className="card-title flex items-center type-title-medium text-(--db-label-secondary)">
              {title}
            </p>
            {/* The sentence that says what the numbers mean sits right under the title, full width. */}
            {wire ? <Bar w="85%" h={10} className="mt-1.5" /> : <p className="mt-0.5 type-body-large-emphasized text-(--ios-label)">{summary}</p>}
          </div>
          <div className="h-px w-full bg-(--db-divider-non-opaque)" />
          {/* Then the headline figure and its chart. */}
          {wide ? (
            <div className="flex w-full flex-col items-start gap-3">
              {headline && (wire ? <Bar w={72} h={24} /> : headline)}
              <div className="w-full">{wire ? <Bar w="100%" h={chartSize.h} /> : chart}</div>
            </div>
          ) : (
            <div className="flex w-full items-start justify-between gap-3">
              <div className="flex min-w-0 flex-col items-start">
                {headline && (wire ? <Bar w={72} h={24} className="mt-1" /> : headline)}
              </div>
              {/* Padded on its own, so the chart keeps the same spot on every card. */}
              <div className="py-2">{wire ? <Bar w={chartSize.w} h={chartSize.h} /> : chart}</div>
            </div>
          )}
          {showStats && stats.length > 0 && <div className="h-px w-full bg-(--db-divider-non-opaque)" />}
          {showStats && stats.length > 0 && <div className="grid w-full gap-2" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0, 1fr))` }}>
            {stats.map((s) => {
              const Col = s.onTap ? "button" : "div"
              return (
              <Col
                key={s.label}
                {...(s.onTap ? { type: "button" as const, onClick: s.onTap } : {})}
                // A tappable figure takes its own taps and pads its hit area to 44pt without moving the row.
                className={cn("flex min-w-0 flex-col items-start text-left", s.onTap && "pointer-events-auto -my-2 py-2 active:opacity-70")}
              >
                <span className={cn("type-body-small-emphasized", s.alert ? "text-(--db-destructive)" : "text-(--db-label-secondary)")}>{s.label}</span>
                {/* The row is supporting detail, so its figures sit a step below the headline, as Apple Health's do. */}
                {wire ? (
                  <Bar w={28} h={22} />
                ) : (
                  <span className="flex items-center gap-2">
                    <span className={cn("type-body-large font-bold tabular-nums", s.alert ? "text-(--db-destructive)" : "text-(--db-label-vibrant-primary)")}>{typeof s.value === "string" || typeof s.value === "number" ? <Figure>{s.value}</Figure> : s.value}</span>
                    {s.aside}
                    {s.action && <span className="pointer-events-auto">{s.action}</span>}
                  </span>
                )}
                {/* A minimum-height row, so the columns stay level whether or not a sublabel is there; none at all when no figure has one. */}
                {!wire && stats.some((x) => x.sub) && <span className="flex min-h-5 max-w-full items-center">{s.sub}</span>}
              </Col>
              )
            })}
          </div>}
        </div>
      </Card>
    </div>
  )
}

const NUMBER = /([+\-−]?\d[\d,.]*)/

/**
 * A figure whose number carries the weight: the digits stay in the figure's color and size, and everything around them
 * (a $, the k or M of a short amount, a %, a unit like hrs) steps down to secondary at three-quarters size. Text with no
 * digits ("Typical") is the message itself, so it stays as it is.
 */
export function Figure({ children, fill }: { children: string | number; /** A CSS gradient for the digits alone, clipped to their text; the units stay gray. */ fill?: string }) {
  const text = String(children)
  if (!/\d/.test(text)) return <>{text}</>
  return (
    <>
      {text.split(NUMBER).map((part, i) =>
        !part ? null : i % 2 ? (
          <span key={i} className={fill ? "bg-clip-text text-transparent" : undefined} style={fill ? { backgroundImage: fill } : undefined}>{part}</span>
        ) : (
          <span key={i} className="text-[0.75em] text-(--db-label-secondary)">{part}</span>
        ),
      )}
    </>
  )
}

/** A status pill for a data card's sublabel: green when it's good, red when it isn't. */
export function StatusPill({ good, children }: { good: boolean; children: ReactNode }) {
  return (
    <span className={good ? "truncate rounded-full bg-(--ios-good-soft) px-2 py-0.5 type-label-medium text-(--ios-good-ink)" : "truncate rounded-full bg-(--ios-bad-soft) px-2 py-0.5 type-label-medium text-(--ios-bad-ink)"}>
      {children}
    </span>
  )
}

/**
 * This week against last, as a line under a headline figure: an arrow, the change, and what it's against. Green when the
 * change is good, red when it isn't (for labor, down is good), so red always means look.
 */
export function TrendDelta({ up, good, children }: { up: boolean; good: boolean; children: ReactNode }) {
  return (
    <span className="mt-1 flex items-center gap-1 type-body-small-emphasized tabular-nums" style={{ color: good ? "var(--ios-good-ink)" : "var(--ios-bad-ink)" }}>
      <span aria-hidden>{up ? "▲" : "▼"}</span>
      {children}
    </span>
  )
}
