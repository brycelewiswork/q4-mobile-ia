import { IconClockExclamation, IconReceiptFilled } from "@tabler/icons-react"
import type { ReactNode } from "react"
import { Avatar } from "@/components/ios/Avatar"
import { Card } from "@/components/ios/list"
import { notesFor, requestCopy, type InboxNote, type InboxTarget } from "@/data/inbox"
import { useAssistantStore } from "@/store/useAssistantStore"
import { shortLocationName, type Location } from "@/data/locations"
import { cn } from "@/lib/utils"
import { requestsFor, useRequestsStore } from "@/store/useRequestsStore"

type Row = { target: InboxTarget; icon: ReactNode; title: string; sub: string; tone?: "warn" }

const ICON = "flex size-9 shrink-0 items-center justify-center rounded-full bg-(--ios-brand)/12 text-(--ios-brand)"

/**
 * The counterexample home's For You card (the "Inbox on top" switch beside the phone): three real items from the
 * Inbox: a request, a payroll item and whatever needs attention most (the Assistant's overtime warning, or with it
 * off, a late clock-in). Each opens its own chat, as tapping it in the
 * Inbox does; anywhere else on the card opens the Inbox. Once an item is decided or done it drops off.
 */
export function InboxTopCard({ loc, onOpen, onOpenItem }: { loc: Location; onOpen?: () => void; onOpenItem?: (t: InboxTarget) => void }) {
  const added = useRequestsStore((s) => s.added)
  const decided = useRequestsStore((s) => s.decided)
  const done = useRequestsStore((s) => s.done)
  const location = shortLocationName(loc)
  const request = requestsFor(loc, added).find((r) => r.scope === "team" && !decided[r.id])
  const assistant = useAssistantStore((s) => s.on)
  // With the Assistant off, its items drop out and the real notifications take their places.
  const open = notesFor(loc).filter((n) => n.pending && !done[n.id] && (assistant || !n.agentic))
  const payroll = open.find((n) => n.category === "payroll")
  const overtime = open.find((n) => n.attention)

  const rows: Row[] = []
  if (request) {
    const { text, meta } = requestCopy(request)
    rows.push({ target: { kind: "request", id: request.id, request, location }, icon: <Avatar name={request.who} size={36} label="" />, title: `${request.who} ${text}`, sub: meta ?? request.time })
  }
  const face = (n: InboxNote, fallback: ReactNode) => (n.initials ? <Avatar name={n.name} size={36} label="" /> : <span className={ICON}>{fallback}</span>)
  const line = (n: InboxNote) => (n.initials ? `${n.name} ${n.text}` : n.text)
  if (payroll) rows.push(payroll.agentic
    ? { target: { kind: "note", id: payroll.id, note: payroll, location }, icon: face(payroll, <IconReceiptFilled size={18} />), title: `Submit payroll for ${payroll.text.replace(/ is ready.*$/, "")}`, sub: "Due today at 5:00 pm", tone: "warn" }
    : { target: { kind: "note", id: payroll.id, note: payroll, location }, icon: face(payroll, <IconReceiptFilled size={18} />), title: line(payroll), sub: payroll.title })
  if (overtime) rows.push({ target: { kind: "note", id: overtime.id, note: overtime, location }, icon: face(overtime, <IconClockExclamation size={18} stroke={2} />), title: line(overtime), sub: overtime.title, tone: "warn" })

  return (
    <Card className="relative tracking-[-0.43px]">
      <button type="button" onClick={onOpen} aria-label="Open inbox" className="absolute inset-0" />
      <div className="pointer-events-none relative flex flex-col px-4 pb-2 pt-3">
        <p className="type-title-medium text-(--db-label-secondary)">For You</p>
        <ul className="flex flex-col py-1">
          {rows.map((r) => (
            <li key={r.target.id}>
              {/* Each item is its own tap target, above the card's: it opens that item's chat. */}
              <button type="button" onClick={() => onOpenItem?.(r.target)} className="pointer-events-auto flex min-h-11 w-full items-center gap-3 py-2 text-left transition-opacity duration-150 ease-out active:opacity-60">
                {r.icon}
                <span className="flex min-w-0 flex-col">
                  <span className="line-clamp-2 type-body-medium text-(--ios-label)">{r.title}</span>
                  <span className={cn("type-body-medium-emphasized", r.tone === "warn" ? "text-(--ios-warn)" : "text-(--db-label-secondary)")}>{r.sub}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  )
}
