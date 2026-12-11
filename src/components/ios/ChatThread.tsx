import { Fragment } from "react"
import { Reactable } from "@/components/ios/Reactions"
import type { Message } from "@/data/locations"
import { cn } from "@/lib/utils"

/** "Yesterday 4:10 pm" → the day ("Yesterday") and the clock ("4:10 pm"); a time alone is today. */
const split = (t: string) => {
  const m = t.match(/^(.*?)\s*(\d{1,2}:\d{2} [ap]m)$/i)
  return m ? { day: m[1] || "Today", clock: m[2] } : { day: "", clock: t }
}

/** A Messages conversation's bubbles: yours on the right in the brand color, theirs on the left, a day label where the day changes. */
export function ChatThread({ m, className }: { m: Message; className?: string }) {
  const thread = m.thread ?? [{ from: m.title, text: m.preview, time: m.time }]
  const group = m.kind !== "dm"
  let day = ""
  return (
    <div className={cn("flex flex-col gap-1 tracking-[-0.43px]", className)}>
      {thread.map((t, i) => {
        const { day: d, clock } = split(t.time)
        const showDay = d !== day
        day = d
        const prev = thread[i - 1]
        const newSender = !prev || prev.from !== t.from
        return (
          <Fragment key={i}>
            {showDay && d && <p className="pb-1 pt-3 text-center type-body-small text-(--db-label-secondary)">{d}</p>}
            <div className={cn("flex flex-col", t.me ? "items-end" : "items-start", newSender && i > 0 && "pt-2")}>
              {group && !t.me && newSender && <span className="px-3 pb-[2px] type-label-medium text-(--db-label-secondary)">{t.from}</span>}
              <Reactable
                label={t.text}
                mine={!!t.me}
                initial={t.reactions}
                wrapClassName="max-w-[78%]"
                bubbleClassName={cn(
                  "whitespace-pre-line rounded-[20px] px-4 py-[8px] type-body-large",
                  t.me ? "bg-(--db-action-primary) text-(--db-content-on-primary)" : "bg-(--db-fill-tertiary) text-(--db-label-vibrant-primary)",
                )}
              >
                {t.text}
              </Reactable>
              <span className="px-3 pt-[2px] type-label-small text-(--db-label-secondary)">{clock}</span>
            </div>
          </Fragment>
        )
      })}
    </div>
  )
}
