import type { MyShiftLocationViewState } from "../types"

/** Swift `previewLocation` (MyShiftView.swift). */
export const previewLocation: MyShiftLocationViewState = {
  name: "Fort Collins Food Co-Op",
  address: "250 E Mountain Ave\nFort Collins, CO 80524",
  latitude: 40.5878,
  longitude: -105.074,
  geofenceRadius: 150,
}

/** No coordinates: the name and address alone, full width, no map. */
export const previewLocationNoMap: MyShiftLocationViewState = {
  name: "Fort Collins Food Co-Op",
  address: "250 E Mountain Ave\nFort Collins, CO 80524",
}
