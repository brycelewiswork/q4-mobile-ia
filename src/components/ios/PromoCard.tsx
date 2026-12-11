import { IconX } from "@tabler/icons-react"
import { Squircle } from "@/components/squircle"
import { cn } from "@/lib/utils"

export type PromoCardContent = {
  id: string
  title: string
  text: string
  /** The full-width tinted button's label. Omit for a card with no action. */
  action?: string
  onAction?: () => void
  /** Shows the close button. Cards that must stay (a deadline, a setup step) leave it off. */
  dismissible?: boolean
}

/**
 * The promo card (Figma 402:38170, and each page of the banner carousel 400:35332): white, 26pt corners, 16pt padding;
 * a 17pt title over a 16pt description, then a full-width tinted button 12pt below. A dismissible card has a 28pt close
 * button in its top-right corner (13pt from the right, 12pt from the top) with its hit area padded to 44pt.
 *
 * Shared: the stack above Home's title and the banner carousel both draw this. It fills its parent's height with the
 * button pinned to the bottom, so cards of different lengths line up side by side.
 */
export function PromoCard({ card, onDismiss, className }: { card: PromoCardContent; onDismiss?: () => void; className?: string }) {
  const closable = card.dismissible && onDismiss
  return (
    <Squircle as="section" cornerRadius={26} aria-label={card.title} className={cn("relative flex h-full flex-col gap-3 rounded-[26px] bg-(--ios-card) p-4", className)}>
      <div className="flex flex-col gap-1 leading-[22px] text-(--ios-content-primary) [word-break:break-word]">
        <p className={cn("type-body-large-emphasized", closable && "pr-8")}>{card.title}</p>
        <p className="type-body-large">{card.text}</p>
      </div>
      {card.action && (
        <button
          onClick={card.onAction}
          className="mt-auto flex h-10 w-full items-center justify-center rounded-full bg-(--ios-brand)/12 px-[14px] type-body-medium-emphasized text-(--ios-brand) transition-transform duration-150 ease-out active:scale-[0.97]"
        >
          {card.action}
        </button>
      )}
      {closable && (
        <button onClick={onDismiss} aria-label={`Dismiss ${card.title}`} className="group absolute right-[5px] top-[4px] flex size-11 items-center justify-center">
          {/* A 44pt hit area centred on the 28pt circle. */}
          <span className="flex size-7 items-center justify-center rounded-full bg-(--ios-fill) text-(--db-label-secondary) transition-transform duration-150 ease-out group-active:scale-[0.9]">
            <IconX size={20} stroke={2.25} />
          </span>
        </button>
      )}
    </Squircle>
  )
}
