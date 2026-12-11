import { MeshGradient } from "@paper-design/shaders-react"
import { useReducedMotion } from "motion/react"
import { useTheme } from "next-themes"

// Neutral greys in close tones, so the mesh reads as light shifting across the page, not as color. The top-to-bottom
// darkening comes from the wash over it (.stage-shade), since the mesh places its colors anywhere.
const LIGHT = ["#f4f4f6", "#e6e6ea", "#eeeef1", "#dfdfe4"]
const DARK = ["#28282b", "#1c1c1f", "#242427", "#18181a"]

/**
 * The stage behind the device: a mesh-gradient shader drifting ever so slowly, a wash that keeps the bottom darker
 * than the top, and a fine dot grid that strengthens toward the bottom. Still under reduced motion.
 */
export function StageBackdrop() {
  const reduced = useReducedMotion()
  const dark = useTheme().resolvedTheme === "dark"
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <MeshGradient className="absolute inset-0" style={{ width: "100%", height: "100%" }} colors={dark ? DARK : LIGHT} distortion={0.6} swirl={0.15} speed={reduced ? 0 : 0.04} />
      <div className="stage-shade absolute inset-0" />
      <div className="stage-dots absolute inset-0" />
    </div>
  )
}
