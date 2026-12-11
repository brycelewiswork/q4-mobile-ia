import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconCheck, IconMessageCircle, IconPlayerSkipForward, IconX } from "@tabler/icons-react"
import { A2uiCard } from "@/components/ios/A2uiCard"
import { EdgeBlur } from "@/components/ios/EdgeBlur"
import { FullPage } from "@/components/ios/FullPage"
import { GlassButton } from "@/components/ios/GlassButton"
import { AiBubble, ChatComposer, Typing, UserBubble } from "@/components/ios/InboxChat"
import { useChatKeyboard } from "@/components/ios/useChatKeyboard"
import type { InboxTarget } from "@/data/inbox"
import { inboxConvo, type ChatOption } from "@/data/inboxChat"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useRequestsStore } from "@/store/useRequestsStore"

/** How long the confirmation holds before the next task comes up. */
const HOLD_MS = 1400

/** An item with nothing to decide still gets a way to clear it from the queue. */
const MARK_DONE: ChatOption = { label: "Mark done", effect: "done", reply: "Done. It's in Last 7 days now." }

type Kbd = ReturnType<typeof useChatKeyboard>

/**
 * Working through the Inbox one task at a time: one screen that swaps in the next item when you finish this one,
 * instead of back to the list and in again. `items` is what's under For you, in order; `start` is the row you tapped.
 * A finished task confirms in place, slides away, and the next one rises in. Skip sends this one to the end.
 */
export function InboxTasks({ items, start, onBack }: { items: InboxTarget[]; start: number; onBack: () => void }) {
  const [order, setOrder] = useState(items)
  const [index, setIndex] = useState(start)
  // A task registers what its field's send does; the keyboard lives here, pinned to the page, outside the task's motion.
  const onAsk = useRef<(t: string) => void>(() => undefined)
  const kbd = useChatKeyboard((t) => onAsk.current(t))
  const finished = index >= order.length
  const current = order[index]
  const skip = () => {
    kbd.setKb(false)
    setOrder((o) => [...o.slice(0, index), ...o.slice(index + 1), o[index]])
  }
  const next = () => {
    kbd.setKb(false)
    setIndex((i) => i + 1)
  }

  return (
    <FullPage
      fill
      leadingTitle
      bg="var(--ios-page-plain)"
      title={finished ? "Inbox" : `${index + 1} of ${order.length}`}
      subtitle={finished ? undefined : current.location}
      onBack={onBack}
      action={
        !finished && index < order.length - 1 ? (
          <button onClick={skip} aria-label="Skip for now" className="flex size-11 items-center justify-center rounded-full text-(--ios-label) active:opacity-60">
            <IconPlayerSkipForward size={22} stroke={1.75} />
          </button>
        ) : undefined
      }
    >
      <AnimatePresence mode="wait" initial={false}>
        {finished ? (
          <CaughtUp key="caught-up" onBack={onBack} />
        ) : (
          <Task key={current.id} target={current} kbd={kbd} onAsk={onAsk} onDone={next} />
        )}
      </AnimatePresence>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">{kbd.keyboard}</div>
    </FullPage>
  )
}

// The finished task leaves up and out; the next rises in from below.
const SWAP = {
  initial: { opacity: 0, y: 48 },
  animate: { opacity: 1, y: 0, transition: { type: "spring" as const, ...SPRING_FAST.snappy } },
  exit: { opacity: 0, y: -32, transition: { duration: DURATION.normal, ease: EASE.easeOut } },
}

type Line = { id: number; role: "user" | "ai"; text: string }

function Task({ target, kbd, onAsk, onDone }: { target: InboxTarget; kbd: Kbd; onAsk: { current: (t: string) => void }; onDone: () => void }) {
  const decide = useRequestsStore((s) => s.decide)
  const setDone = useRequestsStore((s) => s.setDone)
  const [convo] = useState(() => inboxConvo(target))
  const resolving = convo.options.filter((o) => o.effect)
  const actions = resolving.length ? resolving : [MARK_DONE]
  // The Ask button covers "Ask a question"; the rest answer in place and go away once used.
  const [used, setUsed] = useState<string[]>([])
  const others = convo.options.filter((o) => !o.effect && o.label !== "Ask a question" && !used.includes(o.label))
  const [lines, setLines] = useState<Line[]>([])
  const [typing, setTyping] = useState(false)
  const [confirmed, setConfirmed] = useState<ChatOption | null>(null)
  const [asking, setAsking] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const [barH, setBarH] = useState(66)
  useLayoutEffect(() => {
    const el = bar.current
    if (!el) return
    const ro = new ResizeObserver(() => setBarH(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const nextId = useRef(0)
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const answer = (you: string, reply: string) => {
    setLines((l) => [...l, { id: nextId.current++, role: "user", text: you }])
    setTyping(true)
    timers.current.push(
      window.setTimeout(() => {
        setTyping(false)
        setLines((l) => [...l, { id: nextId.current++, role: "ai", text: reply }])
      }, 800),
    )
  }
  onAsk.current = (t) => {
    kbd.setText("")
    answer(t, `Good question. I'm checking ${target.location}'s schedule and timecards for that now.`)
  }

  const resolve = (o: ChatOption) => {
    if (confirmed) return
    if (o.effect === "approve") decide(target.id, "approved")
    if (o.effect === "decline") decide(target.id, "declined")
    if (o.effect === "done") setDone(target.id, true)
    kbd.setKb(false)
    setAsking(false)
    setConfirmed(o)
    timers.current.push(window.setTimeout(onDone, HOLD_MS))
  }

  useEffect(() => {
    const el = scroller.current
    if (el && lines.length) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [lines, typing])

  const openAsk = () => {
    setAsking(true)
    kbd.setKb(true)
    requestAnimationFrame(() => kbd.input.current?.focus({ preventScroll: true }))
  }
  const closeAsk = () => {
    kbd.setKb(false)
    kbd.setText("")
    setAsking(false)
  }

  return (
    <motion.div {...SWAP} className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scroller}
        onPointerDown={() => kbd.setKb(false)}
        // The content runs under the action bar and scrolls clear of it: the bar's height plus 16pt of air.
        style={{ marginBottom: "calc(-24px - var(--safe-bottom))", paddingBottom: `calc(${barH + 16}px + var(--safe-bottom))` }}
        className="-mx-4 min-h-0 flex-1 overflow-y-auto pt-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex flex-col gap-3 px-[30px]">
          <div className="pb-1">
            <h3 className="type-title-large text-(--ios-label)">{convo.title}</h3>
            {convo.subtitle !== target.location && <p className="type-body-medium text-(--ios-label-secondary)">{convo.subtitle}</p>}
          </div>
          <AiBubble paragraphs={convo.intro} />
          {convo.cards.map((spec) => <A2uiCard key={spec.title} spec={spec} />)}
          <AnimatePresence initial={false}>
            {lines.map((l) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                transition={{ duration: DURATION.normal, ease: EASE.decelerate }}
                className={cn("flex", l.role === "user" ? "justify-end" : "justify-start")}
              >
                {l.role === "user" ? <UserBubble text={l.text} /> : <AiBubble paragraphs={[l.text]} />}
              </motion.div>
            ))}
            {typing && (
              <motion.div key="typing" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DURATION.fast }}>
                <Typing />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* The actions sit where a chat field would: tap one to finish the task. They float over the content, which
          softens under them with Home's bottom edge (a light blur and a page-color wash), and rest on the safe area. */}
      <div ref={bar} className="absolute inset-x-0 -bottom-6 isolate z-10 px-3">
        <div aria-hidden className="pointer-events-none absolute -inset-x-4 -top-10 -z-10" style={{ bottom: "calc(-1 * var(--safe-bottom))" }}>
          <EdgeBlur bottom={{ strength: 10, steps: 6, height: "100%", tint: "color-mix(in srgb, var(--ios-page-plain) 70%, transparent)" }} />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          {confirmed ? (
            <motion.div
              key="confirmed"
              role="status"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: DURATION.fast, ease: EASE.decelerate }}
              className="flex min-h-[50px] items-center gap-3"
            >
              <motion.span
                initial={{ scale: 0.4 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", ...SPRING_FAST.bouncy }}
                className="flex size-[34px] shrink-0 items-center justify-center rounded-full bg-(--ios-good) text-white"
              >
                <IconCheck size={18} stroke={3} />
              </motion.span>
              <p className="type-body-large text-(--ios-label)">{confirmed.reply}</p>
            </motion.div>
          ) : asking ? (
            <motion.div key="ask" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: DURATION.fast }}>
              <ChatComposer
                leading={{ label: "Close", icon: <IconX size={22} stroke={2} />, onClick: closeAsk }}
                value={kbd.text}
                onChange={kbd.setText}
                inputRef={kbd.input}
                onFocus={() => kbd.setKb(true)}
                showSend={kbd.kb || kbd.text.length > 0}
                onSend={(t) => onAsk.current(t)}
              />
            </motion.div>
          ) : (
            <motion.div
              key="actions"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: DURATION.instant } }}
              transition={{ duration: DURATION.fast }}
              // Buttons stretch to fill each line, so a wrap reads as rows rather than leftovers. Ask leads, where
              // a chat field's + would sit.
              className="flex flex-wrap gap-2"
            >
              <GlassButton onClick={openAsk} aria-label="Ask a question" icon={<IconMessageCircle size={22} stroke={2} />} />
              {actions.map((o, i) => (
                <GlassButton key={o.label} variant={i === 0 ? "primary" : "secondary"} onClick={() => resolve(o)} className="flex-auto">
                  {o.label}
                </GlassButton>
              ))}
              {others.map((o) => (
                <GlassButton
                  key={o.label}
                  onClick={() => {
                    setUsed((u) => [...u, o.label])
                    answer(o.label, o.reply)
                  }}
                  className="flex-auto"
                >
                  {o.label}
                </GlassButton>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
        <motion.div aria-hidden style={{ height: kbd.lift }} />
      </div>
    </motion.div>
  )
}

function CaughtUp({ onBack }: { onBack: () => void }) {
  return (
    <motion.div {...SWAP} className="flex flex-1 flex-col items-center justify-center gap-4 pb-16 text-center">
      <motion.span
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", ...SPRING_FAST.bouncy, delay: 0.1 }}
        className="flex size-14 items-center justify-center rounded-full bg-(--ios-good) text-white"
      >
        <IconCheck size={28} stroke={3} />
      </motion.span>
      <div>
        <h3 className="type-title-large text-(--ios-label)">You're all caught up</h3>
        <p className="type-body-medium text-(--ios-label-secondary)">Nothing else needs you right now.</p>
      </div>
      <button onClick={onBack} className="flex h-[50px] items-center rounded-full bg-(--ios-fill) px-5 type-body-large-emphasized text-(--ios-accent) transition-transform active:scale-[0.97]">
        Back to Inbox
      </button>
    </motion.div>
  )
}
