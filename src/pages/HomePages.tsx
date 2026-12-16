import { useEffect } from "react"
import { AnimatePresence, motion } from "motion/react"
import { IconCheck } from "@tabler/icons-react"
import { GlassChip } from "@/components/ios/GlassChip"
import { SearchBar } from "@/components/ios/SearchBar"
import { DURATION, EASE, SPRING_FAST } from "@/lib/motion"
import { useManagerLogStore } from "@/store/useManagerLogStore"
import { useLocName } from "@/store/useViewStore"
import { Card, GroupLabel, Initials, ListRow, SectionHeader } from "@/components/ios/list"
import { cn } from "@/lib/utils"
import { taskKey, useTasksStore } from "@/store/useTasksStore"
import { logGroup, recentLog, type Location } from "@/data/locations"
import { MoneyPage } from "@/pages/TabPages"
import { useStructure } from "@/store/useViewStore"
import { WireList } from "@/components/wire/Wire"
import { ByLocation } from "@/components/ios/LocationHeader"
import { useScope } from "@/store/useLocationStore"
import { LaborPage } from "@/components/ios/LaborPage"
import { PayrollPage } from "@/components/ios/PayrollPage"
import { SalesLaborPage } from "@/components/ios/SalesLaborPage"
import { TipsPage } from "@/components/ios/TipsPage"
import { TeamHealthPage } from "@/components/ios/TeamHealthPage"
import { SalesPage } from "@/components/ios/SalesPage"

/** The full pages the home dashboard widgets open (see FullPage). */
export type HomePageId = "log" | "earnings" | "shiftmates" | "tasks" | "locations" | "labor" | "payroll" | "tips" | "salesLabor" | "team" | "sales"

export const HOME_PAGE_TITLES: Record<HomePageId, string> = {
  locations: "All Locations",
  log: "Manager Log",
  earnings: "Money",
  shiftmates: "Shiftmates",
  tasks: "Task Manager",
  labor: "Labor Percentage",
  payroll: "Payroll",
  tips: "Tips",
  salesLabor: "Sales and Labor",
  team: "Team Health",
  sales: "Sales",
}

const LOG_GROUPS = ["Today", "Yesterday", "Earlier This Week", "Last Week"] as const
const LOG_SPRING = { type: "spring", ...SPRING_FAST.smooth } as const
/** Rows and groups open and close their height as the filter or search changes, so the list never jumps. */
const LOG_ROW = {
  initial: { height: 0, opacity: 0 },
  animate: { height: "auto", opacity: 1 },
  exit: { height: 0, opacity: 0 },
  transition: { height: LOG_SPRING, opacity: { duration: DURATION.fast, ease: EASE.standard } },
}

/**
 * Every note in scope, newest first, under time headers (Today, Yesterday, Earlier This Week, Last Week). Chips at
 * the top filter by what a note is about; the search field in the page footer (ManagerLogSearch) matches the note,
 * who wrote it and, with several locations, where.
 */
function ManagerLogPage({ scope }: { scope: Location[] }) {
  const { query, kind, setKind, reset } = useManagerLogStore()
  const locName = useLocName()
  // A fresh page each time it opens: no search or filter left over from last time.
  useEffect(() => reset(), [reset])
  const all = scope.length > 1
  const notes = recentLog(scope)
  const kinds = [...new Set(notes.map((n) => n.kind))]
  if (useStructure()) return <div className="flex flex-col gap-3 pt-2"><ByLocation scope={scope}>{() => <WireList rows={3} avatar={false} />}</ByLocation></div>

  const q = query.trim().toLowerCase()
  const shown = notes.filter(
    (n) => (!kind || n.kind === kind) && (!q || [n.note, n.author, n.kind, all ? locName(n.loc) : ""].some((t) => t.toLowerCase().includes(q))),
  )
  const groups = LOG_GROUPS.map((label) => ({ label, notes: shown.filter((n) => logGroup(n.when) === label) })).filter((g) => g.notes.length)

  return (
    <div className="flex flex-col pt-2 tracking-[-0.43px]">
      <div role="group" aria-label="Filter notes" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 pt-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <GlassChip active={!kind} onClick={() => setKind(null)}>All</GlassChip>
        {kinds.map((k) => (
          <GlassChip key={k} active={kind === k} onClick={() => setKind(kind === k ? null : k)}>{k}</GlassChip>
        ))}
      </div>

      <AnimatePresence initial={false}>
        {groups.map((g) => (
          <motion.section key={g.label} {...LOG_ROW} className="overflow-hidden" aria-label={g.label}>
            <div className="pb-1 pt-2">
              <SectionHeader>{g.label}</SectionHeader>
              <Card className="overflow-hidden">
                <AnimatePresence initial={false}>
                  {g.notes.map((e, i) => {
                    const [day, time] = e.when.split("·").map((x) => x.trim())
                    const at = g.label === "Today" || g.label === "Yesterday" ? time : `${day} ${time}`
                    return (
                      <motion.div key={`${e.loc.id}:${e.when}:${e.author}`} {...LOG_ROW} className="overflow-hidden">
                        <div className={cn("mx-4 py-3", i > 0 && "border-t-[0.5px] border-(--db-divider-non-opaque)")}>
                          <div className="flex items-baseline justify-between gap-3">
                            <span className="truncate type-title-small text-(--db-label-vibrant-primary)">{e.author}</span>
                            <span className="shrink-0 type-body-small text-(--db-label-secondary)">{at}</span>
                          </div>
                          <p className="pt-[2px] type-body-large text-(--db-label-vibrant-primary)">{e.note}</p>
                          <p className="truncate pt-1 type-body-small text-(--db-label-secondary)">{all ? `${e.kind} · ${locName(e.loc)}` : e.kind}</p>
                        </div>
                      </motion.div>
                    )
                  })}
                </AnimatePresence>
              </Card>
            </div>
          </motion.section>
        ))}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {groups.length === 0 && (
          <motion.p key="empty" {...LOG_ROW} className="overflow-hidden text-center type-body-medium text-(--db-label-secondary)">
            <span className="block pt-10">{notes.length === 0 ? "No notes yet" : q ? `No notes match "${query.trim()}"` : "No notes here yet"}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  )
}

/** The Manager Log's search, pinned to the bottom of the page (FullPage's footer). */
export function ManagerLogSearch() {
  const { query, setQuery } = useManagerLogStore()
  return (
    // SearchBar brings its own toolbar margins; FullPage's footer already places it.
    <div className="-mx-7 -mb-8 -mt-1">
      <SearchBar value={query} onChange={setQuery} placeholder="Search notes" />
    </div>
  )
}

const STATUS = {
  on: { label: "Clocked in", color: "var(--db-green-500)" },
  scheduled: { label: "Scheduled", color: "var(--db-label-secondary)" },
  off: { label: "Off", color: "var(--db-label-tertiary)" },
} as const

/** Who's on with you: the team at this location (or each location), with their status today. */
function ShiftmatesPage({ scope }: { scope: Location[] }) {
  if (useStructure()) return <div className="pt-2"><ByLocation scope={scope}>{() => <WireList rows={scope.length > 1 ? 4 : 7} trailing />}</ByLocation></div>
  return (
    <div className="pt-2">
      <ByLocation scope={scope}>
        {(loc) => {
          const on = loc.team.filter((m) => m.status === "on").length
          return (
            <>
              <GroupLabel>{`${on} of ${loc.team.length} clocked in`}</GroupLabel>
              <Card className="overflow-hidden">
                {loc.team.map((m, i) => (
                  <ListRow
                    key={m.name}
                    first={i === 0}
                    leading={<Initials name={m.name} />}
                    title={m.name}
                    subtitle={m.role}
                    trailing={
                      <span className="flex flex-col items-end">
                        <span className="flex items-center gap-[6px] type-body-medium text-(--db-label-vibrant-primary)">
                          <span className="size-2 rounded-full" style={{ backgroundColor: STATUS[m.status].color }} />
                          {STATUS[m.status].label}
                        </span>
                        <span className="type-body-small text-(--db-label-secondary)">{m.detail}</span>
                      </span>
                    }
                  />
                ))}
              </Card>
            </>
          )
        }}
      </ByLocation>
    </div>
  )
}

/** A task's tick: a circle that fills purple when done. */
/** Under a ticked-off task: who did it and when. One the viewer ticked here is theirs. */
export function doneByLine(t: Location["tasks"][number], done: boolean) {
  if (!done) return undefined
  return t.done && t.doneBy ? `Done by ${t.doneBy.who} · ${t.doneBy.at}` : "Done by you"
}

export function TaskTick({ done }: { done: boolean }) {
  return (
    <span className={cn("flex size-6 items-center justify-center rounded-full border-[1.5px] transition-colors duration-150", done ? "border-(--db-action-primary) bg-(--db-action-primary)" : "border-(--db-divider-opaque)")}>
      {done && <IconCheck size={14} stroke={3} className="text-(--db-content-on-primary)" />}
    </span>
  )
}

/** Every task for this location (or each location), tickable. The dashboard's Task Manager section shows the first few. */
function TasksPage({ scope }: { scope: Location[] }) {
  const doneMap = useTasksStore((s) => s.done)
  const toggle = useTasksStore((s) => s.toggle)
  if (useStructure()) return <div className="pt-2"><ByLocation scope={scope}>{() => <WireList rows={scope.length > 1 ? 3 : 6} avatar={false} trailing />}</ByLocation></div>
  return (
    <div className="pt-2">
      <ByLocation scope={scope}>
        {(loc) => {
          const isDone = (id: string, seed: boolean) => doneMap[taskKey(loc, id)] ?? seed
          const count = loc.tasks.filter((t) => isDone(t.id, t.done)).length
          return (
            <>
              <GroupLabel>{`${count} of ${loc.tasks.length} done`}</GroupLabel>
              <Card className="overflow-hidden">
                {loc.tasks.map((t, i) => {
                  const done = isDone(t.id, t.done)
                  return (
                    <ListRow
                      key={t.id}
                      first={i === 0}
                      onClick={() => toggle(taskKey(loc, t.id), done)}
                      leading={<TaskTick done={done} />}
                      title={t.title}
                      subtitle={doneByLine(t, done)}
                      titleClassName={done ? "text-(--db-label-secondary) line-through" : undefined}
                      trailing={<span className="type-body-medium">{t.due}</span>}
                    />
                  )
                })}
              </Card>
            </>
          )
        }}
      </ByLocation>
    </div>
  )
}

export function HomePage({ id, loc }: { id: HomePageId; loc: Location }) {
  const scope = useScope()
  if (id === "tasks") return <TasksPage scope={scope} />
  if (id === "log") return <ManagerLogPage scope={scope} />
  if (id === "labor") return <LaborPage loc={loc} />
  if (id === "payroll") return <PayrollPage loc={loc} />
  if (id === "salesLabor") return <SalesLaborPage loc={loc} />
  if (id === "tips") return <TipsPage loc={loc} />
  if (id === "team") return <TeamHealthPage loc={loc} />
  if (id === "sales") return <SalesPage loc={loc} />
  // Earnings is one card on the Money tab, so tapping it shows that tab's content as a page.
  if (id === "earnings") return <MoneyPage loc={loc} />
  return <ShiftmatesPage scope={scope} />
}
