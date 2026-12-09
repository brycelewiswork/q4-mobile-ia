import { useRef, useState } from "react"
import { useReducedMotion } from "motion/react"
import type { TextSplit } from "kugiri"
import { DemoSection } from "@/components/DemoSection"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DURATION, EASE } from "@/lib/motion"
import { useSplitText } from "@/lib/split-text"
import type { DemoEntry } from "./types"

type Unit = "lines" | "words" | "chars"

// Stagger per unit: kugiri's README uses 100ms between lines and 30ms between
// words; chars reuse the word step.
const STAGGER: Record<Unit, number> = { lines: 100, words: 30, chars: 30 }
const EASING = `cubic-bezier(${EASE.apple.join(",")})`

function Reveal({ unit }: { unit: Unit }) {
  const ref = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()

  useSplitText(ref, { type: [unit], mask: { lines: ".25em" } }, (split: TextSplit) => {
    if (reduced) return
    const units = split[unit]
    const reveal = units.map((el, i) =>
      el.animate([{ transform: "translateY(110%)", opacity: 0 }, { transform: "none", opacity: 1 }], {
        duration: DURATION.slower * 1000,
        delay: i * STAGGER[unit],
        easing: EASING,
        fill: "backwards",
      }),
    )
    // The mask clips at rest too (descenders, focus rings): drop it once revealed.
    Promise.all(reveal.map((a) => a.finished))
      .then(() => split.masks.forEach((m) => (m.style.clipPath = "none")))
      .catch(() => {})
  })

  return (
    <div ref={ref} className="space-y-stack-xs">
      <p className="text-heading text-balance text-label">Type that rises line by line</p>
      <p className="max-w-prose text-body text-label-secondary">
        The split follows the lines the browser already drew, so balanced headings, hyphenation and
        right-to-left text come out exactly as painted. Resize the window and it splits again
        without replaying.
      </p>
    </div>
  )
}

function KugiriDemo() {
  const [unit, setUnit] = useState<Unit>("lines")
  const [run, setRun] = useState(0)
  return (
    <DemoSection title="Text split" lib="kugiri" docsUrl="https://edoardolunardi.github.io/kugiri/">
      <p className="text-body text-label-secondary">
        Splits text into lines, words or characters where the browser broke it, for reveals. Use{" "}
        <code>useSplitText(ref, options, onSplit)</code> from <code>@/lib/split-text</code>.
      </p>
      <div className="flex flex-wrap items-center gap-gutter-xs">
        <ToggleGroup
          value={[unit]}
          onValueChange={(next) => next[0] && setUnit(next[0] as Unit)}
          className="bg-surface-tertiary p-[3px]"
        >
          <ToggleGroupItem value="lines" className="px-3">Lines</ToggleGroupItem>
          <ToggleGroupItem value="words" className="px-3">Words</ToggleGroupItem>
          <ToggleGroupItem value="chars" className="px-3">Characters</ToggleGroupItem>
        </ToggleGroup>
        <Button variant="outline" size="sm" onClick={() => setRun((r) => r + 1)} className="relative after:absolute after:-inset-2">
          Replay
        </Button>
      </div>
      {/* Keyed so Replay and a new unit remount the text fresh. */}
      <Reveal key={`${unit}-${run}`} unit={unit} />
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "kugiri",
  role: "text splitting for reveals",
  docsUrl: "https://edoardolunardi.github.io/kugiri/",
  Component: KugiriDemo,
}
export default entry
