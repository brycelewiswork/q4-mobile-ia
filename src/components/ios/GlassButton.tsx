import type { ButtonHTMLAttributes, ReactNode } from "react"
import { LiquidGlass } from "@/components/ui/liquid-glass"
import { cn } from "@/lib/utils"

// Figma "glass effect" (BG 59223:6912): GLASS frost 6, refraction 0.7, depth 30, light 0° at 0.25,
// dispersion 0.2. No fills: the glass sits on top and refracts the backing and tint under it.
// Mapping onto LiquidGlass: frost radius → blur px; depth 30 is past the 25pt half-height, so the
// bevel runs the full half (1); refraction 0.7 → 35px peak displacement; light → rim at 0° / 0.25.
// Dispersion has no equivalent here.
const NO_FILLS = { base: "", highlight: "", glass: "", shadow: "" }

/**
 * Designbase "iOS Button", primary and secondary glass, large (Figma 59345:19285, 63297:28985).
 * Built layer for layer from the BG component, bottom up: shadows, white backing, tint (linear burn),
 * glass, the glass layer's three inner shadows, then the label. `icon` makes it a 50pt circle.
 */
export function GlassButton({ variant = "secondary", icon, className, children, ...props }: { variant?: "primary" | "secondary"; icon?: ReactNode; children?: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const primary = variant === "primary"
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "relative isolate flex h-[50px] items-center justify-center rounded-full transition-transform active:scale-[0.97]",
        icon ? "w-[50px] shrink-0" : "px-5",
        className,
      )}
    >
      {/* "shadows": drop shadow 0 8 15 #000 2% (normal), and ±1.25px / −0.75 spread #dbdbdb edges (linear burn). */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full shadow-[0_8px_15px_0_#00000005]" />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full mix-blend-multiply shadow-[-1.25px_0_0_-0.75px_#dbdbdb,1.25px_0_0_-0.75px_#dbdbdb] dark:hidden" />
      {/* "white backing": −0.5 inset, white, layer opacity 94%. Dark: white-backing is #4f4f4f. */}
      <span aria-hidden className="pointer-events-none absolute -inset-[0.5px] rounded-full bg-white opacity-94 dark:bg-[#4f4f4f]" />
      {/* "tint": −0.5 inset, linear burn (multiply is exact over the white backing). Primary #24054e, secondary #8443f5 at 15%. */}
      <span aria-hidden className={cn("pointer-events-none absolute -inset-[0.5px] rounded-full mix-blend-multiply dark:mix-blend-normal", primary ? "bg-(--ios-accent-strong)" : "bg-(--ios-accent-soft)")} />
      {/* "glass effect": on top of the fills, transparent itself. */}
      <LiquidGlass
        radius={999}
        fills={NO_FILLS}
        blur={6}
        frost={0}
        strength={35}
        bevel={1}
        thickness={30}
        depth={0}
        lightStrength={0.25}
        specularAngle={0}
        specularGlow={0}
        edgeWidth={1.5}
        className="pointer-events-none absolute! inset-0 rounded-full"
      />
      {/* The glass layer's inner shadows: #e6e6e6 0 40 30 −40 (linear burn), #282828 0 ±40 10 −40 (linear dodge). */}
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full mix-blend-multiply shadow-[inset_0_40px_30px_-40px_#e6e6e6]" />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full mix-blend-plus-lighter shadow-[inset_0_-40px_10px_-40px_#282828,inset_0_40px_10px_-40px_#282828]" />
      <span className={cn("relative flex items-center whitespace-nowrap type-body-large-emphasized", primary ? "text-(--ios-on-accent-strong)" : "text-(--ios-accent-ink)")}>
        {icon ?? children}
      </span>
    </button>
  )
}
