import type { CSSProperties } from "react"
import { avatarHues, initialsOf } from "@/lib/avatar"
import { cn } from "@/lib/utils"

/**
 * A person's default avatar: their initials on a soft gradient in a hue hashed from their name (src/avatar.css), so
 * the same person looks the same on every screen. Initials are bold at 44% of the diameter. A white outline and a soft shadow lift it off the page.
 */
export function Avatar({ name, size, className, style, label }: { name: string; size: number; className?: string; style?: CSSProperties; /** Read out instead of the name. Pass "" for a decorative face. */ label?: string }) {
  return (
    <span
      role={label === "" ? undefined : "img"}
      aria-label={label === "" ? undefined : (label ?? name)}
      aria-hidden={label === "" ? true : undefined}
      className={cn("hash-avatar flex shrink-0 select-none items-center justify-center rounded-full font-bold leading-none tracking-[-0.4px]", className)}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.44), ...avatarHues(name), ...style }}
    >
      {initialsOf(name)}
    </span>
  )
}
