import { create } from "zustand"

/**
 * The dismissible cards above Home's title. The prototype starts with none (the new-Inbox tip is a popover on the bell now); the stepper beside the phone adds and
 * removes them so a reviewer can see the stack grow and shrink, and each card's close button dismisses that card.
 * Not saved.
 */
type State = {
  /** Card ids in order. An id picks its copy from PROMOS (cycling) and keys its animation. */
  cards: number[]
  next: number
  add: () => void
  /** Takes the last card away (the stepper's minus). */
  removeLast: () => void
  dismiss: (id: number) => void
}

export const MAX_PROMO_CARDS = 3

export const usePromoCardsStore = create<State>()((set) => ({
  cards: [],
  next: 0,
  add: () => set((s) => (s.cards.length >= MAX_PROMO_CARDS ? s : { cards: [...s.cards, s.next], next: s.next + 1 })),
  removeLast: () => set((s) => ({ cards: s.cards.slice(0, -1) })),
  dismiss: (id) => set((s) => ({ cards: s.cards.filter((c) => c !== id) })),
}))
