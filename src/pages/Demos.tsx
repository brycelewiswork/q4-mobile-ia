import { useEffect, useRef, useState, type MouseEvent } from "react"
import { Link } from "react-router-dom"
import { useReducedMotion } from "motion/react"
import { IconArrowUpRight } from "@tabler/icons-react"
import { PageShell, PageHeader } from "@/components/PageLayout"
import { cn } from "@/lib/utils"
import { DEMO_GROUPS, demoId, type DemoGroup } from "./demos/index"

/**
 * The anchors scroll tracking follows, in page order: each demo, or the
 * category itself when it has no demos (Foundation).
 */
const TRACKED: { id: string; group: string }[] = DEMO_GROUPS.flatMap((g) =>
  g.demos.length ? g.demos.map((d) => ({ id: demoId(d), group: g.id })) : [{ id: g.id, group: g.id }],
)
const GROUP_OF = new Map(TRACKED.map((t) => [t.id, t.group]))

/**
 * The anchor whose top has passed 30% down the viewport — the one being read.
 * Scroll position decides it, so jumping and scrolling agree.
 */
function useActiveAnchor(): string {
  const [active, setActive] = useState(TRACKED[0].id)
  useEffect(() => {
    let frame = 0
    const update = () => {
      frame = 0
      const line = window.innerHeight * 0.3
      let current = TRACKED[0].id
      for (const { id } of TRACKED) {
        const el = document.getElementById(id)
        if (!el) continue
        if (el.getBoundingClientRect().top <= line) current = id
        else break
      }
      // At the very bottom the last sections can't reach the line; the last one wins.
      const root = document.documentElement
      if (root.scrollTop + root.clientHeight >= root.scrollHeight - 2) current = TRACKED[TRACKED.length - 1].id
      setActive(current)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    update()
    // Capture on the document: the page scrolls on <html> (overflow is set on
    // the root), so a window-only listener can miss it.
    document.addEventListener("scroll", schedule, { capture: true, passive: true })
    window.addEventListener("resize", schedule)
    return () => {
      document.removeEventListener("scroll", schedule, { capture: true })
      window.removeEventListener("resize", schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
  return active
}

/** Libraries in a category that have no demo on this page. */
function OtherLibraries({ group }: { group: DemoGroup }) {
  if (!group.others?.length) return null
  return (
    <div className="flex flex-col gap-stack-2xs">
      {group.demos.length > 0 && <h3 className="text-caption font-medium text-label-secondary">Without a demo here</h3>}
      <ul className="grid grid-cols-1 gap-x-inline-m gap-y-stack-2xs sm:grid-cols-2">
        {group.others.map((d) => (
          <li key={d.lib} className="flex min-w-0 items-baseline gap-inline-2xs">
            {d.href ? (
              <Link
                to={d.href}
                className="inline-flex items-center gap-inline-3xs text-body font-medium text-label underline decoration-stroke-strong underline-offset-4 hover:decoration-label"
              >
                {d.lib}
                <IconArrowUpRight className="size-3.5" aria-hidden />
              </Link>
            ) : (
              <span className="text-body font-medium text-label">{d.lib}</span>
            )}
            <span className="truncate text-caption text-label-secondary">{d.role}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function Demos() {
  const reduceMotion = useReducedMotion()
  const active = useActiveAnchor()
  const activeGroup = GROUP_OF.get(active)
  const chipRow = useRef<HTMLDivElement>(null)

  // Jump to an anchor, smoothly unless reduced motion is on, and keep the hash
  // in the URL so a section can be linked.
  const jump = (id: string) => (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault()
    document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" })
    history.replaceState(null, "", `#${id}`)
  }

  // Arriving with a hash (`/demos#motion`): go there once the page has rendered.
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView({ block: "start" })
  }, [])

  // Keep the active chip visible in the phone bar.
  useEffect(() => {
    const row = chipRow.current
    const chip = row?.querySelector<HTMLElement>(`[data-group="${activeGroup}"]`)
    if (!row || !chip) return
    row.scrollTo({
      left: chip.offsetLeft - row.clientWidth / 2 + chip.clientWidth / 2,
      behavior: reduceMotion ? "auto" : "smooth",
    })
  }, [activeGroup, reduceMotion])

  return (
    <PageShell className="lg:max-w-6xl">
      <PageHeader
        title="Demos"
        description="Every library bundled into Project-Base, by category. If it isn't on this page, it shouldn't be in the template."
      />

      {/* Phones and tablets: a sticky row of category chips. */}
      <nav aria-label="Demo categories" className="sticky top-0 z-20 -mx-inset-m bg-surface/85 backdrop-blur-md lg:hidden">
        <div ref={chipRow} className="flex gap-inline-3xs overflow-x-auto px-inset-m py-stack-3xs [scrollbar-width:none]">
          {DEMO_GROUPS.map((g) => (
            <a
              key={g.id}
              href={`#${g.id}`}
              data-group={g.id}
              onClick={jump(g.id)}
              aria-current={activeGroup === g.id ? "location" : undefined}
              className={cn(
                "flex h-11 shrink-0 items-center whitespace-nowrap rounded-full px-inset-s text-control transition-colors",
                "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring",
                activeGroup === g.id ? "bg-surface-tertiary text-label" : "text-label-secondary hover:text-label",
              )}
            >
              {g.label}
            </a>
          ))}
        </div>
      </nav>

      <div className="lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-gutter-xl">
        {/* Desktop: a sticky rail listing every category and its demos. */}
        <nav aria-label="Demos" className="hidden lg:block">
          <div className="sticky top-[var(--space-l)] max-h-[calc(100dvh-2*var(--space-l))] overflow-y-auto pb-stack-m [scrollbar-width:thin]">
            <ul className="flex flex-col gap-stack-s">
              {DEMO_GROUPS.map((g) => (
                <li key={g.id}>
                  <a
                    href={`#${g.id}`}
                    onClick={jump(g.id)}
                    className={cn(
                      "text-caption font-medium transition-colors hover:text-label",
                      activeGroup === g.id ? "text-label" : "text-label-secondary",
                    )}
                  >
                    {g.label}
                  </a>
                  {g.demos.length > 0 && (
                    <ul className="mt-stack-3xs flex flex-col border-l border-stroke-faint">
                      {g.demos.map((d) => {
                        const id = demoId(d)
                        const current = active === id
                        return (
                          <li key={id}>
                            <a
                              href={`#${id}`}
                              onClick={jump(id)}
                              aria-current={current ? "location" : undefined}
                              className={cn(
                                "-ml-px block border-l py-1 pl-inset-xs text-caption transition-colors",
                                current
                                  ? "border-label text-label"
                                  : "border-transparent text-label-secondary hover:text-label",
                              )}
                            >
                              {d.lib}
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-stack-2xl">
          {DEMO_GROUPS.map((g, i) => (
            <section
              key={g.id}
              id={g.id}
              aria-labelledby={`${g.id}-heading`}
              className={cn(
                "flex scroll-mt-20 flex-col gap-stack-xl lg:scroll-mt-[var(--space-l)]",
                i > 0 && "border-t border-stroke-faint pt-stack-xl",
              )}
            >
              <h2 id={`${g.id}-heading`} className="text-h5 text-label">
                {g.label}
              </h2>
              {g.demos.map((d) =>
                d.Component ? (
                  <div key={d.lib} id={demoId(d)} className="scroll-mt-20 lg:scroll-mt-[var(--space-l)]">
                    <d.Component />
                  </div>
                ) : null,
              )}
              <OtherLibraries group={g} />
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  )
}
