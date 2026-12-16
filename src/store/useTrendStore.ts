import { create } from "zustand"

/** How a data widget shows this week against the last one: a delta line, a reference line in the chart, both, or neither. */
export type TrendMode = "delta" | "ghost" | "both" | "off"
export const TREND_MODES: { id: TrendMode; label: string }[] = [
  { id: "delta", label: "Delta line" },
  { id: "ghost", label: "Reference in chart" },
  { id: "both", label: "Both" },
  { id: "off", label: "Off" },
]

/** Explored from beside the phone (StageSideControls); every data widget reads it. Not saved. */
export const useTrendStore = create<{ mode: TrendMode; next: () => void }>()((set) => ({
  mode: "both",
  next: () => set((s) => ({ mode: TREND_MODES[(TREND_MODES.findIndex((m) => m.id === s.mode) + 1) % TREND_MODES.length].id })),
}))
