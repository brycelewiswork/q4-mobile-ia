import { create } from "zustand"

/**
 * The dismissible cards above Home's title. The prototype starts with none (the new-Inbox tip is a popover on the bell now); the stepper beside the phone adds and
 * removes them so a reviewer can see the stack grow and shrink, and each card's close button dismisses that card.
 * Not saved.
 */
type State = {
  /** Card ids in order. An id picks its copy from the persona's list in PromoCards and keys its animation. Adding
   *  takes the smallest free id, so the first card added is always the list's first (an employee's Sign your W-4). */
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
  add: () =>
    set((s) => {
      if (s.cards.length >= MAX_PROMO_CARDS) return s
      let id = 0
      while (s.cards.includes(id)) id++
      return { cards: [...s.cards, id].sort((a, b) => a - b), next: id + 1 }
    }),
  removeLast: () => set((s) => ({ cards: s.cards.slice(0, -1) })),
  dismiss: (id) => set((s) => ({ cards: s.cards.filter((c) => c !== id) })),
}))
