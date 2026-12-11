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

/**
 * The people with a real photo, about one in five of the cast; everyone else gets the initials. A fixed list rather
 * than a hash, so each face fits the name it's on and no two people share one. The four from the shift-mates screen
 * keep the photos they already had there, and Bryce Lewis is the signed-in person's own photo.
 */
const PHOTOS: Record<string, string> = {
  "bryce lewis": "/phone/avatar.jpg",
  "maya chen": "/phone/mate-1.jpg",
  "priya patel": "/phone/mate-2.jpg",
  "devon brooks": "/phone/mate-3.jpg",
  "sam ortiz": "/phone/mate-4.jpg",
  "kai moreno": "/people/1.webp",
  "theo grant": "/people/2.webp",
  "rosa diaz": "/people/3.webp",
  "imani brooks": "/people/4.webp",
  "sam okafor": "/people/5.webp",
  "hana park": "/people/7.webp",
  "jason reyes": "/people/8.webp",
  "carlos mendez": "/people/9.webp",
  "nia cole": "/people/11.webp",
  "natalie snyder": "/people/12.webp",
  "nora fitz": "/people/14.webp",
}

/** A person's photo, if they have one. */
export const photoOf = (name: string): string | undefined => PHOTOS[name.trim().toLowerCase()]
