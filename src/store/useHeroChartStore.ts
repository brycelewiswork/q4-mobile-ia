import { create } from "zustand"

/** Ways to draw the home hero's sales-versus-labor chart, being explored from beside the phone. */
export type HeroChart = "side" | "split" | "draft" | "lines" | "stacked" | "overlay"
/** The versions that draw today by hour, with labor as a toggle. */
export const DAY_CHARTS: HeroChart[] = ["draft", "lines", "stacked", "overlay"]
export const HERO_CHARTS: { id: HeroChart; label: string }[] = [
  { id: "side", label: "Side by side" },
  { id: "split", label: "100% bars" },
  { id: "draft", label: "New version" },
  { id: "lines", label: "Lines" },
  { id: "stacked", label: "Stacked" },
  { id: "overlay", label: "Bars and line" },
]

/** What span the hero chart covers: the week so far, or just today. */
export type HeroRange = "week" | "today"
export const HERO_RANGES: { id: HeroRange; label: string }[] = [
  { id: "week", label: "This week" },
  { id: "today", label: "Today" },
]

/** Which series wears its color. */
export type HeroFocus = "sales" | "labor"

export const useHeroChartStore = create<{ /** What the chart is showing, kept here so a copy in versions mode and the page's own stay in step. */ focus: HeroFocus; setFocus: (f: HeroFocus) => void; laborOn: boolean; toggleLabor: () => void; mode: HeroChart; setMode: (m: HeroChart) => void; next: () => void; range: HeroRange; nextRange: () => void }>()((set) => ({
  focus: "sales",
  setFocus: (focus) => set({ focus }),
  laborOn: false,
  toggleLabor: () => set((s) => ({ laborOn: !s.laborOn })),
  range: "week",
  nextRange: () => set((s) => ({ range: s.range === "week" ? "today" : "week" })),
  mode: "side",
  setMode: (mode) => set({ mode }),
  next: () => set((s) => ({ mode: HERO_CHARTS[(HERO_CHARTS.findIndex((m) => m.id === s.mode) + 1) % HERO_CHARTS.length].id })),
}))
