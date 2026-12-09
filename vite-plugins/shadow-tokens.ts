import { readFileSync } from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"

/**
 * `virtual:shadow-tokens` — the `--shadow-*` tiers read straight out of
 * `src/index.css`, so `index.css` stays the one source of truth for elevation.
 *
 * Tailwind inlines theme values into its `shadow-*` utilities (they never exist
 * as runtime variables), so JS can't read them from the DOM. The squircle
 * shadow plates and the /shadows editor import this module instead, and it
 * reloads whenever `index.css` changes.
 */

const ID = "virtual:shadow-tokens"
const RESOLVED = "\0" + ID
const TIER_RE = /^\s*--shadow-(2xs|xs|sm|md|lg|xl|2xl):\s*([^;]+);/gm

function readTiers(file: string): Record<string, string> {
  const css = readFileSync(file, "utf8")
  const tiers: Record<string, string> = {}
  for (const m of css.matchAll(TIER_RE)) tiers[m[1]] ??= m[2].trim()
  return tiers
}

export function shadowTokensPlugin(): Plugin {
  let file = ""
  return {
    name: "shadow-tokens",
    configResolved(config) {
      file = path.resolve(config.root, "src/index.css")
    },
    resolveId(id) {
      return id === ID ? RESOLVED : undefined
    },
    load(id) {
      if (id !== RESOLVED) return undefined
      this.addWatchFile(file)
      return `export default ${JSON.stringify(readTiers(file))}`
    },
    handleHotUpdate({ file: changed, server }) {
      if (path.resolve(changed) !== file) return
      const mod = server.moduleGraph.getModuleById(RESOLVED)
      if (mod) server.reloadModule(mod)
    },
  }
}
