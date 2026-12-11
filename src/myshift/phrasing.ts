/** Swift `TimeClockPhrasing` and `ShiftMoment.duration`: how My Shift says times, days and lengths. */

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const NBSP = " "

/** "Monday". */
export const weekday = (d: Date) => WEEKDAYS[d.getDay()]

/** "9 am" on the hour, "9:30 am" otherwise, with a no-break space so it stays on one line. */
export function time(d: Date): string {
  const h = d.getHours()
  const m = d.getMinutes()
  const hh = h % 12 || 12
  return `${m === 0 ? hh : `${hh}:${String(m).padStart(2, "0")}`}${NBSP}${h < 12 ? "am" : "pm"}`
}

/** "Monday 9 am to 5:30 pm". */
export const shift = (start: Date, end: Date) => `${weekday(start)} ${time(start)} to ${time(end)}`

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}
/** "Thursday, December 3rd". */
export const fullDate = (d: Date) => `${weekday(d)}, ${MONTHS[d.getMonth()]} ${ordinal(d.getDate())}`

/** "Wednesday, Dec 2" (`.dateTime.weekday(.wide).month(.abbreviated).day()`). */
export const dayMonth = (d: Date) => `${weekday(d)}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`

/** "a Baker", "an Admin", without the role. */
export const article = (role: string) => ("aeiou".includes(role.toLowerCase()[0] ?? "") ? "an" : "a")

/** `ShiftMoment.duration`: "1h 15m", "10m"; under a minute reads as a minute. */
export function duration(ms: number): string {
  const mins = Math.max(1, Math.floor(Math.max(ms, 60_000) / 60_000))
  if (ms < 3_600_000) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m ? `${h}h ${m}m` : `${h}h`
}

/** The end of day's "8h 14m" (hours and minutes, abbreviated). */
export function hoursMinutes(ms: number): string {
  const mins = Math.round(ms / 60_000)
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`
}

export const currency = (n: number) => n.toLocaleString("en-US", { style: "currency", currency: "USD" })
