import { MeshGradient } from "@paper-design/shaders-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react"
import type { HomeHeader as Header } from "@/data/locations"
import { remixedHeader, type HeaderPersona } from "@/data/headerRemix"
import { DURATION, EASE } from "@/lib/motion"
import { useSplitText } from "@/lib/split-text"
import { useHeaderRemixStore } from "@/store/useHeaderRemixStore"
import { Bar } from "@/components/wire/Wire"
import { useStructure } from "@/store/useViewStore"
import { PromoCards } from "@/components/ios/PromoCards"

/**
 * Home's heading (Figma 412:47718 over 412:47694): a soft mesh gradient washing down from the top of the screen, a big
 * title, and a line under it with one part in the primary color. The text comes from the location data, by user type.
 */

/**
 * The gradient behind the top of the page. Figma draws it 268pt tall from the screen's top edge; Home's runs to 400pt so
 * the tail of the fade sits behind the Quick Actions row (290–346pt) and gives its glass something to blur. The location
 * pages keep 268. Figma: #dba8fc to #1160ff at 36%,
 * fading out downwards (a white-to-black luminance mask). Here the two colors drift as a mesh. Position it in a
 * scroller that has no positioned ancestor between, so it scrolls with the page.
 */
export function HomeGradient({ gray = false, height }: { /** Fully desaturated and Figma's 268pt tall, for the location page. */ gray?: boolean; /** Overrides the height, for a home whose header runs taller (the OAM home's week bars), so the wash still reaches behind Quick Actions. */ height?: number }) {
  const reduced = useReducedMotion()
  return (
    <div
      aria-hidden
      data-home-gradient
      className={`pointer-events-none absolute inset-x-0 top-0 opacity-[0.36] ${gray ? "h-[268px]" : "h-[400px]"}`}
      style={{ height, filter: gray ? "grayscale(1)" : undefined, maskImage: "linear-gradient(to bottom, #000, transparent)", WebkitMaskImage: "linear-gradient(to bottom, #000, transparent)" }}
    >
      <MeshGradient style={{ width: "100%", height: "100%" }} colors={["#dba8fc", "#1160ff", "#dba8fc", "#1160ff"]} distortion={0.8} swirl={0.2} speed={reduced ? 0 : 0.25} />
    </div>
  )
}

/** Animates its height to fit its content, so a longer or shorter heading slides the page instead of jumping it. */
function FitHeight({ children }: { children: ReactNode }) {
  const inner = useRef<HTMLDivElement>(null)
  const [h, setH] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const ro = new ResizeObserver(() => setH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <motion.div className="min-w-0 flex-1" initial={false} animate={h == null ? undefined : { height: h }} transition={{ duration: DURATION.normal, ease: EASE.easeInOut }}>
      <div ref={inner}>{children}</div>
    </motion.div>
  )
}

/** Each line blurs in and rises, one after another: the title's lines first, then the subtitle's. */
const LINE_STAGGER = 0.06
const LINE_RISE = 10
const LINE_BLUR = 6

/**
 * Splits its text into the lines the browser painted (kugiri, via `useSplitText`) and brings them in one by one. It
 * stays hidden until the split lands, so the whole block never flashes in first. Reduced motion shows it at once.
 */
function RevealLines({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  useSplitText(ref, { type: ["lines"] }, (split) => {
    const el = ref.current
    if (!el) return
    el.style.visibility = "visible"
    if (reduced) return
    split.lines.forEach((line, i) =>
      line.animate(
        [
          { opacity: 0, filter: `blur(${LINE_BLUR}px)`, transform: `translateY(${LINE_RISE}px)` },
          { opacity: 1, filter: "blur(0px)", transform: "none" },
        ],
        { duration: DURATION.slower * 1000, delay: i * LINE_STAGGER * 1000, easing: `cubic-bezier(${EASE.apple.join(",")})`, fill: "backwards" },
      ),
    )
  })
  return (
    <div ref={ref} style={{ visibility: "hidden" }}>
      {children}
    </div>
  )
}

export function HomeHeader({ header: base, persona, trailing, onOpenInbox, below }: { /** Shown right under the subtitle, part of the heading (the OAM home's week bars). */ below?: ReactNode; header: Header; /** Who it's written for: lets the Remix control beside the phone step through that persona's other headings. */ persona?: HeaderPersona; /** A small control at the top right, level with the title (e.g. Edit). */ trailing?: ReactNode; /** Where a header's Inbox link goes. */ onOpenInbox?: () => void }) {
  const wire = useStructure()
  const turn = useHeaderRemixStore((s) => (persona ? s.index[persona] : 0))
  const setActive = useHeaderRemixStore((s) => s.setActive)
  const firstTurn = useRef(turn)
  useEffect(() => {
    if (!persona) return
    setActive(persona)
    return () => setActive(null)
  }, [persona, setActive])
  if (wire) {
    return (
      <div className="relative flex flex-col gap-3 py-4 pr-6">
        <Bar w={240} h={28} />
        <Bar w={300} h={14} />
        <Bar w={200} h={14} />
      </div>
    )
  }
  const header = persona ? remixedHeader(persona, base, turn) : base
  const { title, subtitle, strong } = header
  const at = strong ? subtitle.indexOf(strong) : -1
  const text = (
    <>
      <h1 data-home-greeting className={trailing ? "pr-8 text-[30px] font-semibold leading-[36px] tracking-[-0.5px] text-(--ios-greeting)" : "text-[30px] font-semibold leading-[36px] tracking-[-0.5px] text-(--ios-greeting)"}>
        {title}
      </h1>
      <p className="text-[21px] font-normal leading-[27px] tracking-[-0.5px] text-(--ios-label-secondary)">
        {at < 0 ? (
          subtitle
        ) : (
          <>
            {subtitle.slice(0, at)}
            {header.inbox && onOpenInbox ? (
              // A link inside the sentence: primary color with a quiet underline so it reads as tappable without hover.
              <button
                type="button"
                onClick={onOpenInbox}
                className="relative inline text-left text-(--db-label-vibrant-primary) after:absolute after:inset-x-0 after:-inset-y-2.5 after:content-[''] underline decoration-(--db-label-tertiary) decoration-2 underline-offset-[3px] active:opacity-60"
              >
                {strong}
              </button>
            ) : (
              // Not a link, so not set apart: primary color in a subtitle means "tap this". A version may still mark it (Bright: hand-drawn underline).
              <span className="hand-underline">{strong}</span>
            )}
            {subtitle.slice(at + strong!.length)}
          </>
        )}
      </p>
    </>
  )
  return (
    <div className="relative flex flex-col py-4 [word-break:break-word]">
      {/* Cards above the title (Figma 402:38170), added and removed from beside the phone; each persona has its own (an employee's first is Sign your W-4). */}
      <PromoCards persona={persona} />
      <div className="relative flex flex-col pr-6">
        {trailing && <div className="absolute top-0 -right-2">{trailing}</div>}
        {persona ? (
          <FitHeight>
              {/* A new heading fades out and the next fades in, softened with a touch of blur so the swap reads as one change. */}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={title + subtitle}
                  exit={{ opacity: 0, filter: "blur(4px)", transition: { duration: DURATION.instant + 0.05, ease: EASE.apple } }}
                >
                  {/* The heading the page opened with just shows; each remix after it comes in line by line. */}
                  {turn === firstTurn.current ? text : <RevealLines>{text}</RevealLines>}
                </motion.div>
              </AnimatePresence>
          </FitHeight>
        ) : (
          text
        )}
      </div>
      {below && <div className="pt-3">{below}</div>}
    </div>
  )
}
