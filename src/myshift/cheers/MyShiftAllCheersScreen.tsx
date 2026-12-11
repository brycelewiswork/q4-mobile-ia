import { useEffect, useRef } from "react"
import type { MyShiftCheersViewState } from "../types"
import { PushPage } from "../nav"
import { useMyShiftHandler } from "../ui"
import { MyShiftCheerCard } from "./MyShiftCheerCard"

/**
 * Every shout out given at the location, newest first, behind the shout outs row's "See more". Older ones load as
 * the end of the list comes into view. Same sky as the page it opens from.
 */
export function MyShiftAllCheersScreen({ state, onBack }: { state?: MyShiftCheersViewState; onBack: () => void }) {
  const handler = useMyShiftHandler()
  const cheers = state?.cheers ?? []
  const lastID = cheers.at(-1)?.id
  const end = useRef<HTMLDivElement>(null)
  const loadMore = useRef(handler.loadMoreCheers)
  useEffect(() => {
    loadMore.current = handler.loadMoreCheers
  })

  // Swift `.onAppear` on the last card: ask for older ones each time a new last card comes into view.
  useEffect(() => {
    const el = end.current
    if (!el || !lastID) return
    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && loadMore.current())
    io.observe(el)
    return () => io.disconnect()
  }, [lastID])

  return (
    <PushPage title="Shout outs" onClose={onBack}>
      <div className="flex flex-col gap-3 py-4">
        {cheers.map((cheer) => (
          <div key={cheer.id} ref={cheer.id === lastID ? end : undefined}>
            <MyShiftCheerCard cheer={cheer} onToggleLike={() => handler.toggleCheerLike(cheer.id)} />
          </div>
        ))}
      </div>
    </PushPage>
  )
}
