import type { A2uiCardSpec } from "@/components/ios/A2uiCard"
import type { InboxTarget } from "@/data/inbox"
import type { RequestItem } from "@/data/locations"

/** A reply button under the assistant's message (Figma 408:44342, "horizontal options"). */
export type ChatOption = {
  label: string
  /** What the assistant says back once it's tapped. */
  reply: string
  /** What tapping it does to the inbox item itself. */
  effect?: "approve" | "decline" | "done"
}

/** The opening of an inbox item's conversation: what the assistant explains, the cards it shows, and what you can do. */
export type InboxConvo = {
  title: string
  subtitle: string
  intro: string[]
  cards: A2uiCardSpec[]
  options: ChatOption[]
  /** Shown first as your bubble: the question that opened this conversation. */
  question?: string
}

const first = (name: string) => name.split(" ")[0]

/** Context cards for a request, by what kind of request it is. Mock data, tuned to read believably. */
function requestCards(r: RequestItem, location: string): A2uiCardSpec[] {
  const who = { type: "person" as const, initials: r.initials, name: r.who, detail: `${location} · sent ${r.time.toLowerCase()}` }
  const t = r.title
  if (/time off/i.test(t))
    return [
      { title: t, blocks: [who, { type: "row", label: "Dates", value: r.detail }, { type: "row", label: "Type", value: /unpaid/i.test(t) ? "Unpaid" : "Paid" }] },
      {
        title: "Shifts affected",
        subtitle: "2 of 3 already have someone who can cover",
        blocks: [{ type: "list", items: [
          { title: "Thu · 9a – 5p", detail: "Server", badge: "Sam can cover", tone: "good" },
          { title: "Fri · 4p – 10p", detail: "Server", badge: "Open", tone: "warn" },
          { title: "Sat · 10a – 6p", detail: "Server", badge: "Alex can cover", tone: "good" },
        ] }],
      },
    ]
  if (/availability/i.test(t))
    return [
      { title: "Availability change", blocks: [who, { type: "row", label: "Starts", value: r.detail.replace(/^Starting /, "") }, { type: "row", label: "No longer available", value: "Weekday mornings" }] },
      { title: "Schedule impact", blocks: [{ type: "list", items: [
        { title: "Tue · 7a – 1p", detail: "Recurring shift", badge: "Conflict", tone: "bad" },
        { title: "Thu · 7a – 1p", detail: "Recurring shift", badge: "Conflict", tone: "bad" },
      ] }] },
    ]
  if (/timesheet|clock-out/i.test(t))
    return [
      { title: "Timecard", blocks: [who, { type: "row", label: "Shift", value: r.detail.split(" · ")[0] }, { type: "row", label: "Recorded", value: "Clock-out missing", tone: "bad" }, { type: "row", label: "Requested", value: r.detail.split(" · ")[1] ?? r.detail, tone: "good" }] },
      { title: "Why it was flagged", blocks: [{ type: "text", text: "The requested time is 50 minutes after the scheduled end, and no manager was clocked in to confirm it." }] },
    ]
  if (/overtime/i.test(t))
    return [{ title: "Hours this week", blocks: [who, { type: "progress", label: "Scheduled", value: 38, max: 40, caption: "38 of 40 hrs", tone: "warn" }, { type: "row", label: "With this request", value: "40 hrs + 2 overtime", tone: "bad" }] }]
  return [{ title: t, blocks: [who, { type: "row", label: "When", value: r.detail }, { type: "row", label: "Covered by", value: "Not yet" , tone: "warn" }] }]
}

function requestIntro(r: RequestItem): string[] {
  const n = first(r.who)
  const t = r.title
  if (/time off/i.test(t)) return [`${n} asked for ${t.toLowerCase()} (${r.detail}).`, "Two of the three shifts it touches already have someone who can cover. Friday night is still open."]
  if (/availability/i.test(t)) return [`${n} can't work weekday mornings anymore, ${r.detail.toLowerCase()}.`, "That conflicts with two of their recurring shifts, so approving it means finding cover for Tuesday and Thursday."]
  if (/timesheet|clock-out/i.test(t)) return [`${n}'s timecard is missing a clock-out, so I flagged it before payroll.`, "They're asking to set it to the time below. That's later than they were scheduled, so it's worth a look."]
  if (/overtime/i.test(t)) return [`${n} wants to pick up ${t.replace(/^Overtime Approval, /i, "")} more this week.`, "They're already at 38 scheduled hours, so this would put them into overtime."]
  return [`${n} sent a ${t.toLowerCase()} request for ${r.detail}.`]
}

const decideOptions = (r: RequestItem, extra: ChatOption): ChatOption[] => [
  { label: "Approve", effect: "approve", reply: `Approved. I let ${first(r.who)} know.` },
  { label: "Decline", effect: "decline", reply: `Declined. I let ${first(r.who)} know, and they can send a new request.` },
  extra,
]

function noteConvo(n: Extract<InboxTarget, { kind: "note" }>["note"], location: string): Omit<InboxConvo, "title" | "subtitle"> {
  // A Home update with no richer Inbox note: the conversation opens on what the update said.
  if (n.id.includes("-update-")) return { intro: [`${n.title}.`, `${n.text}.`], cards: [], options: [] }
  // A real notification: just what it says, and its plain replies. No Assistant narration.
  if (n.notification) return { intro: [n.initials ? `${n.name} ${n.text}` : n.text], cards: [], options: (n.replies ?? []).map((r) => ({ ...r, effect: "done" as const })) }
  // One of the Assistant's newer items: its longer line.
  if (n.detail) return { intro: [n.detail], cards: [], options: [] }
  switch (n.title) {
    case "Schedule draft":
      return {
        intro: ["I drafted next week's schedule from everyone's availability and last month's sales.", "It's on budget. Two shifts are still open."],
        cards: [
          { title: "Next week", subtitle: `${location} · Oct 19 – 25`, blocks: [{ type: "row", label: "Shifts", value: "42" }, { type: "row", label: "Hours", value: "312" }, { type: "progress", label: "Labor", value: 24.8, max: 30, caption: "24.8% of sales", tone: "good" }, { type: "row", label: "Open shifts", value: "2", tone: "warn" }] },
          { title: "Open shifts", blocks: [{ type: "list", items: [{ title: "Sat · 4p – 10p", detail: "Line Cook", badge: "Open", tone: "warn" }, { title: "Sun · 10a – 4p", detail: "Server", badge: "Open", tone: "warn" }] }] },
        ],
        options: [
          { label: "Publish", effect: "done", reply: "Published. Everyone on it gets a notification." },
          { label: "Fill open shifts", reply: "I offered both open shifts to the four people available then. I'll tell you when someone takes them." },
        ],
      }
    case "Overtime risk": {
      const who = n.text.split(" ")[0]
      return {
        intro: [`${who} is at 37.5 hours, and their Friday close would take them to 43.5.`, "Sam is available Friday night and has room under 40, so a swap keeps everyone out of overtime."],
        cards: [{ title: "Hours this week", blocks: [{ type: "person", initials: who[0], name: who, detail: location }, { type: "progress", label: "Worked + scheduled", value: 43.5, max: 40, caption: "43.5 of 40 hrs", tone: "bad" }, { type: "row", label: "Friday", value: "4p – 10p · 6 hrs" }, { type: "row", label: "Overtime cost", value: "+$63", tone: "bad" }] }],
        options: [
          { label: "Swap with Sam", effect: "done", reply: `Done. Sam has Friday night now, and ${who} stays at 37.5 hours.` },
          { label: "Allow overtime", effect: "done", reply: `OK, ${who} keeps Friday. I noted the overtime for payroll.` },
        ],
      }
    }
    case "Payroll ready":
      return {
        intro: ["Payroll for Oct 5–11 is ready. Every timecard is approved and nothing is flagged.", "It needs to go out by 5 PM today to pay on Friday."],
        cards: [{ title: "Pay period", subtitle: "Oct 5 – 11", blocks: [{ type: "row", label: "Team members", value: "14" }, { type: "row", label: "Hours", value: "1,036" }, { type: "row", label: "Gross pay", value: "$18,420" }, { type: "row", label: "Flags", value: "None", tone: "good" }] }],
        options: [
          { label: "Submit payroll", effect: "done", reply: "Submitted. Everyone gets paid Friday." },
          { label: "Review hours", reply: "The biggest change from last week is 22 more hours on weekend closes. Everything else is within a few hours." },
        ],
      }
    case "New applicant":
      return {
        intro: [`${n.name} applied for Line Cook. They have three years on a line and can work evenings and weekends, which is where you're short.`],
        cards: [{ title: "Applicant", blocks: [{ type: "person", initials: n.initials ?? "", name: n.name, detail: "Line Cook · applied 3h ago" }, { type: "row", label: "Experience", value: "3 years" }, { type: "row", label: "Available", value: "Evenings, weekends", tone: "good" }, { type: "row", label: "Pay asked", value: "$19 / hr" }] }],
        options: [
          { label: "Schedule interview", effect: "done", reply: `I sent ${first(n.name)} three times this week. I'll add it to your calendar when they pick one.` },
          { label: "Pass", effect: "done", reply: `OK. I'll send ${first(n.name)} a kind note.` },
        ],
      }
    case "Offer accepted":
      return {
        intro: [`${n.name} accepted the Line Cook offer and starts Monday, Oct 19.`, "Their paperwork is done. They're not on next week's schedule yet."],
        cards: [{ title: "New hire", blocks: [{ type: "person", initials: n.initials ?? "", name: n.name, detail: "Line Cook" }, { type: "row", label: "Start date", value: "Mon, Oct 19" }, { type: "row", label: "Onboarding", value: "Complete", tone: "good" }] }],
        options: [{ label: "Add to schedule", reply: `I put ${first(n.name)} on two training shifts next week, Monday and Wednesday evening.` }],
      }
    default:
      return {
        intro: ["Last week ran a little lean on labor: 23.6% of sales against a 26% budget.", "Saturday was the busiest day and the most understaffed."],
        cards: [{ title: "Last week", subtitle: "Oct 5 – 11", blocks: [{ type: "progress", label: "Labor", value: 23.6, max: 26, caption: "23.6% of sales", tone: "good" }, { type: "row", label: "Sales", value: "$74,210" }, { type: "row", label: "Busiest day", value: "Saturday" }] }],
        options: [{ label: "Compare to last month", reply: "Labor is down 1.4 points from last month, mostly from shorter weekday closes." }],
      }
  }
}

/**
 * The conversation an inbox row opens. `handled` is how the item was already dealt with, if it was: the options go
 * away and the assistant says so instead.
 */
export function inboxConvo(t: InboxTarget, handled?: "approved" | "declined" | "done"): InboxConvo {
  if (t.kind === "idea") {
    const c = t.idea.chat
    return {
      title: t.idea.title,
      subtitle: t.location,
      intro: c.intro,
      cards: [c.card],
      options: [{ label: c.act.label, effect: "done", reply: c.act.reply }, ...(c.ask ? [c.ask] : [])],
    }
  }
  if (t.kind === "ask") {
    const n = t.waiting.length
    return {
      title: "Assistant",
      subtitle: t.location,
      question: t.question,
      intro: n
        ? [`${n === 1 ? "One thing is" : `${n} things are`} waiting on you right now. Here's the list, most recent first.`, "Ask me about any of them, or open one from your inbox and I'll walk you through it."]
        : ["Nothing is waiting on you right now. Your inbox is clear."],
      cards: n ? [{ title: "Waiting on you", blocks: [{ type: "list", items: t.waiting }] }] : [],
      options: [],
    }
  }
  if (t.kind === "request") {
    const r = t.request
    const mine = r.scope === "mine"
    const base = {
      title: r.title,
      subtitle: mine ? t.location : r.who,
      cards: requestCards(r, t.location),
    }
    if (mine) return { ...base, intro: [`Your request is waiting on a manager at ${t.location}. I'll tell you as soon as it's decided.`], options: [] }
    const intro = requestIntro(r)
    if (handled) return { ...base, intro: [...intro, `You ${handled} this.`], options: [] }
    const extra: ChatOption = /time off/i.test(r.title)
      ? { label: "Fill Friday", reply: "I offered Friday 4p – 10p to the three people available. I'll tell you when someone takes it." }
      : { label: "Ask a question", reply: `What do you want to ask ${first(r.who)}? I'll send it as a message.` }
    return { ...base, intro, options: decideOptions(r, extra) }
  }
  const n = t.note
  const c = noteConvo(n, t.location)
  return {
    title: n.title,
    subtitle: n.name === "Assistant" || n.name === "Payroll" ? t.location : n.name,
    ...c,
    intro: handled ? [...c.intro, "You already took care of this."] : c.intro,
    options: handled ? [] : c.options,
  }
}
