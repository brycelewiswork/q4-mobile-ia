import { create } from "zustand"
import { persist } from "zustand/middleware"
import { LOCATIONS } from "@/data/locations"

/**
 * How the prototype is shown. This version is the Full design on iOS only: the Structure cut and the Android
 * version are gone (their switches removed), so `detail` and `platform` are fixed at "full" and "ios". The types stay
 * so links and saved settings from older versions still parse; the store clamps them back.
 */
export type Detail = "full" | "structure"

/** This version ships on phones in portrait only: the tablet and landscape views are off (and their controls hidden) until the larger IA redo. */
export const TABLET_ENABLED = false
export const FULL_ENABLED = true
export type Platform = "ios" | "android"
/** The screen it's shown on: a phone or a tablet, held upright or on its side. */
export type Device = "phone" | "tablet"
export type Orientation = "portrait" | "landscape"
/** The page shows the interactive prototype, or the sitemap of it (before and after). */
export type View = "prototype" | "sitemap"

type State = {
  detail: Detail
  platform: Platform
  device: Device
  orientation: Orientation
  view: View
  setView: (v: View) => void
  /** Show the notes beside the phone. */
  notes: boolean
  setNotes: (n: boolean) => void
  setDetail: (d: Detail) => void
  setPlatform: (p: Platform) => void
  setDevice: (d: Device) => void
  setOrientation: (o: Orientation) => void
}

const fromUrl = (): Partial<Pick<State, "detail" | "platform" | "device" | "orientation" | "view">> => {
  const q = new URLSearchParams(window.location.search)
  const out: Partial<Pick<State, "detail" | "platform" | "device" | "orientation" | "view">> = {}
  const d = q.get("detail")
  const p = q.get("platform")
  const v = q.get("device")
  const o = q.get("orientation")
  const w = q.get("view")
  if (d === "full" || d === "structure") out.detail = d
  if (p === "ios" || p === "android") out.platform = p
  if (v === "phone" || v === "tablet") out.device = v
  if (o === "portrait" || o === "landscape") out.orientation = o
  if (w === "prototype" || w === "sitemap") out.view = w
  return out
}

export const useViewStore = create<State>()(
  persist(
    (set) => ({
      detail: "full",
      platform: "ios",
      device: "phone",
      orientation: "portrait",
      view: "prototype",
      setView: (view) => set({ view }),
      notes: false,
      setNotes: (notes) => set({ notes }),
      setDetail: () => set({ detail: "full" }),
      setDevice: (device) => set({ device: TABLET_ENABLED ? device : "phone" }),
      setOrientation: (orientation) => set({ orientation: TABLET_ENABLED ? orientation : "portrait" }),
      setPlatform: () => set({ platform: "ios" }),
    }),
    {
      name: "q4-view",
      // A link (?detail=structure&platform=android&device=tablet&orientation=landscape) beats whatever was saved.
      merge: (saved, current) => {
        const merged = { ...current, ...(saved as object), ...fromUrl() }
        const clamped = TABLET_ENABLED ? merged : { ...merged, device: "phone" as const, orientation: "portrait" as const }
        // A saved choice or an old ?detail=structure / ?platform=android link can't bring back the removed versions.
        return { ...clamped, detail: "full" as const, platform: "ios" as const }
      },
    },
  ),
)

/** The Structure cut is gone: always false. Kept so screens' structure branches compile until they're cleaned out. */
export const useStructure = () => false

/**
 * How to print a location's name. The structure cut drops the real business names for "Location 1",
 * "Location 2"… so nobody reads the sample data instead of the IA.
 */
export function useLocName() {
  const wire = useStructure()
  return (l: { id: string; name: string }) => (wire ? `Location ${LOCATIONS.findIndex((x) => x.id === l.id) + 1}` : l.name)
}

/** The title in the toolbar: the selected location's name. */
export function useLocTitle(loc: { id: string; name: string }) {
  const name = useLocName()
  return name(loc)
}

/** The user, anonymized for the structure cut. */
export const ANON = { name: "First Last", email: "name@email.com" }
