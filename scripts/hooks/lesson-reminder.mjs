#!/usr/bin/env node
// UserPromptSubmit hook: on every message, remind the agent how lessons work,
// so capturing one never depends on remembering. Kept narrow on purpose: an
// earlier, broader wording turned ordinary design feedback into lessons and
// had sketches asking to edit Project-Base several times a session.
// Output contract: JSON with hookSpecificOutput.additionalContext.
const reminder = [
  "Lessons rule: only if this message corrects a mistake that would happen again",
  "(how something should be built, not design direction for this sketch like",
  "'make it bigger' or 'try blue'), add one line under Lessons in this sketch's",
  "CLAUDE.md without asking, and mention it in a few words. If it's about the",
  "shared system, tag the line (shared) and stay in the sketch: don't edit",
  "Project-Base or ask to. Shared lines move to Project-Base in one batch when",
  "the user asks.",
].join(" ")

process.stdout.write(
  JSON.stringify({ hookSpecificOutput: { hookEventName: "UserPromptSubmit", additionalContext: reminder } }),
)
