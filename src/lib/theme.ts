import { useEffect } from "react"
import { useTheme } from "next-themes"

export type ThemeChoice = "system" | "light" | "dark"

/** next-themes' `theme`, narrowed: anything it doesn't recognise reads as following the device. */
export function useThemeChoice(): [ThemeChoice, (t: ThemeChoice) => void] {
  const { theme, setTheme } = useTheme()
  const choice: ThemeChoice = theme === "light" || theme === "dark" ? theme : "system"
  return [choice, setTheme]
}

const FOLLOW_KEY = "theme-follows-device"

/**
 * Once per device: drop any stored Light or Dark so the app follows the device again. An earlier stage toggle saved
 * Light whenever it mounted (on a phone held sideways, or laid out wider while Safari switched tabs), which stopped
 * the app following the phone. A choice made after this runs is kept.
 */
export function useFollowDeviceOnce() {
  const { setTheme } = useTheme()
  useEffect(() => {
    try {
      if (localStorage.getItem(FOLLOW_KEY)) return
      localStorage.setItem(FOLLOW_KEY, "1")
      setTheme("system")
    } catch {
      // Storage blocked: nothing was saved to undo.
    }
  }, [setTheme])
}
