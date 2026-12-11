import { createContext, useContext } from "react"
import type { ShiftmatesPerson } from "../types"

/**
 * Swift `ShiftmatesEventHandler`: what the Shiftmates rows tell the screen about. Not part of `MyShiftEventHandler`
 * (the Swift keeps it separate too), so the screen provides it; outside one, nothing happens.
 */
export type ShiftmatesEventHandler = {
  showProfile: (person: ShiftmatesPerson) => void
  message: (person: ShiftmatesPerson) => void
}
const NO_OP: ShiftmatesEventHandler = { showProfile: () => {}, message: () => {} }
const HandlerContext = createContext<ShiftmatesEventHandler>(NO_OP)
export const ShiftmatesHandlerProvider = HandlerContext.Provider
export const useShiftmatesHandler = () => useContext(HandlerContext)
