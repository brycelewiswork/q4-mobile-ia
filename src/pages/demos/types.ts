import type * as React from "react"

export type DemoEntry = {
  /** Library name, shown in the side navigation and the category lists. */
  lib: string
  /** Short role descriptor, shown beside libraries without a demo. */
  role: string
  /** For a library demonstrated on its own page (e.g. dialkit on /inputs). */
  href?: string
  /** Optional pinned version shown alongside the lib badge. */
  version?: string
  /** Optional docs link surfaced on the demo card. */
  docsUrl?: string
  /** Live demo. Omit for libraries with nothing to demo on their own (Vite, three, …). */
  Component?: React.ComponentType
}
