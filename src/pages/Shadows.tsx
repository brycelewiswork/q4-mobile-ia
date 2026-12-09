import { useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconPlus, IconTrash } from "@tabler/icons-react"
import { PageShell, PageHeader, Section } from "@/components/PageLayout"
import { PageActions } from "@/pages/_fluid-controls"
import { Squircle, SQUIRCLE_RADIUS } from "@/components/squircle"
import { ColorField } from "@/components/dialkit/components/ColorField"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Slider } from "@/components/ui/slider"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  LAYER_RANGES,
  MAX_SHADOW_LAYERS,
  cloneLayers,
  newLayer,
  SHADOW_PRESETS,
  SHADOW_TIERS,
  exportShadowCss,
  toBoxShadow,
  type ShadowLayer,
  type ShadowTier,
} from "@/lib/shadows"
import { DURATION, EASE } from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useShadowStore } from "@/store/useShadowStore"

// Preview backgrounds, from our neutral ramp (Shadow Lab offers Tailwind's neutrals).
const BACKGROUNDS = [
  { key: "white", label: "White", cls: "bg-white-100" },
  { key: "50", label: "Neutral 50", cls: "bg-neutral-50" },
  { key: "300", label: "Neutral 300", cls: "bg-neutral-300" },
  { key: "700", label: "Neutral 700", cls: "bg-neutral-700" },
  { key: "900", label: "Neutral 900", cls: "bg-neutral-900" },
] as const

type NumericKey = keyof typeof LAYER_RANGES

function LayerEditor({
  layer,
  label,
  onChange,
  onRemove,
}: {
  layer: ShadowLayer
  label: string
  onChange: (next: ShadowLayer) => void
  onRemove?: () => void
}) {
  return (
    <div className="space-y-stack-2xs py-stack-xs">
      <div className="flex items-center justify-between">
        <p className="text-control font-medium text-label">{label}</p>
        {onRemove && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Remove ${label}`}
            onClick={onRemove}
            className="relative after:absolute after:-inset-2"
          >
            <IconTrash />
          </Button>
        )}
      </div>
      {(Object.keys(LAYER_RANGES) as NumericKey[]).map((key) => {
        const r = LAYER_RANGES[key]
        return (
          <div key={key} className="grid grid-cols-[6rem_minmax(0,1fr)_2.5rem] items-center gap-inline-s">
            <span className="text-control-sm text-label">{r.label}</span>
            <Slider
              min={r.min}
              max={r.max}
              step={1}
              value={[layer[key]]}
              onValueChange={(v) => onChange({ ...layer, [key]: v[0] })}
              thumbLabels={[`${label} ${r.label}`]}
            />
            <span className="text-right font-mono text-xs text-label-secondary tabular-nums">{layer[key]}</span>
          </div>
        )
      })}
      <div className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-inline-s">
        <span className="text-control-sm text-label">Color</span>
        <div className="flex items-center gap-inline-xs">
          <ColorField
            value={layer.color}
            opacity={layer.opacity}
            onChange={(color) => onChange({ ...layer, color })}
            onColorAndOpacityChange={(color, opacity) => onChange({ ...layer, color, opacity })}
            title={`${label} color`}
          />
          <span className="font-mono text-xs text-label-secondary uppercase">{layer.color}</span>
        </div>
      </div>
    </div>
  )
}

export function Shadows() {
  const { scale, setTier, save, reset } = useShadowStore()
  const [tier, setTierKey] = useState<ShadowTier>("md")
  const [bg, setBg] = useState<(typeof BACKGROUNDS)[number]["key"]>("white")
  const layers = scale[tier]
  const update = (next: ShadowLayer[]) => setTier(tier, next)
  const bgCls = BACKGROUNDS.find((b) => b.key === bg)?.cls

  return (
    <PageShell>
      <header className="flex flex-wrap items-start justify-between gap-4 gap-y-stack-s">
        <PageHeader
          title="Shadows"
          description="Seven elevation tiers, each a stack of shadow layers. Every component's shadow prop and Tailwind's shadow-* utilities use them. Tune a tier here, Save to keep it for this sketch, then Copy CSS into the @theme block of index.css."
        />
        <PageActions onSave={save} onReset={reset} copyText={() => exportShadowCss(scale)} />
      </header>

      <Section title="Tier" bare>
        <ToggleGroup
          value={[tier]}
          onValueChange={(next) => next[0] && setTierKey(next[0] as ShadowTier)}
          className="bg-surface-tertiary p-[3px]"
        >
          {SHADOW_TIERS.map((t) => (
            <ToggleGroupItem key={t} value={t} className="px-3 font-mono">
              {t}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </Section>

      <div className="grid gap-gutter-m md:grid-cols-[minmax(0,1fr)_22rem] md:items-start">
        <div className="space-y-stack-s md:sticky md:top-inset-l">
          <div className={cn("grid aspect-square place-items-center rounded-2xl p-inset-xl", bgCls)}>
            <div className="w-full max-w-56">
              <Card shadow={tier} className="aspect-square w-full" />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <ToggleGroup
              value={[bg]}
              onValueChange={(next) => next[0] && setBg(next[0] as typeof bg)}
              aria-label="Background"
              className="gap-1"
            >
              {BACKGROUNDS.map((b) => (
                <ToggleGroupItem key={b.key} value={b.key} aria-label={b.label} className="size-11 p-0">
                  <span className={cn("size-6 rounded-full inset-ring-1 inset-ring-stroke-faint", b.cls)} />
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </div>
          <p className="font-mono text-xs break-words text-label-secondary">
            --shadow-{tier}: {toBoxShadow(layers)};
          </p>
        </div>

        <div className="space-y-stack-m">
          <div className="space-y-stack-2xs">
            <p className="text-control-sm text-label-secondary">Presets</p>
            <div className="flex flex-wrap gap-gutter-xs">
              {SHADOW_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => update(cloneLayers(p.layers))}
                  className="group flex flex-col items-center gap-stack-3xs rounded-lg p-1 outline-none focus-visible:inset-ring-2 focus-visible:inset-ring-ring"
                >
                  <Squircle
                    cornerRadius={SQUIRCLE_RADIUS.lg}
                    shadow={p.layers}
                    className="size-11 rounded-lg bg-surface"
                  />
                  <span className="text-control-xs text-label-secondary group-hover:text-label">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <p className="text-control-sm text-label-secondary">
              Layers <span className="tabular-nums">{layers.length}</span>/{MAX_SHADOW_LAYERS}
            </p>
            <Button
              variant="outline"
              size="sm"
              disabled={layers.length >= MAX_SHADOW_LAYERS}
              onClick={() => update([newLayer(), ...layers])}
              className="relative after:absolute after:-inset-2"
            >
              <IconPlus /> Add shadow
            </Button>
          </div>

          <div className="divide-y divide-stroke-faint">
            <AnimatePresence initial={false}>
              {layers.map((l, i) => (
                <motion.div
                  key={`${tier}-${l.id ?? i}`}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: DURATION.normal, ease: EASE.decelerate }}
                  className="overflow-hidden"
                >
                  <LayerEditor
                    layer={l}
                    label={`Shadow ${layers.length - i}`}
                    onChange={(next) => update(layers.map((x, j) => (j === i ? next : x)))}
                    onRemove={() => update(layers.filter((_, j) => j !== i))}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <Section title="All tiers" bare>
        <div className="grid grid-cols-2 gap-gutter-m sm:grid-cols-4">
          {SHADOW_TIERS.map((t) => (
            <Card key={t} shadow={t} className="flex aspect-[4/3] items-end p-inset-s">
              <span className="font-mono text-xs text-label-secondary">{t}</span>
            </Card>
          ))}
        </div>
      </Section>
    </PageShell>
  )
}
