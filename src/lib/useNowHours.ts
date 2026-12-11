import { useEffect, useState } from "react"

/** The current time as hours since midnight (13.5 = 1:30p), refreshed each minute. */
export function useNowHours() {
  const read = () => {
    const d = new Date()
    return d.getHours() + d.getMinutes() / 60
  }
  const [now, setNow] = useState(read)
  useEffect(() => {
    const id = window.setInterval(() => setNow(read()), 60_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}
