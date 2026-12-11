import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { LOCATIONS } from "@/data/locations"
import { useLocationStore } from "@/store/useLocationStore"
import { USER_TYPES, canSwitchLocation, useUserTypeStore } from "@/store/useUserTypeStore"

/** The prototype's page controls above the device: who is looking. (Device options sit just above the frame: see DeviceControls. The notes switch is under it: see PrototypeFooter.) */
export function UserTypeToggle() {
  const type = useUserTypeStore((s) => s.type)
  const setType = useUserTypeStore((s) => s.setType)
  const setLocation = useLocationStore((s) => s.setLocation)
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 px-3 type-body-small text-[#5a5666] dark:text-neutral-400">
      <div className="flex items-center gap-3">
      <SegmentedControl
        className="w-[500px] max-w-full"
        value={type}
        onChange={(t) => {
          setType(t)
          // A single-location owner/manager is pinned to their location.
          if (!canSwitchLocation(t)) setLocation(LOCATIONS[0].id)
        }}
        options={USER_TYPES.map((t) => ({ ...t, label: <span className="whitespace-nowrap">{t.label}</span> }))}
      />
      </div>
    </div>
  )
}
