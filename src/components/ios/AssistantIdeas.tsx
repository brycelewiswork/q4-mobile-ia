import { useState, type ReactNode } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconArrowRight, IconBulb } from "@tabler/icons-react"
import { IDEA_ICON } from "@/components/ios/ideaIcons"
import { HomeSectionTitle } from "@/components/ios/list"
import { Squircle } from "@/components/squircle"
import { ASSISTANT_IDEAS, ideaTargetId, type AssistantIdea } from "@/data/ideas"
import type { InboxTarget } from "@/data/inbox"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useRequestsStore } from "@/store/useRequestsStore"
import { Avatar } from "@/components/ios/Avatar"

/**
 * Ideas from the Assistant, after Apple Health's For You: no cards and no buttons, just entries between hairline
 * dividers, each laid out for what it has to say. A sentence stands on its own in big type; a shift trade shows who gives it to whom; a
 * coverage gap shows the hours it fills; a comparison lines locations up on one measure.
 */

const divider = "border-t-[0.5px] border-(--db-divider-non-opaque)"

function Eyebrow({ children, brand, id }: { children: ReactNode; brand?: boolean; /** The idea, to pick its icon (branded eyebrows only). */ id?: string }) {
  const IdeaIcon = (id && IDEA_ICON[id]) || IconBulb
  return (
    // 14pt bold: a notch under the old 15pt semibold, so it reads as a label over the title, not a second title.
    // Peach, not the brand purple: purple reads as a link, and these labels aren't tappable.
    <p className={cn("flex items-center gap-1.5 type-label-large font-bold", brand ? "text-(--db-peach-700)" : "text-(--db-label-secondary)")}>
      {brand && <IdeaIcon size={16} stroke={2.25} aria-hidden />}
      {children}
    </p>
  )
}

/** Every entry's key number, in one style: semibold, green when it saves money, orange when it costs, gray for a fact. */
function Impact({ idea }: { idea: AssistantIdea }) {
  return <p className={cn("type-body-medium-emphasized", idea.saves ? "text-(--ios-good)" : idea.costs ? "text-(--ios-warn)" : "text-(--db-label-secondary)")}>{idea.impact}</p>
}

/** A sentence on its own: the eyebrow in the brand color, then the idea in big type. */
function Lead({ idea }: { idea: AssistantIdea }) {
  return (
    <div className="flex flex-col items-start gap-2">
      <Eyebrow brand id={idea.id}>{idea.eyebrow}</Eyebrow>
      <p className="type-headline-small text-(--db-label-vibrant-primary)">{idea.title}</p>
      <Impact idea={idea} />
    </div>
  )
}

function Face({ name }: { name: string }) {
  return (
    <span className="flex flex-col items-center gap-1">
      <Avatar name={name} size={44} label="" />
      <span className="type-label-medium text-(--db-content-secondary)">{name.split(" ")[0]}</span>
    </span>
  )
}

/** A shift trade: the text on the left, and a tile on the right showing it pass from one person to the other. */
function Swap({ idea }: { idea: AssistantIdea }) {
  return (
    <div className="flex flex-col items-start">
      <div className="flex w-full items-center gap-4">
        <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
          <Eyebrow>{idea.eyebrow}</Eyebrow>
          <p className="type-body-large-emphasized text-(--db-label-vibrant-primary)">{idea.title}</p>
          {idea.why && <p className="type-body-medium text-(--db-label-secondary)">{idea.why}</p>}
          <Impact idea={idea} />
        </div>
        <Squircle as="div" cornerRadius={22} aria-hidden className="flex size-[132px] shrink-0 items-center justify-center gap-1 rounded-3xl bg-(--db-action-secondary)">
          <Face name={idea.from!} />
          <IconArrowRight size={16} stroke={2.25} className="mb-5 text-(--db-content-secondary)" />
          <Face name={idea.to!} />
        </Squircle>
      </div>
    </div>
  )
}

const hourLabel = (h: number) => `${h > 12 ? h - 12 : h}${h < 12 ? "a" : "p"}`

/**
 * A coverage gap: one column per hour, with the baristas on (solid) and the ones the hour needs (a faint slot above).
 * The hours the new shift fills are tinted, so the gap and its fix read together.
 */
function Coverage({ idea }: { idea: AssistantIdea }) {
  const on = idea.on!
  const need = idea.need!
  const start = idea.start!
  const [f0, f1] = idea.fill!
  const max = Math.max(...need)
  return (
    <div className="flex flex-col items-start gap-1">
      <Eyebrow>{idea.eyebrow}</Eyebrow>
      <p className="type-headline-small text-(--db-label-vibrant-primary)">{idea.title}</p>
      {/* Just the cost: the hours are already in the title and tinted on the chart below. */}
      <Impact idea={idea} />
      <Squircle
        as="div"
        cornerRadius={22}
        role="img"
        aria-label={`Saturday from ${hourLabel(start)}: ${on.map((n, i) => `${hourLabel(start + i)} ${n} of ${need[i]}`).join(", ")}`}
        className="mt-3 w-full rounded-3xl bg-(--db-bg-grouped-secondary) p-4"
      >
        <div className="flex h-24 items-end gap-1.5">
          {on.map((n, i) => {
            const h = start + i
            const filling = h >= f0 && h < f1
            return (
              <div key={h} className={cn("flex h-full flex-1 flex-col justify-end gap-1 rounded-lg p-1", filling && "bg-(--db-action-secondary)")}>
                {Array.from({ length: max }, (_, k) => max - 1 - k).map((k) => (
                  <span
                    key={k}
                    className={cn(
                      "h-[18px] rounded-[4px]",
                      k < n ? "bg-(--viz-ideas)" : k < need[i] ? (filling ? "border-[1.5px] border-dashed border-(--viz-ideas)" : "bg-(--db-fill-tertiary)") : "",
                    )}
                  />
                ))}
              </div>
            )
          })}
        </div>
        <div className="mt-2 flex gap-1.5 type-label-small text-(--db-label-tertiary)">
          {on.map((_, i) => (
            <span key={i} className="flex-1 text-center">{hourLabel(start + i)}</span>
          ))}
        </div>
      </Squircle>
    </div>
  )
}

/**
 * Locations side by side: what's measured, then one bar per location in its own color, on a shared scale from zero so
 * the lengths compare honestly. The values sit beside the names in text colors; the color is only the location.
 */
function Compare({ idea }: { idea: AssistantIdea }) {
  const bars = idea.bars!
  const max = idea.scale ?? Math.max(...bars.map((b) => b.value))
  return (
    <div className="flex flex-col items-start gap-1">
      <Eyebrow brand id={idea.id}>{idea.eyebrow}</Eyebrow>
      <p className="type-headline-small text-(--db-label-vibrant-primary)">{idea.title}</p>
      <Impact idea={idea} />
      <Squircle
        as="div"
        cornerRadius={22}
        role="img"
        aria-label={`${idea.measure}: ${bars.map((b) => `${b.label} ${b.display}`).join(", ")}`}
        className="mt-3 flex w-full flex-col gap-3 rounded-3xl bg-(--db-bg-grouped-secondary) p-4"
      >
        <span className="type-label-medium text-(--db-label-secondary)">{idea.measure}</span>
        {bars.map((b) => (
          <div key={b.label} className="flex flex-col gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="truncate type-body-medium text-(--db-label-vibrant-primary)">{b.label}</span>
              <span className="shrink-0 type-title-small text-(--db-label-vibrant-primary)">{b.display}</span>
            </div>
            <span className="block h-2 w-full rounded-full bg-(--db-fill-tertiary)">
              <span className="block h-full rounded-full" style={{ width: `${(b.value / max) * 100}%`, background: b.color }} />
            </span>
          </div>
        ))}
      </Squircle>
    </div>
  )
}

const LAYOUT = { lead: Lead, swap: Swap, coverage: Coverage, compare: Compare }

const SPRING = { type: "spring", ...SPRING_FAST.smooth } as const
const FADE = { duration: DURATION.fast, ease: EASE.standard }

/**
 * Each idea opens a chat with the Assistant about it, where you make the change or ask first. Once you make it, the
 * idea leaves Home: it collapses, and the section folds away with the last one. That waits while `hold` is on (the
 * chat is covering Home), so the collapse plays when you come back to it.
 */
export function AssistantIdeas({ ideas: list = ASSISTANT_IDEAS, location, onOpen, hold }: { /** Which ideas: one location's, or the multi-location home's. */ ideas?: AssistantIdea[]; /** The location's short name, for the chat's replies. */ location: string; onOpen?: (t: InboxTarget) => void; hold?: boolean }) {
  const done = useRequestsStore((s) => s.done)
  // What's on screen: the store's done ideas, caught up only while nothing covers Home.
  const [gone, setGone] = useState<Record<string, true>>({})
  const caughtUp = list.every((i) => !!gone[i.id] === !!done[ideaTargetId(i.id)])
  if (!hold && !caughtUp) setGone(Object.fromEntries(list.filter((i) => done[ideaTargetId(i.id)]).map((i) => [i.id, true as const])))
  const ideas = list.filter((i) => !gone[i.id])
  const n = ideas.length
  return (
    // The page spaces sections with a 16px gap; this section carries it as padding (its wrapper takes it back), so
    // folding away leaves no gap behind.
    <motion.section
      data-anno="ideas"
      initial={false}
      // paddingTop doubles the page's 16px gap above For You, so it reads as a new part of the page.
      animate={n ? { height: "auto", opacity: 1, paddingTop: 16, paddingBottom: 16 } : { height: 0, opacity: 0, paddingTop: 0, paddingBottom: 0 }}
      transition={{ height: SPRING, paddingTop: SPRING, paddingBottom: SPRING, opacity: FADE }}
      inert={!n}
      className="overflow-hidden"
    >
      <HomeSectionTitle>For You</HomeSectionTitle>
      {/* Inset like a card's padding, so text and dividers line up with the content inside the cards around it. */}
      <div className="px-4">
        <AnimatePresence initial={false}>
          {ideas.map((idea) => {
            const Layout = LAYOUT[idea.layout]
            return (
              <motion.article
                key={idea.id}
                className={cn(divider, "overflow-hidden")}
                exit={{ height: 0, opacity: 0, transition: { height: SPRING, opacity: FADE } }}
              >
                <button
                  onClick={() => onOpen?.({ kind: "idea", id: ideaTargetId(idea.id), idea, location })}
                  className="block w-full py-5 text-left transition-opacity duration-150 ease-out active:opacity-60"
                >
                  <Layout idea={idea} />
                </button>
              </motion.article>
            )
          })}
        </AnimatePresence>
      </div>
    </motion.section>
  )
}
