import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { IconArrowsDiagonalMinimize2 } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import type { MyShiftLocationViewState } from "../types"
import { FG, SMOOTH, TYPE } from "../ui"

const COLLAPSED = { width: 105, height: 88, radius: 18 }
const EXPANDED = { height: 220, radius: 26 }
/** `LocationMapLayout`: between the text and the map, stacked / side by side. */
const SPACING = 12
const SIDE_SPACING = 8

/**
 * Swift `MyShiftLocationView`: "Location", the name and the address, with a small map on their right. Tapping
 * the map opens it out to full width under the text, and a button on it puts it back.
 *
 * One layout for both arrangements, so the text and the map stay the same elements and the map is reshaped in
 * place: it's pinned to the right edge and its top, width, height and corners animate between the two.
 */
export function MyShiftLocationView({ state }: { state: MyShiftLocationViewState }) {
  const reduce = useReducedMotion()
  const [isExpanded, setExpanded] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const details = useRef<HTMLDivElement>(null)
  const width = useSize(box).width
  const detailsHeight = useSize(details).height
  const hasMap = state.latitude != null && state.longitude != null
  const expanded = isExpanded && hasMap
  const transition = { duration: reduce ? 0 : 0.5, ease: SMOOTH }

  const height = expanded ? detailsHeight + SPACING + EXPANDED.height : Math.max(detailsHeight, hasMap ? COLLAPSED.height : 0)

  return (
    // In line with what is inside the page's cards.
    <section className="flex flex-col gap-3 px-4">
      <h2 className={cn(TYPE.heading2, FG.primary)}>Location</h2>
      <motion.div ref={box} className="relative" initial={false} animate={{ height }} transition={transition}>
        <div
          ref={details}
          className="flex flex-col"
          style={{ width: hasMap && !expanded ? `calc(100% - ${COLLAPSED.width + SIDE_SPACING}px)` : "100%" }}
        >
          <span className={cn(TYPE.body1Bold, FG.primary)}>{state.name}</span>
          {state.address && <span className={cn(TYPE.body1, FG.secondary, "whitespace-pre-line")}>{state.address}</span>}
        </div>

        {hasMap && (
          <motion.div
            className="absolute right-0 overflow-hidden bg-[#202022]"
            initial={false}
            animate={{
              top: expanded ? detailsHeight + SPACING : 0,
              width: expanded ? width : COLLAPSED.width,
              height: expanded ? EXPANDED.height : COLLAPSED.height,
              borderRadius: expanded ? EXPANDED.radius : COLLAPSED.radius,
            }}
            transition={transition}
          >
            {/* A new location starts the map over around it. */}
            <StaticMap key={`${state.latitude},${state.longitude},${state.geofenceRadius}`} state={state} isExpanded={expanded} viewport={{ width, height: EXPANDED.height }} />

            <AnimatePresence initial={false}>
              {expanded ? (
                <motion.button
                  key="shrink"
                  type="button"
                  aria-label="Shrink map"
                  onClick={() => setExpanded(false)}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={transition}
                  className="group absolute top-0 right-0 p-2.5 focus-visible:outline-none"
                >
                  <span className={cn("flex size-9 items-center justify-center rounded-full bg-white/[0.08] backdrop-blur-xl group-focus-visible:inset-ring-2 group-focus-visible:inset-ring-white/70", FG.primary)}>
                    <IconArrowsDiagonalMinimize2 size={16} stroke={2.25} aria-hidden />
                  </span>
                </motion.button>
              ) : (
                // Small, it is a picture to tap. Open, it is a map to move around.
                <button
                  key="expand"
                  type="button"
                  aria-label="Expand map"
                  onClick={() => setExpanded(true)}
                  className="absolute inset-0 focus-visible:outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-white/70"
                  style={{ borderRadius: COLLAPSED.radius }}
                />
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </motion.div>
    </section>
  )
}

function useSize(ref: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const read = () => setSize({ width: el.offsetWidth, height: el.offsetHeight })
    read()
    const ro = new ResizeObserver(read)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return size
}

// MARK: - Map

/**
 * MapKit's dark map, drawn: Old Town Fort Collins around the pin (the Swift preview's Food Co-Op on Mountain Ave),
 * the geofence circle, and the red marker.
 *
 * Scale follows the Swift's region, `max(geofenceRadius × 3, 600)` meters across the small map's 88pt. Like
 * MapKit after a resize, the scale holds when the map opens: it shows more ground rather than zooming. The drawing
 * is bigger than the open map, and open, it pans by dragging. Colors are Apple Maps' dark style, literal on
 * purpose: the page is always dark.
 */
const MAP = { width: 820, height: 560 }
const C = {
  land: "#202022",
  minor: "#36363b",
  arterial: "#4d4d53",
  park: "#1e3527",
  water: "#1b2c40",
  label: "#8e8e93",
  waterLabel: "#5c7b9c",
  pin: "#ff453a",
}
/** A block in Old Town, about 122 m, at the base scale. */
const BLOCK = 18
/** College Ave, two and a half blocks west of 250 E Mountain. */
const COLLEGE_X = -45
/** Riverside Ave / Jefferson St, the diagonal: `y = x - RIVERSIDE`. */
const RIVERSIDE = 60

function StaticMap({ state, isExpanded, viewport }: { state: MyShiftLocationViewState; isExpanded: boolean; viewport: { width: number; height: number } }) {
  const span = Math.max((state.geofenceRadius ?? 0) * 3, 600)
  const pxPerMeter = COLLAPSED.height / span
  // The streets are drawn for a 600 m span; a wider geofence zooms them out.
  const streetScale = 600 / span
  const slackX = Math.max(0, (MAP.width - viewport.width) / 2)
  const slackY = Math.max(0, (MAP.height - viewport.height) / 2)
  const W = MAP.width / 2
  const H = MAP.height / 2
  // Ids unique to this map, for the clip paths and the river's path.
  const uid = `map${useId().replace(/[^a-zA-Z0-9]/g, "")}`

  const verticals: number[] = []
  for (let x = COLLEGE_X - BLOCK * 21; x <= W * 2; x += BLOCK) if (x !== COLLEGE_X) verticals.push(x)
  const horizontals: number[] = []
  for (let y = -BLOCK * 30; y <= H * 2; y += BLOCK) if (y !== 0) horizontals.push(y)
  const diagonals: number[] = []
  for (let c = -BLOCK * 12; c <= BLOCK * 12; c += Math.round(BLOCK * Math.SQRT2)) diagonals.push(c)

  return (
    <motion.div
      aria-hidden
      className={cn("absolute top-1/2 left-1/2", isExpanded && "cursor-grab active:cursor-grabbing")}
      style={{ width: MAP.width, height: MAP.height, marginLeft: -W, marginTop: -H }}
      drag={isExpanded}
      dragConstraints={{ left: -slackX, right: slackX, top: -slackY, bottom: slackY }}
      dragElastic={0.08}
      animate={isExpanded ? undefined : { x: 0, y: 0 }}
      transition={{ duration: 0.5, ease: SMOOTH }}
    >
      <svg width={MAP.width} height={MAP.height} viewBox={`${-W} ${-H} ${MAP.width} ${MAP.height}`} className="block select-none">
        <defs>
          {/* Old Town's diagonal blocks: north of Mountain, east of College, west of Jefferson. */}
          <clipPath id={`${uid}-old-town`}>
            <path d={`M${COLLEGE_X} 0 L${RIVERSIDE} 0 L${COLLEGE_X} ${COLLEGE_X - RIVERSIDE} Z`} />
          </clipPath>
          <clipPath id={`${uid}-grid`}>
            <path clipRule="evenodd" d={`M${-W * 2} ${-H * 2} H${W * 2} V${H * 2} H${-W * 2} Z M${COLLEGE_X} 0 L${RIVERSIDE} 0 L${COLLEGE_X} ${COLLEGE_X - RIVERSIDE} Z`} />
          </clipPath>
          <path id={`${uid}-river`} d="M-460 -235 C-330 -200 -240 -255 -130 -218 S60 -172 150 -122 S300 -44 470 -12" />
        </defs>
        <rect x={-W} y={-H} width={MAP.width} height={MAP.height} fill={C.land} />

        <g transform={`scale(${streetScale})`} strokeLinecap="butt">
          {/* The river and its greenway. */}
          <use href={`#${uid}-river`} fill="none" stroke={C.park} strokeWidth={26} />
          <use href={`#${uid}-river`} fill="none" stroke={C.water} strokeWidth={7} />

          <g clipPath={`url(#${uid}-grid)`} stroke={C.minor} strokeWidth={2}>
            {verticals.map((x) => (
              <line key={`v${x}`} x1={x} y1={-H * 2} x2={x} y2={H * 2} />
            ))}
            {horizontals.map((y) => (
              <line key={`h${y}`} x1={-W * 2} y1={y} x2={W * 2} y2={y} />
            ))}
          </g>
          <g clipPath={`url(#${uid}-old-town)`} stroke={C.minor} strokeWidth={2}>
            {diagonals.map((c) => (
              <g key={`d${c}`}>
                <line x1={-300} y1={-300 - RIVERSIDE + c} x2={300} y2={300 - RIVERSIDE + c} />
                <line x1={-300} y1={300 + c - 40} x2={300} y2={-300 + c - 40} />
              </g>
            ))}
          </g>

          {/* Library Park, a block and a half southeast. */}
          <rect x={BLOCK * 1.5 + 1} y={BLOCK + 1} width={BLOCK * 2 - 2} height={BLOCK * 2 - 2} fill={C.park} />

          <g stroke={C.arterial}>
            <line x1={COLLEGE_X} y1={-H * 2} x2={COLLEGE_X} y2={H * 2} strokeWidth={4} />
            <line x1={-W * 2} y1={0} x2={RIVERSIDE} y2={0} strokeWidth={5} />
            <line x1={-150} y1={-150 - RIVERSIDE} x2={W * 2} y2={W * 2 - RIVERSIDE} strokeWidth={4} />
          </g>

          <g fontSize={9} fontWeight={600} fill={C.label} stroke={C.land} strokeWidth={2.5} strokeLinejoin="round" style={{ paintOrder: "stroke" }} textAnchor="middle" dominantBaseline="central">
            <text transform={`translate(${COLLEGE_X} 78) rotate(-90)`}>College Ave</text>
            <text transform="translate(-140 0)">Mountain Ave</text>
            <text transform={`translate(118 ${118 - RIVERSIDE}) rotate(45)`}>Riverside Ave</text>
            <text fill={C.waterLabel} fontStyle="italic" stroke="none" dy={-8}>
              <textPath href={`#${uid}-river`} startOffset="58%">
                Cache la Poudre River
              </textPath>
            </text>
          </g>
        </g>

        {state.geofenceRadius != null && <circle r={state.geofenceRadius * pxPerMeter} fill="rgb(255 255 255 / 0.15)" stroke="rgb(255 255 255 / 0.6)" strokeWidth={1} />}

        {/* SwiftUI `Marker`: a red balloon whose tail points at the spot. */}
        <g style={{ filter: "drop-shadow(0 1px 2px rgb(0 0 0 / 0.45))" }}>
          <path d="M0 0 L-4.5 -7.5 A13 13 0 1 1 4.5 -7.5 Z" fill={C.pin} />
          <circle cy={-21.5} r={3.6} fill="white" />
          <line x1={0} y1={-18.5} x2={0} y2={-13} stroke="white" strokeWidth={1.8} strokeLinecap="round" />
        </g>
        <motion.text
          y={11}
          textAnchor="middle"
          dominantBaseline="hanging"
          fontSize={11}
          fontWeight={700}
          fill="white"
          stroke={C.land}
          strokeWidth={3}
          strokeLinejoin="round"
          style={{ paintOrder: "stroke" }}
          initial={false}
          animate={{ opacity: isExpanded ? 1 : 0 }}
          transition={{ duration: 0.3, ease: SMOOTH }}
        >
          {state.name}
        </motion.text>
      </svg>
    </motion.div>
  )
}
