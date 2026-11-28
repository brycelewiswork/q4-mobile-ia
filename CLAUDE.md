# Sketch

@CLAUDE.base.md

The shared Project-Base rules are imported above from `CLAUDE.base.md`. That
file belongs to the base: `pnpm sync-base` keeps it current, so don't edit it
here. Everything below is this sketch's own and the sync never overwrites it
once you change it.

## This sketch

### Widgets and location data

One location switcher (the toolbar title menu) drives every screen. Location
records live in `src/data/locations.ts`; the selection is `useLocationStore`.
**Whenever a new widget is added, add its dummy data to EVERY location in
`locations.ts` and read it through `useLocation()`** — never hardcode widget
content — so switching locations visibly changes the widget.

## Lessons

When something goes wrong in this sketch and gets fixed, add a one-line lesson
here so it doesn't happen again. If the lesson is about the shared system (a
token, a component, a convention) rather than this sketch, it belongs in
Project-Base's `_template/CLAUDE.base.md`, so every sketch gets it on the next
sync.
