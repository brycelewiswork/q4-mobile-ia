import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { IconChevronDown } from "@tabler/icons-react"
import { cn } from "@/lib/utils"
import { isEditable, type EditableField, type TimeClockViewState } from "../types"
import { FG, RoleDot, TYPE, useMyShiftHandler } from "../ui"
import { PhraseMenu } from "./PhraseMenu"

/**
 * Swift `TimeClockHeader`: the section's heading, written as a sentence, "Clock in for Monday 9 am to 5 pm as a
 * ● Baker". The choices in it are in the primary label, and the ones that can be changed are menus.
 *
 * Each word is an element of its own in a wrapping row (Swift `WrapLayout`), spaced a measured space apart, so
 * it wraps like text while the role's dot stays with the role's name and every word of a choice can be tapped.
 */

type Field = "shift" | "role" | "location"
type Token =
  | { kind: "word"; text: string }
  /** A word of a choice. The last word of an editable choice carries the chevron. */
  | { kind: "choice"; text: string; field: Field; isLast: boolean }
  | { kind: "role"; text: string }
  /** A word of a sentence that is all news, such as "Morning, you're clocked in". */
  | { kind: "headline"; text: string }

const TYPOGRAPHY = TYPE.display2

/** Split on plain spaces only: the times carry no-break spaces ("9 am") so they hold together. */
const split = (text: string) => text.split(" ").filter(Boolean)
const words = (text: string): Token[] => split(text).map((text) => ({ kind: "word", text }))
const choice = (text: string, field: Field): Token[] => {
  const parts = split(text)
  return parts.map((word, i) => ({ kind: "choice", text: word, field, isLast: i === parts.length - 1 }))
}
/** "a Baker", "an Admin", without the role's name. */
const article = (role: string) => ("aeiou".includes(role.toLowerCase()[0] ?? "") ? "an" : "a")

function tokens(state: TimeClockViewState): Token[] {
  // Once clocked in, where the employee is in the shift, with the values standing out. Right after an action,
  // the words it will have next, so they are there before the shift reloads.
  const headline = state.completion?.headline ?? state.headline
  if (headline) {
    return headline.flatMap((part) => split(part.text).map((text): Token => ({ kind: part.isEmphasized ? "headline" : "word", text })))
  }
  const shift = state.shift
  if (!shift) return []
  const lead = state.phase === "working" ? "You're clocked in for" : state.phase === "onBreak" ? "You're on a break from" : "Clock in for"
  const out: Token[] = [...words(lead), ...choice(shift.phrase, "shift")]
  const role = state.role
  if (role) {
    if (!role.isNone) {
      out.push(...words(`as ${article(role.phrase)}`), { kind: "role", text: role.phrase })
    } else if (editableField(state, "role")) {
      // No role yet, but one can be picked: "with no role", as a menu.
      out.push(...words("with"), ...choice(role.phrase, "role"))
    }
  }
  if (state.phase === "clockIn" && state.location && isEditable(state.location)) {
    out.push(...words("at"), ...choice(state.location.phrase, "location"))
  }
  return out
}

function editableField(state: TimeClockViewState, field: Field): EditableField | undefined {
  const value = state[field]
  return state.phase === "clockIn" && value && isEditable(value) ? value : undefined
}

export function TimeClockHeader({ state }: { state: TimeClockViewState }) {
  const handler = useMyShiftHandler()
  const [spaceWidth, spaceProbe] = useSpaceWidth()

  const select = (field: Field, id: number) => {
    if (field === "shift") handler.selectShift(id)
    else if (field === "role") handler.selectRole(id)
    else handler.selectLocation(id)
  }

  const editable = (field: Field, showsChevron: boolean, label: ReactNode) => {
    const value = editableField(state, field)
    if (!value) return label
    return (
      <PhraseMenu options={value.options} selectedID={value.selectedID} onSelect={(id) => select(field, id)}>
        {label}
        {showsChevron && <IconChevronDown aria-hidden size={20} stroke={3} className={cn("shrink-0", FG.secondary)} />}
      </PhraseMenu>
    )
  }

  const view = (token: Token) => {
    switch (token.kind) {
      case "word":
        return <span className={FG.secondary}>{token.text}</span>
      case "headline":
        return <span className={FG.primary}>{token.text}</span>
      case "choice":
        return editable(token.field, token.isLast, <span className={FG.primary}>{token.text}</span>)
      case "role":
        return editable(
          "role",
          true,
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <RoleDot color={state.roleColor ?? "#8E8E93"} />
            <span className={FG.primary}>{token.text}</span>
          </span>,
        )
    }
  }

  return (
    <div data-phrase-menu-boundary="" className={cn("relative flex flex-wrap items-center", TYPOGRAPHY)} style={{ columnGap: spaceWidth }}>
      {spaceProbe}
      {tokens(state).map((token, i) => (
        <span key={i} className="inline-flex max-w-full">
          {view(token)}
        </span>
      ))}
    </div>
  )
}

/**
 * Swift `SpaceProbeView`: a space in the sentence's type, the width of "a a" less the width of "aa", so the
 * words sit as far apart as they would in text.
 */
function useSpaceWidth(): [number, ReactNode] {
  const spaced = useRef<HTMLSpanElement>(null)
  const joined = useRef<HTMLSpanElement>(null)
  const [width, setWidth] = useState(8)
  useLayoutEffect(() => {
    let live = true
    const measure = () => {
      if (!live) return
      const d = (spaced.current?.getBoundingClientRect().width ?? 0) - (joined.current?.getBoundingClientRect().width ?? 0)
      if (d > 0) setWidth(d)
    }
    measure()
    void document.fonts?.ready.then(measure)
    return () => {
      live = false
    }
  }, [])
  const probe = (
    <span aria-hidden className="pointer-events-none invisible absolute top-0 left-0 whitespace-pre">
      <span ref={spaced}>a a</span>
      <span ref={joined} className="absolute top-0 left-0">
        aa
      </span>
    </span>
  )
  return [width, probe]
}
