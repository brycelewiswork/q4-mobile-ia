import type { HomeHeader } from "@/data/locations"

/**
 * Who Home's heading is written for. A multi-location user looking at one location reads the single-location manager
 * set, since the multi set talks about every location at once.
 */
export type HeaderPersona = "employee" | "manager" | "multi"

/**
 * Other headings each persona might see, for the remix button beside Home's title. Remix 0 is the location's own
 * heading; each tap steps through these, then back round to it. Demo copy.
 */
export const HEADER_REMIXES: Record<HeaderPersona, HomeHeader[]> = {
  employee: [
    { title: "Morning, Riley", subtitle: "Your shift starts at 9am. You can clock in from the parking lot.", strong: "9am" },
    { title: "Nice work this week, Riley", subtitle: "You’ve worked 28 hours so far. Payday is Friday.", strong: "Payday is Friday" },
    { title: "Up for an extra shift?", subtitle: "Harbor Point needs someone Saturday morning.", strong: "Saturday morning" },
    { title: "Break time soon", subtitle: "Your 30-minute break starts at 11:30am.", strong: "11:30am" },
    { title: "Good news, Riley", subtitle: "Alex took your Friday shift. Your swap was approved.", strong: "Your swap was approved" },
    { title: "Your schedule is out", subtitle: "Next week you’re on 4 shifts, starting Monday at 7am.", strong: "4 shifts" },
    { title: "Almost done, Riley", subtitle: "Two hours left on today’s shift. You’re off at 5pm.", strong: "off at 5pm" },
    { title: "Tips are in", subtitle: "You made $46 in tips yesterday. It’s in your next paycheck.", strong: "$46 in tips" },
    { title: "Time off approved", subtitle: "You’re off next Friday through Sunday. Enjoy it.", strong: "next Friday through Sunday" },
    { title: "Heads up, Riley", subtitle: "Your Thursday shift moved to 10am. Kelli made the change.", strong: "moved to 10am" },
  ],
  manager: [
    { title: "Ahead of last Wednesday", subtitle: "Sales are up 6% so far, mostly from the morning rush." },
    { title: "A new hire starts today", subtitle: "Jordan’s first shift is at 10am. Their onboarding is done.", strong: "at 10am" },
    { title: "Payroll is ready to approve", subtitle: "Every timecard is in, so it goes out on time Friday." },
    { title: "Every shift is covered this week", subtitle: "Alex picked up Saturday’s open shift last night." },
    { title: "Labor is right on target", subtitle: "You’ve kept hours in line with sales all week." },
    { title: "Time off is all sorted", subtitle: "Both requests for next weekend are approved, and their shifts are covered." },
    { title: "Your best Wednesday this month", subtitle: "Sales are up 11% on a usual Wednesday so far." },
  ],
  multi: [
    { title: "East 44th is having a big day", subtitle: "Sales are up 18% on a usual Wednesday. Labor is holding steady.", strong: "up 18%" },
    { title: "Labor is under target everywhere", subtitle: "Every location is running lean on hours this week." },
    { title: "Payroll is ready at all 4", subtitle: "Every timecard is in across your locations." },
    { title: "Every shift is covered", subtitle: "All 4 schedules for next week are published.", strong: "All 4 schedules" },
    { title: "6 people applied at Elm Street", subtitle: "All for the barista role, in just this week." },
    { title: "Your best week this quarter", subtitle: "Sales are up 9% across your locations. Labor stayed on target.", strong: "up 9%" },
  ],
}

/** The heading to show at remix `i`: 0 is the location's own, then each remix in turn. */
export function remixedHeader(persona: HeaderPersona, base: HomeHeader, i: number): HomeHeader {
  const list = HEADER_REMIXES[persona]
  const at = i % (list.length + 1)
  return at === 0 ? base : list[at - 1]
}
