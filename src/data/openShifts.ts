import { DEMO_TODAY } from "@/lib/dates"

/** A shift nobody's on yet, that the signed-in person could ask to pick up. Dates are days of the demo month. */
export type OpenShift = { id: string; date: number; start: number; end: number; role: string }

/** Open shifts this month at each location, all after today and none on a day the person already works there. */
const OPEN: Record<string, OpenShift[]> = {
  montgomery: [
    { id: "m-17", date: 17, start: 7, end: 13, role: "Front desk" },
    { id: "m-20", date: 20, start: 16, end: 22, role: "Floor lead" },
    { id: "m-25", date: 25, start: 9, end: 15, role: "Front desk" },
  ],
  harbor: [
    { id: "h-19", date: 19, start: 10, end: 18, role: "General manager" },
    { id: "h-31", date: 31, start: 8, end: 14, role: "Front desk" },
  ],
  east44: [
    { id: "e-18", date: 18, start: 6, end: 12, role: "Baker" },
    { id: "e-23", date: 23, start: 11, end: 17, role: "Counter" },
  ],
  elm: [
    { id: "l-16", date: 16, start: 6, end: 12, role: "Baker" },
    { id: "l-24", date: 24, start: 12, end: 18, role: "Counter" },
  ],
}

export function openShiftsAt(locId: string): (OpenShift & { weekday: number })[] {
  const year = DEMO_TODAY.getFullYear()
  const month = DEMO_TODAY.getMonth()
  return (OPEN[locId] ?? [])
    .filter((s) => s.date > DEMO_TODAY.getDate())
    .map((s) => ({ ...s, weekday: (new Date(year, month, s.date).getDay() + 6) % 7 }))
}
