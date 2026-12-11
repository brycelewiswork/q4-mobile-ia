import type { CSSProperties } from "react"
import { avatarHues, initialsOf, photoOf } from "@/lib/avatar"
import { cn } from "@/lib/utils"

/**
 * A person's avatar: their photo when they have one (about one in five do, see `photoOf`), otherwise their initials in
 * white on a gradient in a hue hashed from their name (src/avatar.css), so the same person looks the same on every
 * screen. Initials are bold at 42% of the diameter.
 */
export function Avatar({ name, size, className, style, label }: { name: string; size: number; className?: string; style?: CSSProperties; /** Read out instead of the name. Pass "" for a decorative face. */ label?: string }) {
  const role = label === "" ? undefined : "img"
  const ariaLabel = label === "" ? undefined : (label ?? name)
  const ariaHidden = label === "" ? true : undefined
  const photo = photoOf(name)
  if (photo) {
    // A background rather than an <img>, so the hairline (an inset shadow) paints over the photo's edge.
    return (
      <span
        role={role}
        aria-label={ariaLabel}
        aria-hidden={ariaHidden}
        className={cn("photo-avatar block shrink-0 rounded-full bg-cover bg-center", className)}
        style={{ width: size, height: size, backgroundImage: `url(${photo})`, ...style }}
      />
    )
  }
  return (
    <span
      role={role}
      aria-label={ariaLabel}
      aria-hidden={ariaHidden}
      className={cn("hash-avatar flex shrink-0 select-none items-center justify-center rounded-full font-bold leading-none tracking-[-0.4px]", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.42), ...avatarHues(name), ...style }}
    >
      {initialsOf(name)}
    </span>
  )
}
