import { IconDeviceMobile, IconDeviceTablet, IconRectangle, IconRectangleVertical } from "@tabler/icons-react"
import { SegmentedControl } from "@/components/ios/SegmentedControl"
import { TABLET_ENABLED, useViewStore } from "@/store/useViewStore"

/** Which device the prototype is shown on: phone or tablet, and how it's held. Sits just above the frame. iOS only, so no platform switch; with tablets off it renders nothing. */
export function DeviceControls() {
  const device = useViewStore((s) => s.device)
  const setDevice = useViewStore((s) => s.setDevice)
  const orientation = useViewStore((s) => s.orientation)
  const setOrientation = useViewStore((s) => s.setOrientation)
  return (
    <div className="flex flex-col items-center gap-3">
    <div className="flex items-center gap-3">
      {TABLET_ENABLED && (
        <>
      <SegmentedControl
        className="w-[84px]"
        value={device}
        onChange={setDevice}
        options={[
          { id: "phone", label: <IconDeviceMobile size={18} stroke={1.75} />, ariaLabel: "Phone" },
          { id: "tablet", label: <IconDeviceTablet size={18} stroke={1.75} />, ariaLabel: "Tablet" },
        ]}
      />
      <SegmentedControl
        className="w-[84px]"
        value={orientation}
        onChange={setOrientation}
        options={[
          { id: "portrait", label: <IconRectangleVertical size={18} stroke={1.75} />, ariaLabel: "Portrait" },
          { id: "landscape", label: <IconRectangle size={18} stroke={1.75} />, ariaLabel: "Landscape" },
        ]}
      />
        </>
      )}
    </div>
    </div>
  )
}
