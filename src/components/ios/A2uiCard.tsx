import { cn } from "@/lib/utils"
import { Avatar } from "@/components/ios/Avatar"

/**
 * A small A2UI-style surface: the assistant describes a card as data (a title and a list of typed blocks) and the
 * app renders it with native pieces, so a reply can carry the same context the app shows elsewhere. Only the block
 * types the inbox needs so far; add one by extending `A2uiBlock` and the switch below.
 */
export type Tone = "neutral" | "good" | "warn" | "bad"

export type A2uiBlock =
  | { type: "person"; initials: string; name: string; detail?: string }
  | { type: "row"; label: string; value: string; tone?: Tone }
  /** A value against a limit (hours against 40, labor against budget). */
  | { type: "progress"; label: string; value: number; max: number; caption?: string; tone?: Tone }
  /** A short list: shifts affected, open shifts. */
  | { type: "list"; items: { title: string; detail: string; badge?: string; tone?: Tone }[] }
  | { type: "text"; text: string }

export type A2uiCardSpec = { title: string; subtitle?: string; blocks: A2uiBlock[] }

const TONE: Record<Tone, string> = {
  neutral: "text-(--ios-label)",
  good: "text-(--ios-good)",
  warn: "text-(--ios-warn)",
  bad: "text-(--ios-danger)",
}
const BAR: Record<Tone, string> = { neutral: "bg-(--ios-accent)", good: "bg-(--db-green-500)", warn: "bg-[#ff9f0a]", bad: "bg-(--ios-danger)" }
const BADGE: Record<Tone, string> = {
  neutral: "bg-(--ios-fill) text-(--ios-label)",
  good: "bg-(--ios-good-soft) text-(--ios-good-ink)",
  warn: "bg-(--ios-warn-soft) text-(--ios-warn-ink)",
  bad: "bg-(--ios-bad-soft) text-(--ios-bad-ink)",
}

function Block({ b }: { b: A2uiBlock }) {
  switch (b.type) {
    case "person":
      return (
        <div className="flex items-center gap-3 py-2">
          <Avatar name={b.name} size={40} label="" />
          <div className="min-w-0">
            <p className="truncate type-title-small text-(--ios-label)">{b.name}</p>
            {b.detail && <p className="truncate type-body-small text-(--ios-label-secondary)">{b.detail}</p>}
          </div>
        </div>
      )
    case "row":
      return (
        <div className="flex items-baseline justify-between gap-3 py-2 type-body-medium">
          <span className="shrink-0 font-medium text-(--ios-label-secondary)">{b.label}</span>
          <span className={cn("min-w-0 text-right font-semibold", TONE[b.tone ?? "neutral"])}>{b.value}</span>
        </div>
      )
    case "progress": {
      const pct = Math.min(100, (b.value / b.max) * 100)
      return (
        <div className="py-2">
          <div className="flex items-baseline justify-between type-body-medium">
            <span className="font-medium text-(--ios-label-secondary)">{b.label}</span>
            <span className={cn("font-semibold", TONE[b.tone ?? "neutral"])}>{b.caption ?? `${b.value} / ${b.max}`}</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-(--ios-fill)">
            <div className={cn("h-full rounded-full", BAR[b.tone ?? "neutral"])} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )
    }
    case "list":
      return (
        <ul className="py-1">
          {b.items.map((it) => (
            <li key={it.title + it.detail} className="flex items-center justify-between gap-3 py-[6px]">
              <div className="min-w-0">
                <p className="truncate type-body-medium-emphasized text-(--ios-label)">{it.title}</p>
                <p className="truncate type-body-small text-(--ios-label-secondary)">{it.detail}</p>
              </div>
              {it.badge && <span className={cn("shrink-0 rounded-full px-2 py-[2px] type-label-medium", BADGE[it.tone ?? "neutral"])}>{it.badge}</span>}
            </li>
          ))}
        </ul>
      )
    case "text":
      return <p className="py-2 type-body-medium text-(--ios-label)">{b.text}</p>
  }
}

/** One card: white, on the gray chat background, the width of an assistant bubble. */
export function A2uiCard({ spec }: { spec: A2uiCardSpec }) {
  return (
    <div className="w-full max-w-[330px] rounded-[25px] bg-(--ios-card) px-4 pb-2 pt-3 [box-shadow:var(--ios-card-edge)]">
      <p className="type-title-medium text-(--ios-label)">{spec.title}</p>
      {spec.subtitle && <p className="type-body-small text-(--ios-label-secondary)">{spec.subtitle}</p>}
      <div className="mt-1 divide-y divide-(--ios-fill)">
        {spec.blocks.map((b, i) => <Block key={i} b={b} />)}
      </div>
    </div>
  )
}
