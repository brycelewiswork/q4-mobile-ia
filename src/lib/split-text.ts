import { useEffect, useRef, type RefObject } from "react"
import { splitText, type TextSplit } from "kugiri"

type SplitOptions = NonNullable<Parameters<typeof splitText>[1]>

/**
 * Splits an element's text with kugiri (lines, words, chars, exactly as the
 * browser painted them) and keeps the split current.
 *
 * - Splits after fonts load, so the lines match the final paint.
 * - kugiri's split is a snapshot: when the element's width changes, this
 *   reverts and splits again (no `onSplit`, so a reveal doesn't replay).
 * - Reverts on unmount and before every re-split.
 *
 * kugiri rewrites the DOM React rendered, so the target's children must be
 * static. Key the target on anything that changes its text, so React remounts
 * it rather than patching split markup.
 */
export function useSplitText<T extends HTMLElement>(
  ref: RefObject<T | null>,
  options: SplitOptions,
  onSplit?: (split: TextSplit) => void,
): RefObject<TextSplit | null> {
  const split = useRef<TextSplit | null>(null)
  const onSplitRef = useRef(onSplit)
  onSplitRef.current = onSplit
  const key = JSON.stringify(options)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const opts = JSON.parse(key) as SplitOptions
    let cancelled = false
    let width = el.clientWidth
    let frame = 0

    const observer = new ResizeObserver(() => {
      if (!split.current || el.clientWidth === width) return
      width = el.clientWidth
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        split.current?.revert()
        split.current = splitText(el, opts)
      })
    })

    document.fonts.ready.then(() => {
      if (cancelled) return
      split.current = splitText(el, opts)
      width = el.clientWidth
      observer.observe(el)
      onSplitRef.current?.(split.current)
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      split.current?.revert()
      split.current = null
    }
  }, [ref, key])

  return split
}
