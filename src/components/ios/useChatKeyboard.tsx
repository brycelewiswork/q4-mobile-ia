import { useEffect, useRef, useState } from "react"
import { animate, motion, useMotionValue, useTransform } from "motion/react"
import { Keyboard, KEYBOARD_H } from "@/components/ios/Keyboard"
import { SPRING_FAST } from "@/lib/motion"

/**
 * The on-screen keyboard for a chat field: it springs up from the bottom edge, and `lift` is the room the field
 * rises by to sit 8pt above it (from resting on the safe area). Render `keyboard` pinned to the screen's bottom edge.
 * `progress` runs 0 (down) to 1 (up), for anything else that moves with it. `startUp` opens with it already up.
 * Keys type into `text`; return hands it to `onSend`. Put it in a `pointer-events-none` box: slid away, its 332pt of
 * room still covers the field, and only the keys themselves take taps.
 */
export function useChatKeyboard(onSend: (text: string) => void, { startUp = false } = {}) {
  const [kb, setKb] = useState(startUp)
  const [text, setText] = useState("")
  const input = useRef<HTMLInputElement>(null)
  const v = useMotionValue(startUp ? 1 : 0)
  useEffect(() => {
    const a = animate(v, kb ? 1 : 0, { type: "spring", ...SPRING_FAST.snappy })
    if (!kb) input.current?.blur()
    return () => a.stop()
  }, [kb, v])
  const y = useTransform(v, (n) => `${(1 - n) * 100}%`)
  const lift = useTransform(v, (n) => `calc((${KEYBOARD_H + 8}px - var(--safe-bottom)) * ${n})`)
  const words = text.split(/\s+/)
  const last = text.endsWith(" ") ? "" : (words[words.length - 1] ?? "")
  const onKey = (k: string) => {
    if (k === "⌫") setText((t) => t.slice(0, -1))
    else if (k === "\n") {
      if (text.trim()) onSend(text.trim())
    } else setText((t) => t + k)
  }
  const keyboard = (
    <motion.div data-keyboard className="pointer-events-auto" style={{ y }}>
      <Keyboard
        onKey={onKey}
        capitalize={text === "" || /[.!?]\s$/.test(text)}
        suggestions={last ? [`“${last}”`, `${last}s`, `${last}ed`] : []}
        onSuggestion={(w) => setText(text.slice(0, text.length - last.length) + w.replace(/[“”]/g, "") + " ")}
      />
    </motion.div>
  )
  return { kb, setKb, text, setText, input, lift, keyboard, progress: v }
}
