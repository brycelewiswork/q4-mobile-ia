import { useState } from "react"
import { DemoSection } from "@/components/DemoSection"
import { Button } from "@/components/ui/button"
import { MorphIcon } from "@/components/ui/morph-icon"
import { Slider } from "@/components/ui/slider"
import { ICON_NODES, type IconNodeName } from "@/lib/icon-nodes"
import type { DemoEntry } from "./types"

const PAIRS: { from: IconNodeName; to: IconNodeName; label: string }[] = [
  { from: "menu", to: "x", label: "Menu" },
  { from: "playerPlay", to: "playerPause", label: "Play" },
  { from: "sun", to: "moon", label: "Theme" },
  { from: "copy", to: "check", label: "Copy" },
  { from: "eye", to: "eyeOff", label: "Visibility" },
  { from: "heart", to: "heartFilled", label: "Like" },
]

function MorphToggle({ from, to, label }: (typeof PAIRS)[number]) {
  const [on, setOn] = useState(false)
  return (
    <Button
      variant="outline"
      size="icon-lg"
      aria-label={label}
      aria-pressed={on}
      onClick={() => setOn((v) => !v)}
      className="size-11"
    >
      <MorphIcon icon={ICON_NODES[on ? to : from]} size={20} />
    </Button>
  )
}

function MorphiconsDemo() {
  const [progress, setProgress] = useState(0.5)
  return (
    <DemoSection title="Morphicons" lib="morphicons" docsUrl="https://www.morphicons.com/docs">
      <p className="text-body text-label-secondary">
        Icons that morph into the next one instead of swapping. Use{" "}
        <code>&lt;MorphIcon icon={"{…}"} /&gt;</code> wherever an icon changes on state, with data
        from <code>ICON_NODES</code>. Respects reduced motion.
      </p>

      <div className="flex flex-wrap gap-gutter-xs">
        {PAIRS.map((p) => (
          <MorphToggle key={p.label} {...p} />
        ))}
      </div>

      <div className="grid grid-cols-[auto_minmax(0,1fr)_3rem] items-center gap-inline-s">
        <MorphIcon from={ICON_NODES.menu} to={ICON_NODES.x} progress={progress} size={28} />
        <Slider
          min={0}
          max={1}
          step={0.01}
          value={[progress]}
          onValueChange={(v) => setProgress(v[0])}
          thumbLabels={["Morph progress"]}
        />
        <span className="text-right font-mono text-xs text-label-secondary">{progress.toFixed(2)}</span>
      </div>
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "morphicons",
  role: "icon morphing",
  docsUrl: "https://www.morphicons.com/docs",
  Component: MorphiconsDemo,
}
export default entry
