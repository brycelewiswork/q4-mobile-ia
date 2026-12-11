// Was a port of `mobile/Screens/MyShift/Components/SkyBackgroundView.swift` (the sky at the shift's location right now).
// That read too loud beside the home page's soft gradient, so it's now one fixed, dark, neutral mesh. The time-of-day
// palette is still in `skyPalette.ts` if it comes back.
import { useSyncExternalStore } from "react"
import { MeshGradient } from "@paper-design/shaders-react"

const CONTRAST_QUERY = "(prefers-contrast: more)"
function subscribeContrast(onChange: () => void) {
  const query = window.matchMedia(CONTRAST_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}
const prefersMoreContrast = () => window.matchMedia(CONTRAST_QUERY).matches

/** Mid-to-dark grays with a cool mauve and a slate in them (cooler takes on the references' warm left and green-gray corner), so the mesh has some pull without reading as color. */
const MESH = ["#6b6b6c", "#605a5d", "#4a5459", "#3c3f42", "#5c6064"]

/**
 * A dark, neutral background with some texture: a still mesh of muted grays under fine grain, a touch darker at the
 * bottom than at the top. It doesn't follow the time of day. With Increase Contrast on (`prefers-contrast: more`), the
 * shade over it is heavier, so white text on it passes at any size.
 *
 * It is always dark, in light mode too, because the page puts light text on top of it. `latitude`, `longitude` and
 * `date` are accepted for the callers that still pass them, and ignored.
 */
export function SkyBackground({
  className,
}: {
  latitude?: number
  longitude?: number
  date?: Date
  className?: string
}) {
  const increased = useSyncExternalStore(subscribeContrast, prefersMoreContrast, () => false)
  return (
    <div aria-hidden className={className} style={{ position: "absolute", inset: 0, background: "#3f4245" }}>
      <MeshGradient
        style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
        colors={MESH}
        distortion={0.9}
        swirl={0.4}
        grainMixer={0.2}
        grainOverlay={0.12}
        speed={0}
        frame={6800}
      />
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: increased
            ? "linear-gradient(to bottom, rgb(0 0 0 / 0.4), rgb(0 0 0 / 0.6))"
            : "linear-gradient(to bottom, rgb(0 0 0 / 0), rgb(0 0 0 / 0.22))",
        }}
      />
    </div>
  )
}
