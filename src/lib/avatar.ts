/**
 * Default avatars, after hashvatar.com: a name hashes to one hue, and pale tones of that hue (two nudged ±28° off it)
 * layer into a softly lit gradient. The same name is the same avatar everywhere. The tones themselves live in
 * `src/avatar.css`, light and dark, read from the `--av-h*` hues set here.
 */
import type { CSSProperties } from "react"

/** FNV-1a: a quick, stable string hash. */
function hash(s: string) {
  let h = 2166136261
  for (const c of s) {
    h ^= c.charCodeAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** The hues for a name: its own, and two either side of it for the gradient's depth. */
export function avatarHues(name: string): CSSProperties {
  const h = hash(name.trim().toLowerCase()) % 360
  return { "--av-h": h, "--av-ha": (h + 28) % 360, "--av-hb": (h + 332) % 360 } as CSSProperties
}

/** Up to two initials, first and last word. */
export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0])
    .filter((_, i, a) => i === 0 || i === a.length - 1)
    .join("")
    .toUpperCase()
