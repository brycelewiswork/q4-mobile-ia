import type { ScheduledShift } from "@/data/locations"

/**
 * Who is working, late and on break right now, from the location's own schedule. Late is a shift marked as not clocked
 * in, from its start until it ends; On break is a planned break that's running. Nothing is staged, so the counts differ
 * by location and by the hour, and can be zero. The Inbox stack on the OAM home leads with the same late person.
 */
export function rightNow(schedule: ScheduledShift[], now: number) {
  const onClock = schedule.filter((r) => r.start <= now && now < r.end)
  const late = onClock.filter((r) => r.late)
  const here = onClock.filter((r) => !r.late)
  const onBreak = here.filter((r) => r.breaks.some((b) => b.start <= now && now < b.end))
  return { working: here.filter((r) => !onBreak.includes(r)), late, onBreak }
}
