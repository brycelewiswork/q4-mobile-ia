import { create } from "zustand"
import { toast } from "sonner"
import {
  BAKED_SHADOWS,
  clearShadows,
  loadShadows,
  saveShadows,
  type ShadowLayer,
  type ShadowScale,
  type ShadowTier,
} from "@/lib/shadows"

/**
 * The live shadow scale. Every component's `shadow` prop reads its tier from
 * here, so tuning a tier on /shadows updates the whole sketch at once. `save`
 * keeps the tuning for this sketch (localStorage); Copy CSS on /shadows bakes it
 * into index.css; `reset` returns to what index.css holds.
 */
type ShadowStore = {
  scale: ShadowScale
  setTier: (tier: ShadowTier, layers: ShadowLayer[]) => void
  save: () => void
  reset: () => void
}

export const useShadowStore = create<ShadowStore>((set, get) => ({
  scale: loadShadows(),
  setTier: (tier, layers) => set({ scale: { ...get().scale, [tier]: layers } }),
  save: () => {
    saveShadows(get().scale)
    toast.success("Shadows saved for this sketch")
  },
  reset: () => {
    clearShadows()
    set({ scale: structuredClone(BAKED_SHADOWS) })
    toast("Reset to the shadows in index.css")
  },
}))
