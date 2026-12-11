import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { motion } from "motion/react"
import { IconBarbell, IconBell, IconConfetti, IconSparklesFilled, IconUsers } from "@tabler/icons-react"
import { EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { FG, SMOOTH, TYPE } from "../ui"

/**
 * Swift `ShoutOutType`, in the server's order (`GET shout_out_types`, positions 1–6). None of them is a direct
 * message, so sending never asks whether it's private.
 */
export const CHEER_CATEGORIES = [
  { type: "above_beyond", title: "Above & Beyond" },
  { type: "great_attitude", title: "Great Attitude" },
  { type: "team_player", title: "Team Player" },
  { type: "neat_tidy", title: "Neat & Tidy" },
  { type: "excellent_service", title: "Excellent Service" },
  { type: "heavy_lifter", title: "Heavy Lifter" },
] as const
export type CheerCategoryType = (typeof CHEER_CATEGORIES)[number]["type"]

const TILE_HEIGHT = 111
const SELECTED_HEIGHT = 55
const SPACING = 8
const MOVE = { duration: 0.5, ease: SMOOTH }

/**
 * Swift `CheerCategoryGridLayout` and its tiles: the categories as two columns of square tiles. With one chosen,
 * that tile takes the full width at a short height and the rest shrink into it. Every tile stays in the layout the
 * whole time, so changing the choice moves and reshapes the same tiles instead of swapping a grid for a button.
 * Tapping the chosen one again puts the others back.
 */
export function CheerCategoryGrid({ selected, onSelect }: { selected?: CheerCategoryType; onSelect: (type: CheerCategoryType | undefined) => void }) {
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => setWidth(el.clientWidth)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const selectedIndex = CHEER_CATEGORIES.findIndex((c) => c.type === selected)
  const rows = Math.ceil(CHEER_CATEGORIES.length / 2)
  const height = selectedIndex >= 0 ? SELECTED_HEIGHT : rows * TILE_HEIGHT + (rows - 1) * SPACING
  const column = (width - SPACING) / 2

  return (
    <motion.div ref={box} role="radiogroup" aria-label="Category" className="relative" initial={false} animate={{ height }} transition={MOVE}>
      {width > 0 &&
        CHEER_CATEGORIES.map((c, i) => {
          const isSelected = i === selectedIndex
          const isHidden = selectedIndex >= 0 && !isSelected
          // The others close up inside the chosen tile (a sliver, not zero: a zero-width box can't be scaled from).
          const frame =
            selectedIndex < 0
              ? { left: (i % 2) * (column + SPACING), top: Math.floor(i / 2) * (TILE_HEIGHT + SPACING), width: column, height: TILE_HEIGHT }
              : { left: 0, top: 0, width: isSelected ? width : 1, height: SELECTED_HEIGHT }
          return (
            <motion.button
              key={c.type}
              type="button"
              role="radio"
              aria-checked={isSelected}
              aria-hidden={isHidden || undefined}
              tabIndex={isHidden ? -1 : 0}
              onClick={() => onSelect(isSelected ? undefined : c.type)}
              layout
              initial={false}
              // The others leave before they are narrow enough to wrap, and return once there's room.
              animate={{ opacity: isHidden ? 0 : 1 }}
              transition={{ layout: MOVE, opacity: isHidden ? { duration: 0.18, ease: EASE.standard } : { duration: 0.4, ease: SMOOTH } }}
              className={cn(
                "absolute flex items-center justify-center gap-2 overflow-hidden px-5 text-center transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                TYPE.body1,
                isSelected ? "flex-row bg-white/96 text-black" : cn("flex-col bg-(--db-fill-primary)", FG.primary),
                isHidden && "pointer-events-none",
              )}
              style={{ ...frame, borderRadius: 18 }}
            >
              <motion.span layout="position" transition={MOVE} className="flex size-7 shrink-0 items-center justify-center">
                {CATEGORY_ICONS[c.type]}
              </motion.span>
              <motion.span layout="position" transition={MOVE}>
                {c.title}
              </motion.span>
            </motion.button>
          )
        })}
    </motion.div>
  )
}

/**
 * The picture for a category: symbols that take the page's colors (the server's own pictures are for the purple
 * pages). SF Symbols as Tabler; Above & Beyond is the app's own rocket.
 */
const CATEGORY_ICONS: Record<CheerCategoryType, ReactNode> = {
  above_beyond: <RocketBoost />,
  great_attitude: <IconConfetti size={28} stroke={1.75} />,
  team_player: <IconUsers size={28} stroke={1.75} />,
  neat_tidy: <IconSparklesFilled size={28} />,
  excellent_service: <IconBell size={28} stroke={1.75} />,
  heavy_lifter: <IconBarbell size={28} stroke={1.75} />,
}

/** `icRocketBoost` (Assets.xcassets/Features/Shoutouts), a template image: drawn in the current color. */
function RocketBoost() {
  return (
    <svg width={28} height={28} viewBox="0 0 28 28" fill="currentColor" aria-hidden>
      <path d="M8.56406 21.0492L6.87422 19.3594C6.40938 18.8945 6.24531 18.2219 6.45313 17.5984C6.61719 17.1117 6.83594 16.4773 7.09844 15.75H1.3125C0.842188 15.75 0.404688 15.4984 0.169531 15.0883C-0.065625 14.6781 -0.0601563 14.175 0.180469 13.7703L3.05156 8.93047C3.7625 7.73281 5.04766 7 6.43672 7H10.9375C11.0688 6.78125 11.2 6.57891 11.3313 6.38203C15.8102 -0.224219 22.482 -0.442969 26.4633 0.289844C27.0977 0.404688 27.5898 0.902344 27.7102 1.53672C28.443 5.52344 28.2188 12.1898 21.618 16.6688C21.4266 16.8 21.2188 16.9313 21 17.0625V21.5633C21 22.9523 20.2672 24.243 19.0695 24.9484L14.2297 27.8195C13.825 28.0602 13.3219 28.0656 12.9117 27.8305C12.5016 27.5953 12.25 27.1633 12.25 26.6875V20.825C11.4789 21.093 10.8063 21.3117 10.2977 21.4758C9.68516 21.6727 9.01797 21.5031 8.5586 21.0492H8.56406ZM21 9.1875C22.2086 9.1875 23.1875 8.20859 23.1875 7C23.1875 5.79141 22.2086 4.8125 21 4.8125C19.7914 4.8125 18.8125 5.79141 18.8125 7C18.8125 8.20859 19.7914 9.1875 21 9.1875Z" />
    </svg>
  )
}
