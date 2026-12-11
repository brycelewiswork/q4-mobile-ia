import { useEffect, useRef, useState, type ReactNode, type Ref } from "react"
import { AnimatePresence, motion, useMotionValueEvent } from "motion/react"
import { IconMicrophone, IconPlus } from "@tabler/icons-react"
import { A2uiCard, type A2uiCardSpec } from "@/components/ios/A2uiCard"
import { Reactable } from "@/components/ios/Reactions"
import { IosGlass } from "@/components/ios/IosGlass"
import { useChatKeyboard } from "@/components/ios/useChatKeyboard"
import { DURATION, EASE } from "@/lib/motion"
import type { InboxTarget } from "@/data/inbox"
import { inboxConvo, type ChatOption } from "@/data/inboxChat"
import { useRequestsStore } from "@/store/useRequestsStore"

type Msg =
  | { id: number; role: "ai"; paragraphs: string[] }
  | { id: number; role: "card"; spec: A2uiCardSpec }
  | { id: number; role: "options"; options: ChatOption[] }
  | { id: number; role: "user"; text: string }

/** Figma 408:44342: assistant bubble, #777 hard-light over the page (reads as a soft gray), 25pt continuous corners. */
export function AiBubble({ paragraphs }: { paragraphs: string[] }) {
  return (
    <div className="relative max-w-[330px] px-[14px] py-3">
      <span aria-hidden className="absolute inset-0 rounded-[25px] bg-(--ios-bubble-ai) [mix-blend-mode:var(--ios-bubble-ai-blend)]" />
      <div className="relative flex flex-col gap-3 type-body-large text-(--ios-label)">
        {paragraphs.map((p) => <p key={p}>{p}</p>)}
      </div>
    </div>
  )
}

/** Your bubble: purple/50 with the two-dot tail at the bottom right (from the Figma bubble shape). */
export function UserBubble({ text }: { text: string }) {
  return (
    <div className="relative max-w-[305px] self-end rounded-[25px] bg-(--ios-bubble-user) px-[14px] py-3">
      <span aria-hidden className="absolute bottom-0 right-0 size-4 rounded-full bg-(--ios-bubble-user)" />
      <span aria-hidden className="absolute -bottom-[8.4px] -right-[9px] size-[10px] rounded-full bg-(--ios-bubble-user)" />
      <p className="relative type-body-large text-(--ios-label)">{text}</p>
    </div>
  )
}

function Options({ options, onPick }: { options: ChatOption[]; onPick: (o: ChatOption) => void }) {
  return (
    <div className="flex flex-wrap gap-3">
      {options.map((o) => (
        <button
          key={o.label}
          onClick={() => onPick(o)}
          className="flex h-[50px] items-center rounded-full bg-(--ios-fill) px-5 type-body-large-emphasized text-(--ios-accent) active:opacity-60"
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** The three dots while the assistant is "writing". */
export function Typing() {
  return (
    <div className="relative w-fit px-[14px] py-4">
      <span aria-hidden className="absolute inset-0 rounded-[25px] bg-(--ios-bubble-ai) [mix-blend-mode:var(--ios-bubble-ai-blend)]" />
      <span className="relative flex gap-1" aria-label="Assistant is writing">
        {[0, 1, 2].map((i) => (
          <motion.span key={i} className="size-2 rounded-full bg-(--ios-label-secondary)" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.15 }} />
        ))}
      </span>
    </div>
  )
}

/**
 * What an inbox row opens (Figma 408:44342): the assistant explains the item, shows A2UI cards for context, and
 * offers what you can do. An option that decides the item writes to the inbox store, so the list behind updates.
 */
export function InboxChat({ target, keyboardUp }: { target: InboxTarget; /** Opens with the keyboard already up (it carries on from the Inbox field). */ keyboardUp?: boolean }) {
  const decided = useRequestsStore((s) => s.decided[target.id])
  const done = useRequestsStore((s) => s.done[target.id])
  const decide = useRequestsStore((s) => s.decide)
  const setDone = useRequestsStore((s) => s.setDone)
  const nextId = useRef(0)
  const id = () => nextId.current++

  // Built once on open: later decisions are told in the thread, not by rewriting its start.
  const [convo] = useState(() => inboxConvo(target, decided ?? (done ? "done" : undefined)))
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [typing, setTyping] = useState(true)
  const { kb, setKb, text, setText, input, lift, keyboard, progress } = useChatKeyboard((t) => send(t), { startUp: keyboardUp })
  useEffect(() => {
    if (keyboardUp) input.current?.focus({ preventScroll: true })
    // eslint-disable-next-line react/exhaustive-deps
  }, [])
  const scroller = useRef<HTMLDivElement>(null)
  // Populates like the assistant is answering: a beat of typing, then the explanation, cards and options in turn.
  useEffect(() => {
    // A question asked from the Inbox's own field is already on screen as your bubble when the page opens.
    setMsgs(convo.question ? [{ id: id(), role: "user", text: convo.question }] : [])
    const parts: Msg[] = [
      { id: id(), role: "ai", paragraphs: convo.intro },
      ...convo.cards.map((spec): Msg => ({ id: id(), role: "card", spec })),
      ...(convo.options.length ? [{ id: id(), role: "options" as const, options: convo.options }] : []),
    ]
    const timers = [window.setTimeout(() => setTyping(false), 700)]
    parts.forEach((p, i) => timers.push(window.setTimeout(() => setMsgs((m) => [...m, p]), 700 + i * 220)))
    return () => timers.forEach(clearTimeout)
    // eslint-disable-next-line react/exhaustive-deps
  }, [])

  // As the keyboard rises the thread's room shrinks from the bottom: it rides up with it, so the latest messages stay
  // in view above the field rather than going under it.
  useMotionValueEvent(progress, "change", () => {
    const el = scroller.current
    if (el && kb) el.scrollTop = el.scrollHeight
  })

  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" })
  }, [msgs, typing])

  const reply = (t: string) => {
    setTyping(true)
    window.setTimeout(() => {
      setTyping(false)
      setMsgs((m) => [...m, { id: id(), role: "ai", paragraphs: [t] }])
    }, 800)
  }
  const pick = (o: ChatOption) => {
    if (o.effect === "approve") decide(target.id, "approved")
    if (o.effect === "decline") decide(target.id, "declined")
    if (o.effect === "done") setDone(target.id, true)
    // The options become your reply. One that settles the item ends there; any other comes back without itself.
    setMsgs((m) => [...m.filter((x) => x.role !== "options"), { id: id(), role: "user", text: o.label }])
    const shown = msgs.find((x) => x.role === "options")
    const remaining = o.effect || !shown || shown.role !== "options" ? [] : shown.options.filter((x) => x.label !== o.label)
    setTyping(true)
    window.setTimeout(() => {
      setTyping(false)
      setMsgs((m) => [...m, { id: id(), role: "ai", paragraphs: [o.reply] }, ...(remaining.length ? [{ id: id(), role: "options" as const, options: remaining }] : [])])
    }, 800)
  }
  const send = (t: string) => {
    setText("")
    setMsgs((m) => [...m, { id: id(), role: "user", text: t }])
    reply(`Good question. I'm checking ${target.location}'s schedule and timecards for that now.`)
  }
  return (
    <>
      <div ref={scroller} onPointerDown={() => setKb(false)} className="-mx-4 min-h-0 flex-1 overflow-y-auto pb-6 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex flex-col gap-3 px-[30px]">
          <AnimatePresence initial={false}>
            {msgs.map((m) => (
              <motion.div
                key={m.id}
                initial={{ opacity: 0, y: 8, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                transition={{ duration: DURATION.normal, ease: EASE.decelerate }}
                // Figma: 24pt between your turn and the assistant's, 12pt inside the assistant's.
                className={m.role === "user" ? "flex flex-col py-3" : "flex flex-col"}
              >
                {m.role === "ai" && (
                  <Reactable label={m.paragraphs.join(" ")} mine={false} bubbleClassName="rounded-[25px]">
                    <AiBubble paragraphs={m.paragraphs} />
                  </Reactable>
                )}
                {m.role === "card" && <A2uiCard spec={m.spec} />}
                {m.role === "options" && <Options options={m.options} onPick={pick} />}
                {m.role === "user" && (
                  <Reactable label={m.text} mine bubbleClassName="rounded-[25px]" chipsClassName="pr-4 pt-2">
                    <UserBubble text={m.text} />
                  </Reactable>
                )}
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

      {/* Figma "small input": 28pt from the edges (the page gives 16, this 12). It drops past the page's 24pt bottom
          padding to rest on the safe area, like the Inbox field. */}
      <div className="-mb-6 shrink-0 px-3 pt-1">
        <ChatComposer onSend={send} value={text} onChange={setText} inputRef={input} onFocus={() => setKb(true)} showSend={kb || text.length > 0} />
        <motion.div aria-hidden style={{ height: lift }} />
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10">{keyboard}</div>
    </>
  )
}

/**
 * Figma "small input" (408:44342): a glass + and a glass field with the send button inside. Holds its own text and
 * hands over what was sent. The caller places it (28pt from the screen edges in the Figma).
 */
export function ChatComposer({ onSend, leading, onActivate, value, onChange, inputRef, onFocus, showSend, mic }: {
  onSend?: (text: string) => void
  /** A microphone at the field's right end, for asking out loud. It gives way to Send once there's something to send. */
  mic?: boolean
  /** The glass button left of the field. Defaults to Attach (+). */
  leading?: { label: string; icon: ReactNode; onClick: () => void }
  /** The field is a button that opens somewhere else to type (the Inbox's field opens a new chat). No send button. */
  onActivate?: () => void
  /** Controlled text, for a caller that types into it from the on-screen keyboard. */
  value?: string
  onChange?: (text: string) => void
  inputRef?: Ref<HTMLInputElement>
  /** Focusing the field: the caller raises its keyboard. The OS keyboard stays down (inputMode none). */
  onFocus?: () => void
  /** Whether the send button shows. Defaults to while the field is focused or has text. */
  showSend?: boolean
}) {
  const [own, setOwn] = useState("")
  const [focused, setFocused] = useState(false)
  const text = value ?? own
  const setText = onChange ?? setOwn
  const send = () => {
    const t = text.trim()
    if (!t) return
    setText("")
    onSend?.(t)
  }
  const sendShown = !onActivate && (showSend ?? (focused || text.length > 0))
  return (
    <div className="flex items-start gap-3">
      <IosGlass size="small" radius={28} className="flex size-12 shrink-0 items-center justify-center">
        <button type="button" aria-label={leading?.label ?? "Attach"} onClick={leading?.onClick} className="flex size-12 items-center justify-center rounded-full text-(--ios-label) active:opacity-60">
          {leading?.icon ?? <IconPlus size={24} stroke={2} />}
        </button>
      </IosGlass>
      <IosGlass size="small" radius={28} className="flex h-12 min-w-0 flex-1 items-center">
        {onActivate ? (
          <button type="button" onClick={onActivate} className="flex h-full w-full items-center rounded-full pl-4 pr-4 text-left type-body-large text-(--ios-placeholder)">
            Ask anything
          </button>
        ) : (
          <form
            className="flex h-full w-full items-center pl-4 pr-[6px]"
            onSubmit={(e) => {
              e.preventDefault()
              send()
            }}
          >
            <input
              ref={inputRef}
              value={text}
              inputMode={onFocus ? "none" : undefined}
              onChange={(e) => setText(e.target.value)}
              onFocus={() => {
                setFocused(true)
                onFocus?.()
              }}
              onBlur={() => setFocused(false)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Ask anything"
              aria-label="Ask anything"
              className="h-full min-w-0 flex-1 bg-transparent type-body-large text-(--ios-label) outline-none placeholder:text-(--ios-placeholder)"
            />
            {/* Comes in once you're typing: it grows its room open beside the field rather than popping in. */}
            <AnimatePresence initial={false}>
              {sendShown && (
                <motion.div
                  key="send"
                  className="flex shrink-0 justify-end overflow-hidden"
                  initial={{ width: 0, opacity: 0, scale: 0.9 }}
                  animate={{ width: 54, opacity: 1, scale: 1 }}
                  exit={{ width: 0, opacity: 0, scale: 0.9 }}
                  transition={{ duration: DURATION.fast, ease: EASE.decelerate }}
                >
                  <button
                    type="submit"
                    aria-label="Send"
                    onPointerDown={(e) => e.preventDefault()}
                    className="relative flex h-10 w-[50px] shrink-0 items-center justify-center rounded-full bg-[linear-gradient(to_bottom,#290052_16.25%,#29005273)] shadow-[inset_-1px_2px_8px_-3px_#7a7a7a,inset_3px_-6px_18px_-10px_#bebebe] active:opacity-80"
                  >
                    <img src="/phone/chat-send.svg" alt="" className="size-4" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
            {/* Dictation: only while there's nothing to send, so it and Send share the field's right end. No voice input yet. */}
            {mic && !sendShown && (
              <button type="button" aria-label="Dictate" onPointerDown={(e) => e.preventDefault()} className="flex size-11 shrink-0 items-center justify-center rounded-full text-(--ios-label-secondary) active:opacity-60">
                <IconMicrophone size={22} stroke={2} />
              </button>
            )}
          </form>
        )}
      </IosGlass>
    </div>
  )
}
