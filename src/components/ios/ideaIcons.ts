import { IconBuildingPlus, IconCash, IconScale, IconUserMinus, IconUserPlus, type Icon } from "@tabler/icons-react"

/** Each idea's icon says what it asks for: fewer people, a hire, a raise, a new location, a comparison. A bulb only if one isn't listed. */
export const IDEA_ICON: Record<string, Icon> = {
  "tue-closers": IconUserMinus,
  "january-hiring": IconUserPlus,
  "front-desk-pay": IconCash,
  "third-gym": IconBuildingPlus,
  "bakery-labor-hour": IconScale,
}
