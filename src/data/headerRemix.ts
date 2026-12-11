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
    { title: "Morning, Bryce", subtitle: "Your shift starts at 9am. You can clock in from the parking lot.", strong: "9am" },
    { title: "Nice work this week, Bryce", subtitle: "You’ve worked 28 hours so far. Payday is Friday.", strong: "Payday is Friday" },
    { title: "Up for an extra shift?", subtitle: "Harbor Point needs someone Saturday morning.", strong: "Saturday morning" },
    { title: "Break time soon", subtitle: "Your 30-minute break starts at 11:30am.", strong: "11:30am" },
    { title: "Good news, Bryce", subtitle: "Alex took your Friday shift. Your swap was approved.", strong: "Your swap was approved" },
    { title: "Your schedule is out", subtitle: "Next week you’re on 4 shifts, starting Monday at 7am.", strong: "4 shifts" },
    { title: "Almost done, Bryce", subtitle: "Two hours left on today’s shift. You’re off at 5pm.", strong: "off at 5pm" },
    { title: "Tips are in", subtitle: "You made $46 in tips yesterday. It’s in your next paycheck.", strong: "$46 in tips" },
    { title: "Time off approved", subtitle: "You’re off next Friday through Sunday. Enjoy it.", strong: "next Friday through Sunday" },
    { title: "Heads up, Bryce", subtitle: "Your Thursday shift moved to 10am. Kelli made the change.", strong: "moved to 10am" },
  ],
  manager: [
    { title: "The rush lands at 11", subtitle: "You’re fully staffed for it. 3 tasks to finish before then.", strong: "3 tasks" },
    { title: "Running a little lean today", subtitle: "Labor is 2 points under target. One shift is still open.", strong: "One shift is still open", inbox: true },
    { title: "Quiet morning, busy afternoon", subtitle: "Most of your team clocks in after 1pm. 2 timesheets need your review.", strong: "2 timesheets need your review", inbox: true },
    { title: "Everyone showed up on time", subtitle: "No late clock-ins so far. Labor is right on target.", strong: "right on target" },
    { title: "Payroll runs Friday", subtitle: "Approve timesheets by Thursday night. 4 are still open.", strong: "4 are still open", inbox: true },
    { title: "Two time-off requests in", subtitle: "Both are for next weekend. Approve them before you build the schedule.", strong: "next weekend", inbox: true },
    { title: "Overtime is creeping up", subtitle: "Alex is at 38 hours with two shifts left this week.", strong: "38 hours" },
    { title: "A new hire starts today", subtitle: "Jordan’s first shift is at 10am. Their onboarding is done.", strong: "at 10am" },
    { title: "Next week’s schedule is ready", subtitle: "Every shift is covered. Publish it so your team can see it.", strong: "Publish it", inbox: true },
    { title: "Slow afternoon ahead", subtitle: "Sales usually dip after 2pm on Wednesdays. You could send one person home early.", strong: "send one person home early" },
  ],
  multi: [
    { title: "All 4 locations are open", subtitle: "Labor is on target everywhere but Elm Street. 7 things need your review.", strong: "7 things need your review", inbox: true },
    { title: "East 44th is having a big day", subtitle: "Sales are up 18% on a usual Wednesday. Labor is holding steady.", strong: "up 18%" },
    { title: "A quiet Wednesday all round", subtitle: "Every location is under target. 3 timesheets need your review.", strong: "3 timesheets need your review", inbox: true },
    { title: "Montgomery is short a closer", subtitle: "One shift tonight is still open. 5 other things need your review.", strong: "5 other things need your review", inbox: true },
    { title: "Payroll runs Friday for all 4", subtitle: "12 timesheets are still open across your locations.", strong: "12 timesheets", inbox: true },
    { title: "Harbor Point is your quietest today", subtitle: "Labor there is 4 points under target. The others are on track.", strong: "4 points under target" },
    { title: "Overtime is up at 2 locations", subtitle: "Montgomery and East 44th have 3 people near 40 hours.", strong: "3 people near 40 hours" },
    { title: "Every shift is covered", subtitle: "All 4 schedules for next week are published.", strong: "All 4 schedules" },
    { title: "Elm Street is hiring", subtitle: "6 people applied for the barista role this week. 2 are ready to interview.", strong: "2 are ready to interview", inbox: true },
    { title: "Your best week this quarter", subtitle: "Sales are up 9% across your locations. Labor stayed on target.", strong: "up 9%" },
  ],
}

/** The heading to show at remix `i`: 0 is the location's own, then each remix in turn. */
export function remixedHeader(persona: HeaderPersona, base: HomeHeader, i: number): HomeHeader {
  const list = HEADER_REMIXES[persona]
  const at = i % (list.length + 1)
  return at === 0 ? base : list[at - 1]
}
