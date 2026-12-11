import type { InboxNote } from "@/data/inbox"
import { shortLocationName, type Location } from "@/data/locations"

/**
 * The Inbox's contents, from two sources Taylor shared:
 * - Real notification copy, from the notification settings audit
 *   (pioneerworks/design-playground, prototypes/2026-10-19-notification-settings-audit/src/data/copy.json). Each
 *   entry's `src` is the key it came from. Placeholders are filled with this location's people and shifts.
 * - The manager's agentic items, from the Notification Archive prototype
 *   (prototypes/2026-11-13-notification-archive/src/data.ts): what the Assistant did or found. These carry
 *   `agentic` and only show while the Assistant is on (the switch beside the phone).
 *
 * Rows read as a bold name and the rest of the sentence, so a notification that opens with a person's name
 * ("%{requester} would like to trade…") is split there; one that doesn't gets its title as the bold line.
 */

const initialsOf = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("")

export function employeeNotes(loc: Location): InboxNote[] {
  const mate = (i: number) => loc.team[i % loc.team.length]
  const id = (s: string) => `${loc.id}-emp-${s}`
  const place = shortLocationName(loc)
  const person = (i: number) => ({ name: mate(i).name, initials: initialsOf(mate(i).name) })
  return [
    // trade_request (push): "%{requester} would like to trade their %{time} shift with you."
    { id: id("trade"), category: "scheduling", ...person(1), text: "would like to trade their Thu, Oct 15 7:00 AM shift with you.", time: "25m", pending: true, title: "Shift Trade Request", notification: "trade_request", replies: [{ label: "Accept", reply: `Accepted. A manager at ${place} still has to approve the trade.` }, { label: "Decline", reply: `Declined. ${mate(1).name.split(" ")[0]} will see that you can't take it.` }] },
    // cover_request (push): "You're invited to cover %{requester}'s %{role_name} shift, %{shift_day} (%{shift_time})."
    { id: id("cover"), category: "scheduling", name: "Cover Request", icon: "calendar", text: `You're invited to cover ${mate(2).name.split(" ")[0]}'s ${mate(2).role} shift, Sat, Oct 17 (8:00 AM – 4:00 PM).`, time: "1h", pending: true, title: "Cover Request", notification: "cover_request", replies: [{ label: "Accept", reply: "Accepted. Once a manager approves it, the shift is yours." }, { label: "Decline", reply: "Declined." }] },
    // From the old home banner carousel (src/data/banners.ts), moved here per Taylor: a nudge and a reminder, not cards.
    { id: id("availability"), category: "scheduling", name: "Add your availability", icon: "calendar", text: "Managers schedule around it, so you get shifts that fit.", time: "2h", pending: true, title: "Availability", notification: "home banner: availability", replies: [{ label: "Add availability", reply: "Opening your availability." }] },
    { id: id("payday-friday"), category: "payroll", name: "Payday is Friday", icon: "pay", text: "Check your hours by Thursday so every shift is counted.", time: "Today", pending: true, title: "Payday", notification: "home banner: hours", replies: [{ label: "Review hours", reply: "Opening your hours for this pay period." }] },
    // schedule_published (push): "%{name} posted a new schedule for %{start_date} at %{location}."
    { id: id("published"), category: "scheduling", ...person(0), text: `posted a new schedule for Oct 19 at ${place}.`, time: "3h", title: "Schedule Changed", notification: "schedule_published" },
    // claim_request_approved (push): "Your request to work an open shift on %{date} was approved!"
    { id: id("claim"), category: "scheduling", name: "Open Shift", icon: "calendar", text: "Your request to work an open shift on Thu, Oct 15 was approved!", time: "5h", title: "Open Shift", notification: "claim_request_approved" },
    // trade_request_accepted (push): "%{first_name} accepted your shift trade. Note: A manager must still approve…"
    { id: id("trade-accepted"), category: "scheduling", ...person(3), text: "accepted your shift trade. A manager must still approve your request before it is final.", time: "Yesterday", title: "Shift Trade", notification: "trade_request_accepted" },
    // task_manager_task_created (push)
    { id: id("tasks"), category: "scheduling", name: "Tasks", icon: "tasks", text: "New tasks will appear on your next shift. View all tasks.", time: "Yesterday", title: "Tasks", notification: "task_manager_task_created" },
    // clock_out_reminder (push): "Don't forget to clock out! Your shift was scheduled to end at %{time}."
    { id: id("clock-out"), category: "scheduling", name: "Clock Out reminder", icon: "clock", text: "Don't forget to clock out! Your shift was scheduled to end at 8:00 PM.", time: "Tue", title: "Clock Out reminder", notification: "clock_out_reminder" },
    // new_shoutout (push): "%{sending_user} just recognized you for a job well done"
    { id: id("shoutout"), category: "scheduling", ...person(4), text: "just recognized you for a job well done", time: "Tue", title: "Shout Out", notification: "new_shoutout" },
    // timeoff_status_changed / Single day: "Your time off request for %{start_at} has been %{status}"
    { id: id("time-off"), category: "scheduling", name: "Time Off", icon: "calendar", text: "Your time off request for Mon, Oct 5 has been approved", time: "Mon", title: "TimeOff", notification: "timeoff_status_changed" },
    // pay_stub (push): "💰 It's payday! View your pay stub for %{pay_period}"
    { id: id("payday"), category: "payroll", name: "Payday", icon: "pay", text: "💰 It's payday! View your pay stub for Sep 28 – Oct 11", time: "Mon", title: "Pay Stub", notification: "pay_stub" },
    // profile (push): "You've clocked in on-time 5 shifts in a row. Keep it up!"
    { id: id("streak"), category: "scheduling", name: "Achievement", icon: "award", text: "You've clocked in on-time 5 shifts in a row. Keep it up!", time: "Sun", title: "Achievement", notification: "profile" },
  ]
}

/** "11:30 AM" from decimal hours. */
const clockLabel = (h: number) => `${((Math.floor(h) + 11) % 12) + 1}:${String(Math.round((h % 1) * 60)).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`

/** The late notification for whoever on today's schedule hasn't clocked in, with the two ways to handle it. */
function lateNote(loc: Location, id: string): InboxNote[] {
  const late = loc.schedule.find((s) => s.late)
  if (!late) return []
  const first = late.who.split(" ")[0]
  return [
    {
      id,
      category: "scheduling",
      name: late.who,
      initials: initialsOf(late.who),
      text: `has not clocked in for their ${clockLabel(late.start)} ${late.role.toLowerCase()} shift`,
      time: "18m",
      pending: true,
      attention: true,
      title: "Someone is late.",
      notification: "late_shift",
      replies: [
        { label: "Message them", reply: `Message sent to ${first}, asking if they're on the way.` },
        { label: "Find cover", reply: `Asked the team who can cover ${first}'s shift. You'll hear as soon as someone says yes.` },
      ],
    },
  ]
}

export function managerNotes(loc: Location): InboxNote[] {
  const mate = (i: number) => loc.team[i % loc.team.length]
  const first = (i: number) => mate(i).name.split(" ")[0]
  const id = (s: string) => `${loc.id}-note-${s}`
  const place = shortLocationName(loc)
  const person = (i: number) => ({ name: mate(i).name, initials: initialsOf(mate(i).name) })
  return [
    // --- The Assistant's (agentic; only while the Assistant is on) ---
    { id: id("draft"), category: "assistant", name: "Assistant", text: "drafted next week's schedule", time: "8m", pending: true, title: "Schedule draft", agentic: true },
    { id: id("ot"), category: "assistant", name: "Assistant", text: `${first(1)} is close to overtime`, time: "1h", pending: true, action: "Fix", attention: true, title: "Overtime risk", agentic: true, work: { steps: [`Checking ${first(1)}'s hours`, "Finding someone to cover", `Moving 3 hours to ${first(2)}`], done: `Moved 3 hours to ${first(2)}` } },
    { id: id("run"), category: "payroll", name: "Payroll", text: "Oct 5–11 is ready to submit", time: "2h", pending: true, action: "Submit", title: "Payroll ready", agentic: true, work: { steps: ["Checking timesheets", "Totaling hours and tips", "Submitting Oct 5–11"], done: "Submitted Oct 5–11" } },
    // Archive: n-weekend-update, n-assistant-reminders, n-hiring-screen.
    { id: id("weekend"), category: "assistant", name: "Assistant", text: "sent your Weekend Update", time: "Just now", pending: true, title: "Weekend Update", agentic: true, detail: "Friday dinner is staffed, and Saturday's open shift has 2 claims waiting on you. Sunday is light: 3 people on." },
    { id: id("reminders"), category: "payroll", name: "Payroll", text: "sent timesheet reminders", time: "Yesterday", title: "Timesheet reminders", agentic: true, detail: "Nudged the 4 people who haven't submitted their timesheets for Oct 5–11." },
    { id: id("screen"), category: "hiring", name: "Hiring", text: "screened 6 applicants", time: "6h", title: "Applicants screened", agentic: true, detail: "3 advance to interview for Line Cook. The other 3 don't have the availability you need." },
    { id: id("recap"), category: "assistant", name: "Assistant", text: "summarized last week's labor", time: "Sun", title: "Labor recap", agentic: true },

    // --- Real notifications (always on) ---
    // late_shift (push): "%{user} has not clocked in for their %{time} %{location} shift"
    // Late comes from the schedule itself (the shift marked as not clocked in), so it's the same person the Schedule
    // card and the Inbox stack name. A location where everyone's in has none.
    ...lateNote(loc, id("late")),
    // going_to_exceed_threshold (push): "Based on the current schedule, %{user} is going to exceed the %{threshold} hour threshold…"
    { id: id("threshold"), category: "scheduling", ...person(1), text: "is going to exceed the 40 hour threshold you've set for the week, based on the current schedule.", time: "1h", pending: true, title: "Overtime threshold", notification: "going_to_exceed_threshold" },
    // claim_request_created (push): "An open shift has been claimed and is awaiting approval"
    { id: id("claim"), category: "scheduling", name: "Open Shift Claim", icon: "calendar", text: "An open shift has been claimed and is awaiting approval", time: "2h", pending: true, title: "Open Shift Claim", notification: "claim_request_created", replies: [{ label: "Approve", reply: "Approved. They're on the schedule." }, { label: "Decline", reply: "Declined. The shift is open again." }] },
    // Alerts::MissedClockOut: "{{name}} has missed clock out"
    { id: id("missed-out"), category: "payroll", ...person(4), text: "has missed clock out", time: "Yesterday", pending: true, title: "Missing Clock Out", notification: "Alerts::MissedClockOut", replies: [{ label: "Add clock out", reply: "Clock out added at the scheduled end, 4:00 PM." }] },
    // Alerts::MissingWageRate: "{{name}} has a missing wage rate"
    { id: id("wage"), category: "payroll", ...person(2), text: "has a missing wage rate", time: "Yesterday", pending: true, title: "Missing Wage Rate", notification: "Alerts::MissingWageRate" },
    // Alerts::JobRequestApplication: "%{full_name} has applied for the %{job_request_title} job at %{profile_title}."
    { id: id("apply"), category: "hiring", name: "Maya Ortiz", initials: "MO", text: `has applied for the Line Cook job at ${place}.`, time: "3h", pending: true, title: "New applicant", notification: "Alerts::JobRequestApplication" },
    // pending_job (push): "%{employee_name} is requesting to be added to %{location}. Open the app to confirm."
    { id: id("pending-job"), category: "hiring", name: "Theo Nguyen", initials: "TN", text: `is requesting to be added to ${place}.`, time: "Yesterday", pending: true, title: "Employee Request", notification: "pending_job", replies: [{ label: "Add to team", reply: "Theo is on the team now." }] },
    // Alerts::EarlyClockIn: "{{name}} clocked in at {{actual_start_at}} (scheduled {{scheduled_start_at}})"
    { id: id("early"), category: "scheduling", ...person(5), text: "clocked in at 8:48 AM (scheduled 9:00 AM)", time: "Mon", title: "Early Clock In", notification: "Alerts::EarlyClockIn" },
    // Alerts::ExpiredCertificate: "%{user}'s %{certificate} certificate is expiring"
    { id: id("cert"), category: "hiring", name: "Certificate", icon: "briefcase", text: `${mate(0).name}'s Food Handler certificate is expiring`, time: "Mon", title: "Certificate", notification: "Alerts::ExpiredCertificate" },
    // Alerts::UserMergeRequest: "{{name}} has accepted your invitation and updated their personal information."
    { id: id("offer"), category: "hiring", name: "Leo Park", initials: "LP", text: "has accepted your invitation and updated their personal information.", time: "Mon", title: "Invitation Accepted", notification: "Alerts::UserMergeRequest" },
    // payroll_issues_manager_notification
    { id: id("payroll-info"), category: "payroll", name: "Payroll", icon: "pay", text: "Team members are missing payroll info and cannot be paid yet. They've been notified to update their information.", time: "Tue", title: "Your team members have missing info", notification: "payroll_issues_manager_notification" },
  ]
}
