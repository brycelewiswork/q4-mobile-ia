import { useLayoutEffect, useRef, type KeyboardEvent, type PointerEvent } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { SPRING } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { FG, MaterialCard, SMOOTH, TYPE, useMyShiftHandler } from "../ui"
import { scrollParent } from "./helpers"

/**
 * Swift `MyShiftRatingCard`: "How would you rate this shift?" with five stars on an arc. Tapping or dragging
 * across them picks a rating (`handler.rateShift`); tapping the star that is already the rating clears it.
 * Once rated, the title says what the rating means and a note can be added (`handler.updateRatingComment`).
 * Focusing the note brings the card up to the top of the page.
 */
export function MyShiftRatingCard({ rating, comment }: { rating: number; comment: string }) {
  const handler = useMyShiftHandler()
  const cardRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const stars = Math.round(rating)
  const isRated = stars > 0

  /** Swift `scroller.scrollTo(cardID, anchor: .top)` inside `withAnimation(.smooth)`. */
  const scrollCardToTop = () => {
    const card = cardRef.current
    const scroller = card && scrollParent(card)
    if (!card || !scroller) return
    const inset = parseFloat(getComputedStyle(scroller).paddingTop) || 0
    const top = card.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop - inset
    scroller.scrollTo({ top, behavior: reduce ? "auto" : "smooth" })
  }

  return (
    <div ref={cardRef} className="w-full">
      <MaterialCard className="flex w-full flex-col items-center p-4">
        {/* `.contentTransition(.interpolate)` with `.smooth`: the title crossfades as the rating changes. */}
        <div className="grid w-full place-items-center">
          <AnimatePresence initial={false}>
            <motion.h3
              key={stars}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.35, ease: SMOOTH }}
              className={cn(TYPE.body1Bold, FG.primary, "col-start-1 row-start-1 text-center")}
              aria-live="polite"
            >
              {RATING_TITLES[stars] ?? RATING_TITLES[0]}
            </motion.h3>
          </AnimatePresence>
        </div>

        <StarArc rating={stars} onChange={(r) => handler.rateShift(r)} />

        {/* `.transition(.opacity.combined(with: .move(edge: .top)))` under `.smooth(duration: 0.4)`; the
            height opens too, so the card grows instead of the note popping in. */}
        <AnimatePresence initial={false}>
          {isRated && (
            <motion.div
              key="note"
              initial={{ height: 0, opacity: 0, y: -12 }}
              animate={{ height: "auto", opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: -12 }}
              transition={{ duration: 0.4, ease: SMOOTH }}
              className="w-full overflow-hidden"
            >
              <div className="pt-3">
                <NoteField value={comment} onChange={handler.updateRatingComment} onFocus={scrollCardToTop} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </MaterialCard>
    </div>
  )
}

/** `how_would_you_rate_shift`, then `shift.rating.1`…`5`, in English. */
const RATING_TITLES = ["How would you rate this shift?", "Poor shift", "Fair shift", "Good shift", "Great shift", "Excellent shift"]

/** A vertical `TextField("Shift note")` with `.lineLimit(3...6)`: grows from three lines to six, then scrolls. */
function NoteField({ value, onChange, onFocus }: { value: string; onChange: (text: string) => void; onFocus: () => void }) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(Math.max(el.scrollHeight, NOTE_MIN), NOTE_MAX)}px`
  }, [value])
  return (
    <textarea
      ref={ref}
      rows={3}
      value={value}
      placeholder="Shift note"
      aria-label="Shift note"
      onChange={(e) => onChange(e.target.value)}
      onFocus={onFocus}
      className={cn(
        TYPE.body1,
        FG.primary,
        "block w-full resize-none rounded-[20px] bg-(--db-fill-tertiary) p-4 outline-none placeholder:text-(--db-label-tertiary)",
      )}
      style={{ minHeight: NOTE_MIN, maxHeight: NOTE_MAX }}
    />
  )
}
// 24pt lines (body1) plus 16pt padding above and below.
const NOTE_MIN = 3 * 24 + 32
const NOTE_MAX = 6 * 24 + 32

// MARK: - Star arc

const COUNT = 5
/** How far the middle star sits above the outer ones. */
const RISE = 14
const SPACING = 38
const MIDDLE_SIZE = 36
const OUTER_SIZE = 44
const OUTER_TILT = 12
const WIDTH = 4 * SPACING + OUTER_SIZE
const HEIGHT = OUTER_SIZE + RISE

/** Where a star sits from the middle, from -1 at the first to 1 at the last. */
const offsetOf = (star: number) => ((star - 1) / (COUNT - 1)) * 2 - 1
/** The star under a point across the arc, so dragging past the ends stays on the first or last. */
const starAt = (x: number) => Math.min(Math.max(Math.round((x - OUTER_SIZE / 2) / SPACING), 0), COUNT - 1) + 1

/**
 * Swift `StarArc`: five stars on a gentle arc, highest and smallest in the middle, larger and tilted outward
 * toward the ends. The rated star grows to 1.12 on a spring.
 */
function StarArc({ rating, onChange }: { rating: number; onChange: (rating: number) => void }) {
  /** The rating and star a touch began on, and whether it has moved to another star since. */
  const touch = useRef<{ rating: number; star: number; hasMoved: boolean; last: number } | null>(null)

  const localX = (e: PointerEvent<HTMLDivElement>) => e.clientX - e.currentTarget.getBoundingClientRect().left
  const emit = (star: number) => {
    const t = touch.current
    if (t && t.last === star) return
    if (t) t.last = star
    onChange(star)
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const star = starAt(localX(e))
    touch.current = { rating, star, hasMoved: false, last: rating }
    emit(star)
  }
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const t = touch.current
    if (!t) return
    const star = starAt(localX(e))
    if (star !== t.star) t.hasMoved = true
    emit(star)
  }
  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const t = touch.current
    touch.current = null
    // A tap on the star that was already the rating clears it.
    if (t && !t.hasMoved && t.rating === t.star && starAt(localX(e)) === t.star) onChange(0)
  }
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") onChange(Math.min(rating + 1, COUNT))
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") onChange(Math.max(rating - 1, 0))
    else return
    e.preventDefault()
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Shift rating"
      aria-valuemin={0}
      aria-valuemax={COUNT}
      aria-valuenow={rating}
      aria-valuetext={`${rating} of ${COUNT} stars`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (touch.current = null)}
      onKeyDown={onKeyDown}
      className="relative mt-3 shrink-0 cursor-pointer touch-none select-none rounded-xl outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-white/50"
      style={{ width: WIDTH, height: HEIGHT }}
    >
      {Array.from({ length: COUNT }, (_, i) => {
        const star = i + 1
        const offset = offsetOf(star)
        const size = MIDDLE_SIZE + (OUTER_SIZE - MIDDLE_SIZE) * Math.abs(offset)
        const isFilled = star <= rating
        return (
          <motion.div
            key={star}
            aria-hidden
            className="pointer-events-none absolute flex items-center justify-center"
            style={{
              width: size,
              height: size,
              left: WIDTH / 2 + offset * 2 * SPACING - size / 2,
              top: HEIGHT / 2 + offset * offset * RISE - RISE / 2 - size / 2,
              rotate: offset * OUTER_TILT,
            }}
            initial={false}
            animate={{ scale: star === rating ? 1.12 : 1 }}
            transition={{ type: "spring", ...SPRING.snappy }}
          >
            {/* The star fills most of its spot, as in the design. */}
            <span className="relative block" style={{ width: size * 0.9, height: size * 0.9 }}>
              <StarGlyph filled={false} className={cn("absolute inset-0 transition-opacity duration-200", FG.secondary, isFilled && "opacity-0")} />
              <StarGlyph filled className={cn("absolute inset-0 transition-opacity duration-200", FG.primary, !isFilled && "opacity-0")} />
            </span>
          </motion.div>
        )
      })}
    </div>
  )
}

/** The `myShiftStar` / `myShiftStarFilled` template images (`Assets.xcassets/Features/MyShift`). */
function StarGlyph({ filled, className }: { filled: boolean; className?: string }) {
  return filled ? (
    <svg viewBox="0 0 32.2545 32.2521" className={className} fill="currentColor" aria-hidden>
      <path d="M16.1221 0C17.696 0 18.9358 1.1888 19.7272 2.79287L22.3703 8.12274C22.4504 8.28769 22.6405 8.51997 22.9261 8.73246C23.2114 8.94473 23.4908 9.06182 23.6746 9.0927L28.459 9.89419C30.1873 10.1846 31.6358 11.0317 32.1061 12.5069C32.5759 13.9808 31.8875 15.5124 30.6446 16.7574L30.6434 16.7587L26.9266 20.5064C26.7793 20.6549 26.6143 20.9346 26.5108 21.2991C26.408 21.6612 26.3989 21.9911 26.4455 22.2041L26.4461 22.2071L27.5095 26.8431C27.9506 28.7725 27.8044 30.686 26.4436 31.6863C25.078 32.69 23.212 32.2451 21.5167 31.2354L17.0318 28.5585C16.8434 28.446 16.52 28.3548 16.1296 28.3548C15.742 28.3548 15.4118 28.4448 15.2111 28.5615L15.2083 28.5632L10.7322 31.2348C9.039 32.2481 7.17524 32.685 5.80959 31.6803C4.44966 30.6798 4.29614 28.77 4.73859 26.842L5.80178 22.2071L5.80242 22.2041C5.84904 21.9911 5.83992 21.6612 5.73713 21.2991C5.63363 20.9346 5.46861 20.6549 5.3213 20.5064L1.6017 16.7559C0.366901 15.5109 -0.319259 13.9806 0.146851 12.5089C0.614311 11.0329 2.06007 10.1847 3.78942 9.89409L8.56991 9.09328L8.57142 9.09303C8.74668 9.06262 9.02198 8.94684 9.30665 8.73402C9.59184 8.52081 9.78231 8.28802 9.86261 8.12274L9.86666 8.1145L12.5064 2.79146L12.5074 2.78936C13.3064 1.18662 14.5499 0 16.1221 0Z" />
    </svg>
  ) : (
    <svg viewBox="0 0 32.7553 32.7529" className={className} fill="currentColor" aria-hidden>
      <path d="M16.3728 0C18.0862 0.000147602 19.3918 1.29185 20.2009 2.93066L22.8406 8.25391L22.8455 8.26367C22.9035 8.38301 23.0628 8.58646 23.3259 8.78223C23.5887 8.97763 23.8319 9.07308 23.9666 9.0957H23.9656L28.7498 9.89746H28.7507C30.5229 10.1953 32.0834 11.0779 32.5945 12.6807C33.1052 14.2827 32.346 15.9089 31.071 17.1855L31.0701 17.1846L27.3542 20.9326C27.2443 21.0436 27.0969 21.282 27.0017 21.6172C26.9073 21.9498 26.9036 22.2368 26.9392 22.4004L28.0037 27.0361V27.0371C28.4493 28.987 28.3318 31.0428 26.8425 32.1377C25.3473 33.2367 23.3539 32.7217 21.6404 31.7012L21.6394 31.7002L17.1541 29.0234C17.0139 28.9397 16.7372 28.8545 16.3796 28.8545C16.0235 28.8546 15.7379 28.9394 15.5847 29.0293L11.1101 31.7002L11.1091 31.6992C9.39656 32.7236 7.40643 33.2314 5.91186 32.1318C4.42385 31.0371 4.29834 28.9859 4.74585 27.0361L5.80835 22.4004C5.84401 22.237 5.84132 21.95 5.74682 21.6172C5.67538 21.3656 5.57454 21.1687 5.48218 21.0391L5.39429 20.9326L1.67456 17.1816C0.408853 15.9054 -0.347276 14.2823 0.158934 12.6836C0.66695 11.0795 2.22413 10.1955 3.9978 9.89746H3.99878L8.77905 9.0957C8.90503 9.07385 9.14436 8.98041 9.40698 8.78418C9.67011 8.58746 9.83027 8.38336 9.88843 8.26367L9.89331 8.25391L12.533 2.93066L12.5339 2.92773C13.3505 1.28976 14.6609 0 16.3728 0ZM16.3728 2.75C16.1988 2.75 15.6186 2.90366 14.9958 4.15137L12.3572 9.47559L12.3562 9.47461C12.0539 10.0915 11.5572 10.6104 11.0544 10.9863C10.5493 11.364 9.91107 11.6931 9.24194 11.8076L9.23706 11.8086L4.45386 12.6094C3.16818 12.8254 2.84302 13.3181 2.781 13.5137C2.71743 13.7144 2.70383 14.3136 3.62768 15.2451L7.34643 18.9961C7.86629 19.5202 8.20635 20.2112 8.39233 20.8662C8.57858 21.5222 8.65166 22.2858 8.49292 23L8.49096 23.0088L7.42554 27.6514C7.03316 29.361 7.46244 29.8586 7.54175 29.917C7.61544 29.9707 8.20451 30.234 9.69897 29.3398L9.69995 29.3389L14.1853 26.6621L14.1941 26.6562C14.8656 26.2625 15.6601 26.1046 16.3796 26.1045C17.098 26.1045 17.8946 26.2621 18.5642 26.6621L23.0466 29.3379C24.5575 30.2378 25.1453 29.9721 25.2136 29.9219C25.2882 29.8668 25.7164 29.3736 25.323 27.6514L24.2585 23.0088L24.2556 22.999C24.0971 22.285 24.17 21.5221 24.3562 20.8662C24.5421 20.2113 24.8823 19.5202 25.4021 18.9961L29.1218 15.2451L29.1248 15.2422C30.0542 14.3115 30.0372 13.7144 29.9744 13.5166C29.9156 13.3323 29.6226 12.8865 28.5251 12.6533L28.2957 12.6094L23.5115 11.8086H23.5105C22.8353 11.6951 22.1938 11.3673 21.6843 10.9883C21.1777 10.6114 20.6792 10.0921 20.3767 9.47461L17.7371 4.15234L17.7361 4.14941C17.1206 2.90187 16.5448 2.75017 16.3728 2.75Z" />
    </svg>
  )
}
