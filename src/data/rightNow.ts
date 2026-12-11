import type { ScheduledShift } from "@/data/locations"

/**
 * Who is working, late and on break right now. Late and On break are staged for the demo, since there are no clock-ins:
 * the shift that started most recently hasn't clocked in (late), and if no planned break is running, the longest-on
 * person is on one. Both need someone on the clock, so the Schedule card reads at least one of each whenever two or more
 * are on. The Inbox stack on the OAM home leads with the same late person.
 */
export function rightNow(schedule: ScheduledShift[], now: number) {
  const onClock = schedule.filter((r) => r.start <= now && now < r.end)
  const late = onClock.length > 1 ? [onClock.reduce((a, b) => (b.start > a.start ? b : a))] : []
  const here = onClock.filter((r) => !late.includes(r))
  let onBreak = here.filter((r) => r.breaks.some((b) => b.start <= now && now < b.end))
  if (!onBreak.length && here.length > 1) onBreak = [here[0]]
  return { working: here.filter((r) => !onBreak.includes(r)), late, onBreak }
}
