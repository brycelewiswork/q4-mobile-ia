import type { PromoCardContent } from "@/components/ios/PromoCard"

/**
 * The banner carousel on the employee's Home, under the Shifts card (Figma 400:35332). A mix on purpose: announcements can be dismissed;
 * paperwork and deadlines can't, so they stay until they're done.
 */
/** Off the home now (see Home.tsx). W-4 is the employee's first top card (PromoCards); the other two are Inbox notifications. */
export const HOME_BANNERS: PromoCardContent[] = [
  { id: "w4", title: "Sign your W-4", text: "Your manager needs it before your first paycheck.", action: "Sign now" },
  { id: "availability", title: "Add your availability", text: "Managers schedule around it, so you get shifts that fit.", action: "Add availability", dismissible: true },
  { id: "hours", title: "Payday is Friday", text: "Check your hours by Thursday so every shift is counted.", action: "Review hours" },
]

