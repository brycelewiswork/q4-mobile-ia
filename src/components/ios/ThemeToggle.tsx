import { IconCircleHalf2, IconMoon, IconSun } from "@tabler/icons-react"
import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { useThemeChoice } from "@/lib/theme"

/** Automatic / light / dark for the prototype, on the web page below the phone: three icons. Automatic follows the
 *  device and is the default; nothing here picks a mode on its own, or the app would stop following the phone. */
export function ThemeToggle() {
  const [choice, setChoice] = useThemeChoice()
  return (
    <SegmentedControl
      className="w-[132px]"
      value={choice}
      onChange={setChoice}
      options={[
        { id: "system", ariaLabel: "Automatic", label: <IconCircleHalf2 size={18} stroke={1.75} /> },
        { id: "light", ariaLabel: "Light", label: <IconSun size={18} stroke={1.75} /> },
        { id: "dark", ariaLabel: "Dark", label: <IconMoon size={18} stroke={1.75} /> },
      ]}
    />
  )
}
