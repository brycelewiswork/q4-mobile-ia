import { create } from "zustand"
import type { LogKind } from "@/data/locations"

type State = {
  /** Text typed in the search field at the bottom of the Manager Log. */
  query: string
  /** The kind filter chip that's on; null is All. */
  kind: LogKind | null
  setQuery: (q: string) => void
  setKind: (k: LogKind | null) => void
  reset: () => void
}

/**
 * The Manager Log page's search and filter. A store because the search field lives in the page's footer, apart from
 * the list it filters. Not persisted, and reset each time the page opens.
 */
export const useManagerLogStore = create<State>()((set) => ({
  query: "",
  kind: null,
  setQuery: (query) => set({ query }),
  setKind: (kind) => set({ kind }),
  reset: () => set({ query: "", kind: null }),
}))
