import type { AssistantIdea } from "@/data/ideas"
import type { Location, RequestItem, UpdateKind } from "@/data/locations"

/** The Inbox chips, in Figma order (the Filter chip in front of them means "everything"). */
export type InboxCategory = "assistant" | "scheduling" | "payroll" | "hiring"

/** Not a request: an assistant suggestion, a payroll run or a hiring update. Requests come from `loc.requests`. */
export type InboxNote = {
  id: string
  category: InboxCategory
  name: string
  /** Avatar initials; assistant and payroll notes show their icon instead. */
  initials?: string
  text: string
  time: string
  /** Still needs the user: shows under For you. Without it the note is already handled and only ever shows under Last 7 days. */
  pending?: boolean
  /** A trailing button, only for an action the assistant does right on the row (with `work`). Anything to look over has none: tapping the row opens it. */
  action?: string
  /** The action hands the work to the assistant: the steps it narrates on the row, then what it says when it's done. */
  work?: { steps: string[]; done: string }
  /** Something going wrong (Figma's attention variant): the line is red. */
  attention?: boolean
  /** The conversation's title when the row is opened ("Flagged timecard edit" in the Figma). */
  title: string
}

/** Time sheets, clock-outs and overtime are payroll; time off, availability and swaps are scheduling. */
export const requestCategory = (r: RequestItem): InboxCategory =>
  /timesheet|clock|overtime/i.test(r.title) ? "payroll" : "scheduling"

/**
 * A request as the inbox reads it (Figma 406:41547, Default): the rest of the sentence after the bold name
 * ("is available starting Oct 6"), and the details that follow the location on the second line ("32 hrs").
 */
export function requestCopy(r: RequestItem): { text: string; meta?: string } {
  const t = r.title
  const hrs = t.match(/(\d+) hrs?/)?.[0]
  if (/time off/i.test(t)) return { text: `requested ${t.replace(/,.*$/, "").toLowerCase()} for ${r.detail}`, meta: hrs }
  if (/availability/i.test(t)) return { text: `is available ${r.detail.replace(/^Starting/, "starting").replace(/(\d)(st|nd|rd|th)$/, "$1")}` }
  if (/swap/i.test(t)) return { text: "wants to swap a shift", meta: r.detail }
  if (/cover/i.test(t)) return { text: "needs a shift covered", meta: r.detail }
  if (/timesheet/i.test(t)) return { text: "asked to edit a timesheet", meta: r.detail }
  if (/clock-out/i.test(t)) return { text: "missed a clock-out", meta: r.detail }
  if (/overtime/i.test(t)) return { text: `asked for ${hrs ?? "some"} of overtime`, meta: r.detail }
  return { text: `sent a ${t.toLowerCase()} request`, meta: r.detail }
}

/** A few non-request notes per location, so every chip has something in it. */
export function notesFor(loc: Location): InboxNote[] {
  const mate = (i: number) => loc.team[i % loc.team.length].name
  const id = (s: string) => `${loc.id}-note-${s}`
  return [
    { id: id("draft"), category: "assistant", name: "Assistant", text: "drafted next week's schedule", time: "8m", pending: true, title: "Schedule draft" },
    { id: id("ot"), category: "assistant", name: "Assistant", text: `${mate(1).split(" ")[0]} is close to overtime`, time: "1h", pending: true, action: "Fix", attention: true, title: "Overtime risk", work: { steps: [`Checking ${mate(1).split(" ")[0]}'s hours`, "Finding someone to cover", `Moving 3 hours to ${mate(2).split(" ")[0]}`], done: `Moved 3 hours to ${mate(2).split(" ")[0]}` } },
    { id: id("run"), category: "payroll", name: "Payroll", text: "Oct 5–11 is ready to submit", time: "2h", pending: true, action: "Submit", title: "Payroll ready", work: { steps: ["Checking timesheets", "Totaling hours and tips", "Submitting Oct 5–11"], done: "Submitted Oct 5–11" } },
    { id: id("apply"), category: "hiring", name: "Maya Ortiz", initials: "MO", text: "applied for Line Cook", time: "3h", pending: true, title: "New applicant" },
    { id: id("offer"), category: "hiring", name: "Leo Park", initials: "LP", text: "accepted your offer", time: "Mon", title: "Offer accepted" },
    { id: id("recap"), category: "assistant", name: "Assistant", text: "summarized last week's labor", time: "Sun", title: "Labor recap" },
  ]
}

const UPDATE_CATEGORY: Record<UpdateKind, { category: InboxCategory; name: string }> = {
  payroll: { category: "payroll", name: "Payroll" },
  schedule: { category: "scheduling", name: "Scheduling" },
  hiring: { category: "hiring", name: "Hiring" },
}

/**
 * The Inbox note a Home update copies: the note it names, or one built from the update itself when the Inbox has no
 * richer version of it.
 */
export function updateNote(loc: Location, u: Location["updates"][number]): InboxNote {
  const named = u.note && notesFor(loc).find((n) => n.title === u.note)
  if (named) return named
  const { category, name } = UPDATE_CATEGORY[u.kind]
  return { id: `${loc.id}-update-${u.title}`, category, name, text: u.detail, time: "Today", title: u.title }
}

/** What a tapped inbox row opens: a conversation about that request or note. */
export type InboxTarget =
  | { kind: "request"; id: string; request: RequestItem; location: string }
  | { kind: "note"; id: string; note: InboxNote; location: string }
  /** A question typed into the Inbox's own field. `waiting` is what was under For you when it was asked. `live`: typed
   *  into the chat that rose behind the field, so the page takes its place without sliding in, keyboard still up. */
  | { kind: "ask"; id: string; question: string; location: string; waiting: { title: string; detail: string }[]; live?: boolean }
  /** An idea from the Assistant on Home, opened to talk it through and act on it. */
  | { kind: "idea"; id: string; idea: AssistantIdea; location: string }
