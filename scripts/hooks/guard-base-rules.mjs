#!/usr/bin/env node
// PreToolUse hook (Edit|Write): a sketch's CLAUDE.base.md is a synced copy of
// Project-Base's rules. Editing it here would strand the lesson in this sketch
// and freeze the file out of every later sync, so refuse and point at the
// real file. Editing it inside Project-Base's own _template is allowed.
import { existsSync, readFileSync } from "node:fs"
import { basename, dirname, join, resolve } from "node:path"

let input = {}
try {
  input = JSON.parse(readFileSync(0, "utf8") || "{}")
} catch {
  process.exit(0) // unreadable input: don't block anything
}
const file = input.tool_input?.file_path
if (!file || basename(file) !== "CLAUDE.base.md") process.exit(0)

const dir = dirname(resolve(file))
const isProjectBaseTemplate = basename(dir) === "_template" && existsSync(join(dir, "..", "new-project.sh"))
if (isProjectBaseTemplate) process.exit(0)

const target = resolve(dir, "..", "Project-Base", "_template", "CLAUDE.base.md")
process.stdout.write(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "deny",
      permissionDecisionReason:
        `This CLAUDE.base.md is a synced copy of the shared rules; edits here never reach other sketches and stop this file updating. ` +
        `Make the change in Project-Base instead: ${target}` +
        (existsSync(target) ? "" : " (no local Project-Base found next to this sketch; clone it or ask the user where it is)") +
        `. This sketch picks it up on its next \`pnpm sync-base\` once Project-Base is pushed. Sketch-only notes belong in this sketch's CLAUDE.md.`,
    },
  }),
)
