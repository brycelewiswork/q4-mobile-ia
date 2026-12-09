import { useState, type CSSProperties } from "react"
import { DemoSection } from "@/components/DemoSection"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { AngleDial } from "@/components/ui/angle-dial"
import { MorphIcon } from "@/components/ui/morph-icon"
import { ICON_NODES } from "@/lib/icon-nodes"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import type { DemoEntry } from "./types"

// The plugin's eight named directions, clockwise from the top. The adjuster
// starts on one (to-tl); any other angle goes through --gradient-border-angle.
const DIRECTIONS = [
  { key: "t", cls: "gradient-border-to-t", label: "top" },
  { key: "tr", cls: "gradient-border-to-tr", label: "top right" },
  { key: "r", cls: "gradient-border-to-r", label: "right" },
  { key: "br", cls: "gradient-border-to-br", label: "bottom right" },
  { key: "b", cls: "gradient-border-to-b", label: "bottom" },
  { key: "bl", cls: "gradient-border-to-bl", label: "bottom left" },
  { key: "l", cls: "gradient-border-to-l", label: "left" },
  { key: "tl", cls: "gradient-border-to-tl", label: "top left" },
] as const

// Swatches in the shape of the library's own picker: white, a neutral scale,
// black, then one 400-level step of each hue — all from our color tokens.
// Every class is written out in full because Tailwind only generates classes
// it finds literally in the source; the preview uses the same plugin classes
// the Copy button gives you.
const COLORS = [
  { token: "white-100", swatch: "bg-white-100", from: "gradient-border-from-white-100", via: "gradient-border-via-white-100", to: "gradient-border-to-white-100" },
  { token: "neutral-50", swatch: "bg-neutral-50", from: "gradient-border-from-neutral-50", via: "gradient-border-via-neutral-50", to: "gradient-border-to-neutral-50" },
  { token: "neutral-300", swatch: "bg-neutral-300", from: "gradient-border-from-neutral-300", via: "gradient-border-via-neutral-300", to: "gradient-border-to-neutral-300" },
  { token: "neutral-400", swatch: "bg-neutral-400", from: "gradient-border-from-neutral-400", via: "gradient-border-via-neutral-400", to: "gradient-border-to-neutral-400" },
  { token: "neutral-600", swatch: "bg-neutral-600", from: "gradient-border-from-neutral-600", via: "gradient-border-via-neutral-600", to: "gradient-border-to-neutral-600" },
  { token: "neutral-700", swatch: "bg-neutral-700", from: "gradient-border-from-neutral-700", via: "gradient-border-via-neutral-700", to: "gradient-border-to-neutral-700" },
  { token: "neutral-800", swatch: "bg-neutral-800", from: "gradient-border-from-neutral-800", via: "gradient-border-via-neutral-800", to: "gradient-border-to-neutral-800" },
  { token: "neutral-900", swatch: "bg-neutral-900", from: "gradient-border-from-neutral-900", via: "gradient-border-via-neutral-900", to: "gradient-border-to-neutral-900" },
  { token: "black-100", swatch: "bg-black-100", from: "gradient-border-from-black-100", via: "gradient-border-via-black-100", to: "gradient-border-to-black-100" },
  { token: "cyan-400", swatch: "bg-cyan-400", from: "gradient-border-from-cyan-400", via: "gradient-border-via-cyan-400", to: "gradient-border-to-cyan-400" },
  { token: "blue-400", swatch: "bg-blue-400", from: "gradient-border-from-blue-400", via: "gradient-border-via-blue-400", to: "gradient-border-to-blue-400" },
  { token: "indigo-400", swatch: "bg-indigo-400", from: "gradient-border-from-indigo-400", via: "gradient-border-via-indigo-400", to: "gradient-border-to-indigo-400" },
  { token: "purple-400", swatch: "bg-purple-400", from: "gradient-border-from-purple-400", via: "gradient-border-via-purple-400", to: "gradient-border-to-purple-400" },
  { token: "pink-400", swatch: "bg-pink-400", from: "gradient-border-from-pink-400", via: "gradient-border-via-pink-400", to: "gradient-border-to-pink-400" },
  { token: "red-400", swatch: "bg-red-400", from: "gradient-border-from-red-400", via: "gradient-border-via-red-400", to: "gradient-border-to-red-400" },
  { token: "orange-400", swatch: "bg-orange-400", from: "gradient-border-from-orange-400", via: "gradient-border-via-orange-400", to: "gradient-border-to-orange-400" },
  { token: "yellow-400", swatch: "bg-yellow-400", from: "gradient-border-from-yellow-400", via: "gradient-border-via-yellow-400", to: "gradient-border-to-yellow-400" },
  { token: "green-400", swatch: "bg-green-400", from: "gradient-border-from-green-400", via: "gradient-border-via-green-400", to: "gradient-border-to-green-400" },
  { token: "mint-400", swatch: "bg-mint-400", from: "gradient-border-from-mint-400", via: "gradient-border-via-mint-400", to: "gradient-border-to-mint-400" },
  { token: "teal-400", swatch: "bg-teal-400", from: "gradient-border-from-teal-400", via: "gradient-border-via-teal-400", to: "gradient-border-to-teal-400" },
  { token: "brown-400", swatch: "bg-brown-400", from: "gradient-border-from-brown-400", via: "gradient-border-via-brown-400", to: "gradient-border-to-brown-400" },
] as const

type Color = (typeof COLORS)[number]["token"]
type Stop = "from" | "via" | "to"
const STOPS: Stop[] = ["from", "via", "to"]
const colorOf = (c: Color) => COLORS.find((x) => x.token === c)!

/** The library's homepage example: a quiet white sheen. */
const START = { direction: 7, stops: { from: "white-100", via: "neutral-50", to: "white-100" } as Record<Stop, Color> }

function GradientBorderAdjuster() {
  // Starts on the plugin's named direction (to-tl), like the library's own
  // adjuster; turning the dial switches to a continuous angle in degrees.
  const [direction] = useState(START.direction)
  const [angle, setAngle] = useState<number | null>(null)
  const [stops, setStops] = useState(START.stops)
  const [active, setActive] = useState<Stop>("via")
  const [positions, setPositions] = useState<number[]>([0, 50, 100])
  const [copied, setCopied] = useState(false)

  const dir = DIRECTIONS[direction]
  const angleClass = angle === null ? dir.cls : `[--gradient-border-angle:${angle}deg]`
  const stopClasses = [colorOf(stops.from).from, colorOf(stops.via).via, colorOf(stops.to).to].join(" ")
  // The plugin's classes have no stop positions; when a stop moves, add its
  // documented full-gradient override, built from the same variables.
  const [f, v, t] = positions
  const moved = f !== 0 || v !== 50 || t !== 100
  const gradient = `linear-gradient(var(--gradient-border-angle),var(--gradient-border-from) ${f}%,var(--gradient-border-via) ${v}%,var(--gradient-border-to) ${t}%)`
  const classes = `gradient-border ${angleClass} ${stopClasses}${moved ? ` [--gradient-border:${gradient.replaceAll(" ", "_")}]` : ""}`
  // Tailwind can't generate that override at runtime, so the preview sets the
  // same value inline; the copied string is what works in code.
  const previewStyle =
    moved || angle !== null
      ? ({
          ...(angle !== null ? { "--gradient-border-angle": `${angle}deg` } : {}),
          ...(moved ? { "--gradient-border": gradient } : {}),
        } as CSSProperties)
      : undefined

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(classes)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {
      // Clipboard can be blocked (insecure origin, permissions); the string is selectable.
    }
  }

  return (
    <div className="flex flex-col gap-stack-s">
      <div className="flex min-h-48 flex-wrap items-center justify-center gap-gutter-m rounded-xl bg-fill-secondary p-inset-l">
        <Button variant="outline" size="lg" gradientBorder={classes} style={previewStyle}>
          Preview
        </Button>
        <Card gradientBorder={classes} style={previewStyle} className="w-56">
          <CardHeader>
            <CardTitle>Card</CardTitle>
            <CardDescription>The same border on a component.</CardDescription>
          </CardHeader>
        </Card>
      </div>

      <div className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-inline-s gap-y-stack-xs">
        <span className="text-caption text-label-secondary">Stops</span>
        <div className={cn("flex flex-col gap-stack-2xs", stopClasses)}>
          <ToggleGroup
            value={[active]}
            onValueChange={(next) => {
              const stop = next[0] as Stop | undefined
              if (stop) setActive(stop)
            }}
            className="bg-surface-tertiary p-[3px]"
          >
            {STOPS.map((s) => (
              <ToggleGroupItem key={s} value={s} className="px-3">
                {s}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {/* The stop classes on the wrapper set --gradient-border-from/via/to; the track paints with them. */}
          <Slider
            value={positions}
            onValueChange={(next, thumb) => {
              setPositions(next)
              setActive(STOPS[thumb])
            }}
            thumbLabels={["From position", "Via position", "To position"]}
            selectedThumb={STOPS.indexOf(active)}
            trackClassName="data-horizontal:h-2 inset-ring-1 inset-ring-stroke-faint"
            trackStyle={{
              background: `linear-gradient(to right, var(--gradient-border-from) ${f}%, var(--gradient-border-via) ${v}%, var(--gradient-border-to) ${t}%)`,
            }}
          />
        </div>

        <span className="text-caption text-label-secondary">Angle</span>
        <div className="flex items-center gap-inline-xs">
          <AngleDial value={angle ?? direction * 45} onValueChange={setAngle} aria-label="Gradient angle" />
          <span className="font-mono text-xs text-label-secondary">{angle === null ? `to-${dir.key}` : `${angle}°`}</span>
        </div>

        <span className="self-start pt-3 text-caption text-label-secondary">Color</span>
        <ToggleGroup
          value={[stops[active]]}
          onValueChange={(next) => {
            const c = next[0] as Color | undefined
            if (c) setStops((prev) => ({ ...prev, [active]: c }))
          }}
          spacing={0}
          className="flex-wrap overflow-visible"
        >
          {COLORS.map(({ token: c, swatch }) => (
            <ToggleGroupItem key={c} value={c} aria-label={`${active} ${c}`} className="size-11 rounded-full! px-0">
              <span className={cn("size-6 rounded-full ring-1 ring-stroke-faint ring-inset", swatch)} />
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex items-center gap-inline-s rounded-lg bg-surface p-inset-xs pl-inset-s inset-ring-1 inset-ring-stroke-faint">
        <code className="min-w-0 flex-1 truncate font-mono text-xs text-label">{classes}</code>
        <Button size="sm" variant="ghost" onClick={copy}>
          <MorphIcon icon={copied ? ICON_NODES.check : ICON_NODES.copy} size={14} />
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
    </div>
  )
}

function GradientBorderDemo() {
  return (
    <DemoSection title="Gradient borders" lib="gradient-border-plugin" docsUrl="https://gradient-border.floriankiem.com/">
      <p className="text-body text-label-secondary">
        Every component takes a <code>gradientBorder</code> prop: <code>true</code> for the plugin's
        default, or the classes the adjuster builds.
      </p>
      <GradientBorderAdjuster />
      <div className="flex flex-wrap items-center gap-gutter-xs">
        <span className="text-caption text-label-secondary">
          <code>gradientBorder</code> (default)
        </span>
        <Button variant="outline" gradientBorder>
          Button
        </Button>
        <Badge variant="secondary" gradientBorder>
          Badge
        </Badge>
      </div>
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "gradient-border-plugin",
  role: "gradient borders",
  docsUrl: "https://gradient-border.floriankiem.com/",
  Component: GradientBorderDemo,
}
export default entry
