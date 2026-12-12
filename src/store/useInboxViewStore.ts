import { create } from "zustand"

/** How the Inbox list is split into sections: by whether it still needs you (For you / Last 7 days), by category, or not at all. */
export type InboxGrouping = "status" | "category" | "none"
/** Priority: what's going wrong first, then requests, then the rest. Newest: most recent first. */
export type InboxSort = "priority" | "newest"
/** The most lines a row's sentence takes before it's cut off. */
export type InboxLines = 1 | 2 | 3
/** How tightly the rows sit: avatar size and row height. */
export type InboxDensity = "dense" | "default" | "spacious"
/** Extra details a row can show on a line under its sentence. Off to begin with, so the rows read as designed. */
export type InboxProperty = "location" | "category" | "time"

export const INBOX_GROUPINGS: { id: InboxGrouping; label: string }[] = [
  { id: "status", label: "Status" },
  { id: "category", label: "Category" },
  { id: "none", label: "None" },
]
export const INBOX_SORTS: { id: InboxSort; label: string }[] = [
  { id: "priority", label: "Priority" },
  { id: "newest", label: "Newest" },
]
export const INBOX_LINES: { id: string; label: string }[] = [
  { id: "1", label: "1 line" },
  { id: "2", label: "2 lines" },
  { id: "3", label: "3 lines" },
]
export const INBOX_DENSITIES: { id: InboxDensity; label: string }[] = [
  { id: "dense", label: "Dense" },
  { id: "default", label: "Default" },
  { id: "spacious", label: "Spacious" },
]
export const INBOX_PROPERTIES: { id: InboxProperty; label: string }[] = [
  { id: "location", label: "Location" },
  { id: "category", label: "Category" },
  { id: "time", label: "Time" },
]

type InboxView = {
  photos: boolean
  grouping: InboxGrouping
  sort: InboxSort
  lines: InboxLines
  density: InboxDensity
  properties: Record<InboxProperty, boolean>
  set: (patch: Partial<Omit<InboxView, "set">>) => void
}

/** The Inbox's "..." menu: Show user photos, and everything in View Options. Shared by the page, the menu and the sheet. */
export const useInboxViewStore = create<InboxView>((set) => ({
  photos: true,
  grouping: "status",
  sort: "priority",
  lines: 1,
  density: "default",
  properties: { location: false, category: false, time: false },
  set: (patch) => set(patch),
}))
