import type { A2uiCardSpec } from "@/components/ios/A2uiCard"

/**
 * Suggestions from the Assistant on the manager's Home (riffing on the web prototype's "Ideas from the Assistant").
 * Each is one change to the schedule and what it does to pay. Tapping one opens a chat with the Assistant, where you
 * act on it. Like Apple Health's For You,
 * each idea takes the layout its content needs: a sentence on its own, a picture of who's involved, or a chart.
 */
export type IdeaLayout =
  /** A plain-language sentence carries it: big type, nothing else. */
  | "lead"
  /** Two people trade a shift: the text beside a tile showing who to whom. */
  | "swap"
  /** A gap in coverage: a chart of the hours it fills. */
  | "coverage"
  /** Locations side by side: one bar each, on the same measure. */
  | "compare"

export type AssistantIdea = {
  id: string
  layout: IdeaLayout
  /** A short label over the idea, naming where it comes from. */
  eyebrow: string
  title: string
  /** A line or two of why. */
  why?: string
  /** The number that matters, in a short line: what it saves or costs, or the fact behind it. */
  impact: string
  /** Saves money: the impact line in green. */
  saves: boolean
  /** Costs money: the impact line in orange. Neither: a plain fact, in gray. Same weight either way. */
  costs?: boolean
  /** The chat it opens: the Assistant's explanation, a card with the details, and the replies you can tap. */
  chat: {
    intro: string[]
    card: A2uiCardSpec
    /** The reply that makes the change, and what the Assistant says once it's made. */
    act: { label: string; reply: string }
    /** A second reply, for a question before deciding. */
    ask?: { label: string; reply: string }
  }
  /** "swap": who gives the shift, and who takes it. */
  from?: string
  to?: string
  /** "coverage": baristas on each hour from `start`, what's needed, and the hours the new shift fills. */
  start?: number
  on?: number[]
  need?: number[]
  fill?: [number, number]
  /** "compare": what the bars measure, and one bar per location, in its color (`--viz-location-*`). */
  measure?: string
  bars?: { label: string; value: number; display: string; color: string }[]
  /** "compare": the full length of a bar (100 for a percentage). Without it, the longest bar fills the track. */
  scale?: number
}

export const ASSISTANT_IDEAS: AssistantIdea[] = [
  {
    id: "tue-closers",
    layout: "lead",
    eyebrow: "Based on Your Sales",
    title: "Tuesday nights have been slow for a month. Try closing with 3 people instead of 4.",
    impact: "Saves $96 a week",
    saves: true,
    chat: {
      intro: [
        "Tuesday sales after 6pm have averaged $410 for the last four weeks, about 30% under your other weeknights.",
        "Three closers handled nights that size without falling behind, so the fourth isn't needed.",
      ],
      card: {
        title: "Tuesday close",
        subtitle: "6p – 11p",
        blocks: [
          { type: "row", label: "Scheduled now", value: "4 closers" },
          { type: "row", label: "Suggested", value: "3 closers", tone: "good" },
          { type: "row", label: "Saves", value: "$96 a week", tone: "good" },
        ],
      },
      act: { label: "Cut to 3", reply: "Done. Next Tuesday's close has 3 shifts. I let Marco know his was dropped and offered him Thursday's open instead." },
      ask: { label: "Whose shift?", reply: "Marco's. He has the most hours this week, at 34, so dropping his keeps everyone else where they are." },
    },
  },
  {
    id: "sienna-dillan",
    layout: "swap",
    eyebrow: "Overtime",
    title: "Give Sienna's Saturday to Dillan",
    why: "Sienna is at 38 hours. Dillan has 22 and asked for more.",
    impact: "Avoids $57 in overtime",
    saves: true,
    chat: {
      intro: [
        "Sienna is at 38 hours this week, so her Saturday shift would put her into overtime.",
        "Dillan is at 22, is free Saturday, and asked for more hours last week.",
      ],
      card: {
        title: "Saturday · 10a – 6p",
        subtitle: "Barista",
        blocks: [
          { type: "person", initials: "SP", name: "Sienna Park", detail: "38 hrs this week" },
          { type: "person", initials: "DO", name: "Dillan Ortiz", detail: "22 hrs this week" },
          { type: "row", label: "Avoids", value: "$57 in overtime", tone: "good" },
        ],
      },
      act: { label: "Give to Dillan", reply: "Done. Saturday is Dillan's now. I let them both know." },
      ask: { label: "Ask Sienna first", reply: "I asked Sienna if she's okay giving it up. I'll tell you when she answers." },
    },
    from: "Sienna Park",
    to: "Dillan Ortiz",
  },
  {
    id: "sat-barista",
    layout: "coverage",
    eyebrow: "Coverage",
    title: "Add a barista Saturday 8–11am",
    impact: "Adds $54 a week in pay",
    saves: false,
    costs: true,
    chat: {
      intro: [
        "Saturday mornings from 8 to 11 have been short a barista three weeks running. Ticket times hit 9 minutes at the peak.",
        "A 3-hour shift covers the gap without touching the rest of the day.",
      ],
      card: {
        title: "New shift",
        blocks: [
          { type: "row", label: "When", value: "Saturday · 8a – 11a" },
          { type: "row", label: "Role", value: "Barista" },
          { type: "row", label: "Adds", value: "$54 a week in pay" },
        ],
      },
      act: { label: "Add shift", reply: "Added. I offered it to the 3 baristas who are free Saturday morning. I'll tell you when someone takes it." },
      ask: { label: "Who's free?", reply: "Ana, Jules and Priya are all free Saturday morning and under 30 hours this week." },
    },
    start: 6,
    on: [1, 2, 2, 2, 2, 3, 3, 2],
    need: [1, 2, 3, 3, 3, 3, 3, 2],
    fill: [8, 11],
  },
]

/**
 * The multi-location home's ideas: things only a view across locations (or across businesses like theirs on Homebase)
 * can see. How locations compare, when one is outgrowing itself, pay against the local market, the year's rhythm. No
 * single store's shift: that belongs on the store's own home.
 */
export const MULTI_ASSISTANT_IDEAS: AssistantIdea[] = [
  {
    id: "third-gym",
    layout: "compare",
    eyebrow: "Growth",
    title: "Montgomery is running near capacity. It may be time for a third gym.",
    impact: "Sales up 18% on last year",
    saves: false,
    measure: "Busiest hours, share of capacity used",
    scale: 100,
    bars: [
      { label: "Montgomery", value: 97, display: "97%", color: "var(--viz-location-montgomery)" },
      { label: "Harbor Point", value: 71, display: "71%", color: "var(--viz-location-harbor)" },
    ],
    chat: {
      intro: [
        "Montgomery's weekday evenings have been at 97% of capacity for 6 of the last 8 weeks, and its sales are up 18% on last year.",
        "Harbor Point is at 71%, so some of that demand could move there first. If Montgomery stays above 90% through spring, a third location is worth a serious look.",
      ],
      card: {
        title: "Busiest hours",
        subtitle: "Weekday evenings, last 8 weeks",
        blocks: [
          {
            type: "list",
            items: [
              { title: "Montgomery", detail: "At capacity 6 of 8 weeks", badge: "97%", tone: "warn" },
              { title: "Harbor Point", detail: "At capacity 0 of 8 weeks", badge: "71%" },
            ],
          },
          { type: "row", label: "Montgomery sales", value: "+18% on last year", tone: "good" },
        ],
      },
      act: { label: "Keep an eye on it", reply: "I'll check Montgomery's evenings every week. If it stays above 90% for another month, I'll show you what a third location's first year could look like." },
      ask: { label: "Use Harbor Point first?", reply: "Harbor Point is 12 minutes away and has room from 5 to 8pm. Offering Montgomery members its evening classes could take some pressure off before you commit to a lease." },
    },
  },
  {
    id: "bakery-labor-hour",
    layout: "compare",
    eyebrow: "Compare Your Locations",
    // Elm Street has no POS, so nothing here leans on its sales: hours only.
    title: "Elm Street schedules 38 more hours a week than East 44th on the same menu.",
    impact: "Matching would save about $640 a week",
    saves: true,
    measure: "Labor hours a week, last 4 weeks",
    bars: [
      { label: "East 44th St.", value: 212, display: "212", color: "var(--viz-location-east44)" },
      { label: "Elm Street", value: 250, display: "250", color: "var(--viz-location-elm)" },
    ],
    chat: {
      intro: [
        "Both bakeries keep the same hours and the same menu, but Elm Street schedules 38 more labor hours a week.",
        "Most of the gap is afternoons: Elm keeps 4 people on from 1 to 5pm, when East 44th runs with 2.",
      ],
      card: {
        title: "Labor hours a week",
        subtitle: "Last 4 weeks",
        blocks: [
          {
            type: "list",
            items: [
              { title: "East 44th St.", detail: "Same hours, same menu", badge: "212", tone: "good" },
              { title: "Elm Street", detail: "38 more hours a week", badge: "250", tone: "bad" },
            ],
          },
          { type: "row", label: "Matching saves", value: "About $640 a week", tone: "good" },
        ],
      },
      act: { label: "Staff Elm like East 44th", reply: "Done. I drafted next week's Elm Street schedule with East 44th's afternoon staffing and sent it to Elm's manager to review." },
      ask: { label: "Show me the hours", reply: "From 1 to 5pm, Elm has 4 people on and East 44th has 2. Mornings and evenings are close at both. Elm Street has no POS connected, so I can't tell whether its afternoons are busier." },
    },
  },
  {
    id: "front-desk-pay",
    layout: "lead",
    eyebrow: "Compared With Nearby Gyms",
    title: "Your front desk pay is $1.40 under the area's going rate. That's where your turnover is.",
    impact: "7 of the 9 people who left this year were front desk",
    saves: false,
    chat: {
      intro: [
        "Gyms near Montgomery and Harbor Point pay front desk staff $18.90 an hour on average, based on businesses like yours on Homebase. You pay $17.50.",
        "Seven of the nine people who left your gyms this year worked the front desk, most in their first 3 months. Each one costs about $4,000 to replace, counting hiring, training and the shifts others covered.",
      ],
      card: {
        title: "Front desk pay",
        subtitle: "Montgomery and Harbor Point",
        blocks: [
          { type: "row", label: "You pay", value: "$17.50 an hour" },
          { type: "row", label: "Area average", value: "$18.90 an hour" },
          { type: "row", label: "Left this year", value: "7 people", tone: "bad" },
          { type: "row", label: "Raise to match", value: "$290 a week" },
        ],
      },
      act: { label: "Draft the raise", reply: "I drafted a raise to $18.90 for all 8 front desk staff, starting next pay period. Nothing changes until you approve it in Payroll." },
      ask: { label: "Is it worth it?", reply: "It adds about $15,000 a year. If it keeps 4 of the people who'd otherwise leave, it pays for itself, before counting the shifts managers stop covering." },
    },
  },
  {
    id: "january-hiring",
    layout: "lead",
    eyebrow: "Based on Last Year",
    title: "January is your gyms' busiest month. Hire 4 people now so they're ready by the 2nd.",
    impact: "Last January ran 140 hours short",
    saves: false,
    chat: {
      intro: [
        "Last January, your gyms' sales were 32% above an average month, and you ran 140 hours short across the first three weeks.",
        "New hires took about 3 weeks to work a shift alone last year, so hiring now has them ready for the rush.",
      ],
      card: {
        title: "January rush",
        subtitle: "Montgomery and Harbor Point",
        blocks: [
          { type: "row", label: "Sales vs. an average month", value: "+32%" },
          { type: "row", label: "Short last January", value: "140 hours", tone: "bad" },
          { type: "row", label: "Suggested", value: "2 front desk, 2 trainers" },
        ],
      },
      act: { label: "Post the jobs", reply: "Done. I posted 2 front desk and 2 trainer openings for Montgomery and Harbor Point. I'll send you applicants as they come in." },
      ask: { label: "Why 4?", reply: "140 hours over three weeks is about 47 a week. Four part-timers at 12 hours each covers it, with room for a callout." },
    },
  },
]

/** The id an idea's chat (and its done state) goes by. */
export const ideaTargetId = (id: string) => `idea-${id}`
