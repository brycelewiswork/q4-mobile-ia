/**
 * One color per role, the same everywhere a role is color-coded (the Shifts bar, the Roles card, the clock-in role
 * tag). Roles take the data-viz series slots (viz-colors.css) in a fixed order within each business, so the roles
 * you see together are always slots 1–5: the hues kept furthest apart. A gym's roles and a bakery's never share a
 * screen, so they can reuse the same slots.
 */
const ROLE_SLOT: Record<string, number> = {
  // Gyms
  "Front desk": 1,
  "Floor lead": 2,
  Trainer: 3,
  Maintenance: 4,
  "General manager": 5,
  // Bakeries
  Counter: 1,
  Baker: 2,
  Barista: 3,
  "Shift lead": 4,
  "Opening manager": 5,
}

/** A role's slot, 1–8. A role we haven't placed takes a stable one from the back of the order (6–8). */
export const roleSlot = (role: string) => ROLE_SLOT[role] ?? 6 + ([...role].reduce((n, c) => n + c.charCodeAt(0), 0) % 3)

/** The role's color: a bar, a dot, a segment. */
export const roleColor = (role: string) => `var(--viz-series-${roleSlot(role)})`
/** A soft fill in the role's hue, for a tag behind text. */
export const roleTint = (role: string) => `var(--viz-series-${roleSlot(role)}-tint)`
/** Text on `roleTint`. */
export const roleInk = (role: string) => `var(--viz-series-${roleSlot(role)}-ink)`
