import { useLayoutEffect, useRef, useState, type CSSProperties } from "react"
import { Avatar as HashAvatar } from "@/components/ios/Avatar"
import { AnimatePresence, motion } from "motion/react"
import { IconHeart, IconHeartFilled } from "@tabler/icons-react"
import { IosGlass } from "@/components/ios/IosGlass"
import { SPRING } from "@/lib/motion"
import { cn } from "@/lib/utils"
import type { Cheer, CheerPerson } from "../types"
import { FG, MaterialCard, SMOOTH, TYPE } from "../ui"

/** Swift `MyShiftCheerCard.padding`: the card's inset, which the section header lines up with. */
export const CHEER_CARD_PADDING = 16

/** A 44pt tap target around a smaller label, without moving it. */
const hitArea = "relative after:absolute after:-inset-x-2 after:-inset-y-2.5 after:content-['']"

/**
 * One shout out: who it is for, what was written, who gave it and when, and a heart.
 *
 * The words are limited to four lines. A longer shout out ends its fourth line with "See more", which opens the
 * card downward to hold all of it.
 */
export function MyShiftCheerCard({ cheer, onToggleLike }: { cheer: Cheer; onToggleLike: () => void }) {
  const age = cheerAge(cheer.createdAt)
  return (
    <MaterialCard className="flex w-full flex-col gap-3" style={{ padding: CHEER_CARD_PADDING }}>
      {/* "Team Player for", then who. Wraps onto a second line when the words are long (Swift `WrapLayout`). */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className={cn(TYPE.body1, FG.secondary)}>{cheer.title} for</span>
        {cheer.recipient && <PersonLabel person={cheer.recipient} type={TYPE.body1Bold} />}
      </div>
      {cheer.message ? (
        <div style={{ minHeight: QUOTE_HEIGHT }}>
          <CheerQuote text={cheer.message} />
        </div>
      ) : (
        <div style={{ height: QUOTE_HEIGHT }} />
      )}
      <div className="flex min-h-11 items-center gap-2">
        {cheer.author && <PersonLabel person={cheer.author} type={TYPE.body2Bold} />}
        {age && <span className={cn(TYPE.body2, FG.secondary, "shrink-0")}>· {age}</span>}
        <span className="min-w-2 flex-1" />
        <HeartButton isLiked={cheer.isLiked} onToggle={onToggleLike} />
      </div>
    </MaterialCard>
  )
}

/** Room for four lines of the words, so cards with less to say are as tall as the rest. */
const QUOTE_HEIGHT = 88

function PersonLabel({ person, type }: { person: CheerPerson; type: string }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <CheerAvatar name={person.name} avatarURL={person.avatarURL} size="small" />
      <span className={cn(type, FG.primary, "truncate")}>{person.name}</span>
    </span>
  )
}

// MARK: - Heart

/** The heart: glass circle, red and filled once liked, with a bounce when it changes (`.symbolEffect(.bounce)`). */
function HeartButton({ isLiked, onToggle }: { isLiked: boolean; onToggle: () => void }) {
  const tapped = useRef(false)
  return (
    <IosGlass size="small" radius={999} className="flex size-11 shrink-0 items-center justify-center">
      <button
        type="button"
        onClick={() => {
          tapped.current = true
          onToggle()
        }}
        aria-label={isLiked ? "Remove like" : "Like"}
        aria-pressed={isLiked}
        className={cn("flex size-11 items-center justify-center rounded-full", isLiked ? "text-(--db-red-500)" : FG.primary)}
      >
        <motion.span
          key={String(isLiked)}
          className="flex"
          initial={tapped.current ? { scale: 0.7 } : false}
          animate={{ scale: 1 }}
          transition={{ type: "spring", ...SPRING.bouncy }}
        >
          {isLiked ? <IconHeartFilled size={22} /> : <IconHeart size={22} stroke={2.25} />}
        </motion.span>
      </button>
    </IosGlass>
  )
}

// MARK: - Quote

const LINE_LIMIT = 4
/** How far the words fade out before "See more". */
const FADE_WIDTH = 16

/**
 * The words in quotation marks, four lines at most. When there is more, "… See more" sits at the end of the
 * fourth line, with the words fading out under it. Opened up, "See less" follows them.
 */
function CheerQuote({ text }: { text: string }) {
  const [isExpanded, setExpanded] = useState(false)
  const words = useRef<HTMLParagraphElement>(null)
  const seeMore = useRef<HTMLButtonElement>(null)
  const [size, setSize] = useState({ full: 0, line: 24, seeMoreWidth: 0 })
  // The first measurement lands without animating, so a long quote doesn't visibly fold up as the card appears.
  const [settled, setSettled] = useState(false)

  // How tall the words are in full, and one line, at the card's width. Where four lines fall short, there's more.
  useLayoutEffect(() => {
    const el = words.current
    if (!el) return
    const measure = () => {
      const line = parseFloat(getComputedStyle(el).lineHeight) || 24
      setSize((s) => ({ ...s, full: el.offsetHeight, line }))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    const id = requestAnimationFrame(() => setSettled(true))
    return () => {
      ro.disconnect()
      cancelAnimationFrame(id)
    }
  }, [])
  const limited = size.line * LINE_LIMIT
  const isTruncated = size.full > limited + 1
  const showsSeeMore = isTruncated && !isExpanded

  useLayoutEffect(() => {
    const w = seeMore.current?.offsetWidth ?? 0
    setSize((s) => (s.seeMoreWidth === w ? s : { ...s, seeMoreWidth: w }))
  }, [showsSeeMore])

  // Everything, except where "See more" goes: the end of the last line, which fades out just before it.
  const mask: CSSProperties = showsSeeMore
    ? {
        maskImage: `linear-gradient(#000, #000), linear-gradient(to right, #000 calc(100% - ${FADE_WIDTH + size.seeMoreWidth}px), transparent calc(100% - ${size.seeMoreWidth}px))`,
        maskSize: `100% calc(100% - ${size.line}px), 100% ${size.line}px`,
        maskPosition: "top, bottom",
        maskRepeat: "no-repeat",
      }
    : {}

  return (
    <div className="flex flex-col">
      <div className="relative">
        <motion.div
          className="overflow-hidden"
          initial={false}
          animate={{ height: isTruncated ? (isExpanded ? size.full : limited) : "auto" }}
          transition={{ duration: settled ? 0.5 : 0, ease: SMOOTH }}
          style={mask}
        >
          <p ref={words} className={cn(TYPE.body1, FG.primary)}>
            “{text}”
          </p>
        </motion.div>
        {showsSeeMore && (
          <button ref={seeMore} type="button" onClick={() => setExpanded(true)} className={cn(TYPE.body1Bold, hitArea, "absolute right-0 bottom-0 whitespace-nowrap")}>
            <span className={FG.secondary}>… </span>
            <span className={FG.primary}>See more</span>
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {isExpanded && isTruncated && (
          <motion.div
            className="overflow-hidden"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: SMOOTH }}
          >
            <div className="pt-1">
              <button type="button" onClick={() => setExpanded(false)} className={cn(TYPE.body1Bold, FG.primary, hitArea)}>
                See less
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// MARK: - Age

/**
 * Swift `Cheer.age(at:)`: how long ago it was given, in the shortest form: "5m", "2h", "3d", "2w". Under a minute
 * reads as a minute.
 */
export function cheerAge(createdAt: Date | undefined, now: Date = new Date()): string | undefined {
  if (!createdAt) return undefined
  const seconds = Math.max(0, (now.getTime() - createdAt.getTime()) / 1000)
  const [unit, size] = seconds < 3_600 ? ["m", 60] : seconds < 86_400 ? ["h", 3_600] : seconds < 604_800 ? ["d", 86_400] : ["w", 604_800]
  return `${Math.max(1, Math.floor(seconds / (size as number)))}${unit}`
}

// MARK: - Avatar

/** Designbase `AvatarSize`: diameter, ring width, initials' type and how many initials. */
const AVATAR = {
  small: { size: 24, ring: "inset-ring-1", type: TYPE.captionBold, initials: 1 },
  large: { size: 48, ring: "inset-ring-2", type: TYPE.heading2, initials: 2 },
  extraLarge: { size: 120, ring: "inset-ring-3", type: TYPE.display1, initials: 2 },
} as const
export type CheerAvatarSize = keyof typeof AVATAR

/**
 * Designbase `Avatar`: the photo, or initials on the accent surface, in a white ring. The Swift draws it in light
 * mode (its dark tokens leave the initials white on white), so the ring is white whatever the page.
 */
export function CheerAvatar({ name, avatarURL, size }: { name: string; avatarURL?: string; size: CheerAvatarSize }) {
  const a = AVATAR[size]
  // Without a photo: the app's hashed avatar, the same face this person has on every other screen.
  if (!avatarURL) return <HashAvatar name={name} size={a.size} label="" />
  const initials = name
    .trim()
    .split(/\s+/)
    .map((w) => w.charAt(0))
    .slice(0, a.initials)
    .join("")
  return (
    <span aria-hidden className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--db-purple-50)" style={{ width: a.size, height: a.size }}>
      {avatarURL ? <img src={avatarURL} alt="" className="size-full object-cover" /> : <span className={cn(a.type, "text-(--db-purple-500)")}>{initials}</span>}
      <span className={cn("absolute inset-0 rounded-full inset-ring-white", a.ring)} />
    </span>
  )
}
