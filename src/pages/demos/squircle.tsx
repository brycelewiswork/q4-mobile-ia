import * as React from "react"
import { useState } from "react"
import { SmoothCorners } from "@lisse/react"
import { DemoSection } from "@/components/DemoSection"
import {
  Squircle,
  SQUIRCLE_RADIUS,
  buildShadow,
  type CurveType,
} from "@/components/squircle"
import { SHADOW_TIERS } from "@/lib/shadows"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { DemoEntry } from "./types"

const CURVES: CurveType[] = ["squircle", "superellipse", "clothoid", "arc"]
const BORDER_STYLES = ["solid", "dashed", "dotted", "gradient"] as const
type BorderStyleKey = (typeof BORDER_STYLES)[number]

// ---------------------------------------------------------------------------
// Layout pieces. Every subsection shares the same rhythm: title + one-line
// description, the demo, then controls. Three type sizes only: text-body for
// titles, text-caption for descriptions and control labels, mono xs for
// values and tile labels.
// ---------------------------------------------------------------------------

function Subsection({
  title,
  description,
  children,
}: {
  title: string
  description: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-stack-s border-t border-stroke-faint pt-stack-m first:border-t-0 first:pt-0">
      <div className="flex flex-col gap-stack-3xs">
        <h3 className="text-body font-medium text-label">{title}</h3>
        <p className="text-caption text-label-secondary">{description}</p>
      </div>
      {children}
    </div>
  )
}

function TileLabel({ children }: { children: React.ReactNode }) {
  return <span className="font-mono text-xs text-label-secondary">{children}</span>
}

function SliderRow({
  label,
  value,
  display,
  min,
  max,
  step,
  onChange,
}: {
  label: string
  value: number
  display: string
  min: number
  max: number
  step: number
  onChange: (v: number) => void
}) {
  return (
    <label className="grid grid-cols-[7rem_1fr_3rem] items-center gap-inline-s">
      <span className="text-caption text-label-secondary">{label}</span>
      <Slider
        min={min}
        max={max}
        step={step}
        value={[value]}
        onValueChange={(v) => onChange(Array.isArray(v) ? v[0] : v)}
      />
      <span className="text-right font-mono text-xs text-label">{display}</span>
    </label>
  )
}

// ---------------------------------------------------------------------------
// Subsections
// ---------------------------------------------------------------------------

function SmoothingComparison() {
  const [smoothing, setSmoothing] = useState(0.6)
  return (
    <Subsection
      title="Smoothing"
      description="The same 14px radius as a circular border-radius and as a squircle. Drag smoothing to 0 and the two match."
    >
      <div className="grid gap-gutter-s sm:grid-cols-2">
        <div className="flex h-32 items-end rounded-xl bg-label/10 p-inset-s">
          <TileLabel>border-radius</TileLabel>
        </div>
        <Squircle
          as="div"
          cornerRadius={SQUIRCLE_RADIUS.xl}
          cornerSmoothing={smoothing}
          className="flex h-32 items-end bg-label/10 p-inset-s"
        >
          <TileLabel>squircle · {smoothing.toFixed(2)}</TileLabel>
        </Squircle>
      </div>
      <SliderRow
        label="Smoothing"
        value={smoothing}
        display={smoothing.toFixed(2)}
        min={0}
        max={1}
        step={0.05}
        onChange={setSmoothing}
      />
    </Subsection>
  )
}

function InComponents() {
  return (
    <Subsection
      title="In components"
      description="Buttons, badges and cards are squircled by default, with outlines drawn inside the shape so the clip doesn't cut them."
    >
      <div className="flex flex-wrap items-center gap-gutter-xs">
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline" size="sm">Outline</Button>
        <Badge>Badge</Badge>
        <Badge variant="secondary">Secondary</Badge>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Card</CardTitle>
          <CardDescription>
            The corners ease into the straight edges instead of meeting them at a hard arc.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-12 rounded-md bg-label/5" />
        </CardContent>
      </Card>
    </Subsection>
  )
}

function CurveFamilies() {
  const [radius, setRadius] = useState<number>(SQUIRCLE_RADIUS["3xl"])
  return (
    <Subsection
      title="Curve families"
      description={
        <>
          Pick one with the <code>curve</code> prop. Squircle is the default, matching Figma and iOS.
        </>
      }
    >
      <div className="grid grid-cols-2 gap-gutter-s sm:grid-cols-4">
        {CURVES.map((curve) => (
          <Squircle
            key={curve}
            as="div"
            cornerRadius={radius}
            curve={curve}
            className="flex aspect-square items-end bg-label/10 p-inset-s"
          >
            <TileLabel>{curve}</TileLabel>
          </Squircle>
        ))}
      </div>
      <SliderRow
        label="Radius"
        value={radius}
        display={`${radius}px`}
        min={0}
        max={64}
        step={1}
        onChange={setRadius}
      />
    </Subsection>
  )
}

function SvgBorders() {
  const [style, setStyle] = useState<BorderStyleKey>("gradient")
  const border =
    style === "gradient"
      ? {
          width: 2,
          opacity: 1,
          color: {
            type: "linear" as const,
            angle: 135,
            stops: [
              { offset: 0, color: "#5e5ce6" },
              { offset: 1, color: "#ff375f" },
            ],
          },
        }
      : { width: 2, opacity: 1, color: "#8e8e93", style }
  return (
    <Subsection
      title="SVG borders"
      description={
        <>
          Lisse's <code>&lt;SmoothCorners&gt;</code> traces the border along the curve, so dashed,
          dotted and gradient strokes work. Use it for decorative surfaces that need one.
        </>
      }
    >
      <div className="grid gap-gutter-s sm:grid-cols-2">
        <SmoothCorners
          corners={{ radius: SQUIRCLE_RADIUS["2xl"], smoothing: 0.6 }}
          autoEffects={false}
          innerBorder={border}
          className="flex h-32 items-end bg-label/5 p-inset-s"
        >
          <TileLabel>{style}</TileLabel>
        </SmoothCorners>
      </div>
      <div className="grid grid-cols-[7rem_1fr] items-center gap-inline-s">
        <span className="text-caption text-label-secondary">Style</span>
        <ToggleGroup
          value={[style]}
          onValueChange={(v) => {
            const next = v[0] as BorderStyleKey | undefined
            if (next) setStyle(next)
          }}
          className="w-fit bg-surface-tertiary p-[3px]"
        >
          {BORDER_STYLES.map((s) => (
            <ToggleGroupItem key={s} value={s} className="px-2.5 capitalize">
              {s}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
    </Subsection>
  )
}

function ShadowTile({ shadow, label }: { shadow: string; label: string }) {
  return (
    <Squircle
      as="div"
      cornerRadius={SQUIRCLE_RADIUS.xl}
      shadow={shadow}
      shadowClassName="block w-full"
      className="flex h-20 items-end rounded-xl bg-surface-secondary p-inset-s inset-ring-1 inset-ring-stroke-faint/10"
    >
      <TileLabel>{label}</TileLabel>
    </Squircle>
  )
}

function ShadowPresets() {
  return (
    <Subsection
      title="Shadow presets"
      description={
        <>
          The seven elevation tiers, the same ones as Tailwind's <code>shadow-2xs</code> to{" "}
          <code>shadow-2xl</code>. Tune them on <code>/shadows</code>. The shadow follows the
          squircle outline, spread included.
        </>
      }
    >
      <div className="grid grid-cols-2 gap-gutter-s sm:grid-cols-4">
        {SHADOW_TIERS.map((key) => (
          <ShadowTile key={key} shadow={key} label={key} />
        ))}
      </div>
    </Subsection>
  )
}

function ShadowDirectional() {
  const [elevation, setElevation] = useState(3)
  const [direction, setDirection] = useState(0)
  const [tinted, setTinted] = useState(false)
  const shadow = buildShadow({
    elevation,
    direction,
    color: tinted ? "rgba(59, 130, 246, 0.4)" : undefined,
  })

  return (
    <Subsection
      title="Directional shadows"
      description={
        <>
          <code>buildShadow()</code> sets the light angle, elevation and tint for any custom shadow.
        </>
      }
    >
      <div className="grid gap-gutter-m sm:grid-cols-[12rem_1fr] sm:items-center">
        <ShadowTile shadow={shadow} label={`${direction}° · ${elevation}`} />
        <div className="flex flex-col gap-stack-xs">
          <SliderRow
            label="Direction"
            value={direction}
            display={`${direction}°`}
            min={0}
            max={360}
            step={5}
            onChange={setDirection}
          />
          <SliderRow
            label="Elevation"
            value={elevation}
            display={String(elevation)}
            min={0.5}
            max={5}
            step={0.5}
            onChange={setElevation}
          />
          <label className="grid grid-cols-[7rem_1fr] items-center gap-inline-s">
            <span className="text-caption text-label-secondary">Blue tint</span>
            <input
              type="checkbox"
              checked={tinted}
              onChange={(e) => setTinted(e.target.checked)}
              className="size-4 accent-blue-500"
            />
          </label>
        </div>
      </div>
    </Subsection>
  )
}

function SquircleDemo() {
  return (
    <DemoSection title="Apple-style squircles" lib="@lisse/core" docsUrl="https://corne.rs/">
      <p className="text-body text-label-secondary">
        Corners that ease into their edges the way iOS does, instead of meeting them at a circular
        arc. Every component in the template uses them through <code>&lt;Squircle&gt;</code> or{" "}
        <code>useSquircle</code>, powered by Lisse.
      </p>
      <div className="flex flex-col gap-stack-m">
        <SmoothingComparison />
        <InComponents />
        <CurveFamilies />
        <SvgBorders />
        <ShadowPresets />
        <ShadowDirectional />
      </div>
    </DemoSection>
  )
}

const entry: DemoEntry = {
  lib: "Lisse",
  role: "squircles",
  docsUrl: "https://corne.rs/",
  Component: SquircleDemo,
}
export default entry
