import { useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { IconArrowDown, IconArrowUp, IconSearch, IconSelector } from "@tabler/icons-react"
import { PageShell, PageHeader } from "@/components/PageLayout"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Toggle } from "@/components/ui/toggle"
import { REFERENCES, type Reference } from "@/lib/references"
import { cn } from "@/lib/utils"

type SortKey = "name" | "kind" | "added"
type Sort = { key: SortKey; dir: "asc" | "desc" }

const SORTS: Record<string, string> = {
  "added-desc": "Newest first",
  "added-asc": "Oldest first",
  "name-asc": "Name, A–Z",
  "kind-asc": "Kind",
}

const ALL_TAGS = [...new Set(REFERENCES.flatMap((r) => r.tags))].sort((a, b) => a.localeCompare(b))

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })
function formatDate(iso: string) {
  const [y, m, d] = iso.split("-").map(Number)
  return dateFormat.format(new Date(y, m - 1, d))
}

const domainOf = (url: string) => new URL(url).hostname.replace(/^www\./, "")

// A 44px touch target around a smaller chip, without changing how it looks.
const HIT_AREA = "relative before:absolute before:inset-x-0 before:-inset-y-2 before:content-['']"

function compare(a: Reference, b: Reference, { key, dir }: Sort) {
  const order =
    key === "added" ? a.added.localeCompare(b.added) : key === "kind" ? a.kind.localeCompare(b.kind) : a.name.localeCompare(b.name)
  return (dir === "asc" ? order : -order) || a.name.localeCompare(b.name)
}

export function References() {
  const [query, setQuery] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [sort, setSort] = useState<Sort>({ key: "added", dir: "desc" })

  const toggleTag = (tag: string) =>
    setTags((t) => (t.includes(tag) ? t.filter((x) => x !== tag) : [...t, tag]))

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return REFERENCES.filter((r) => tags.every((t) => r.tags.includes(t)))
      .filter((r) =>
        !q
          ? true
          : [r.name, r.for, r.kind, r.note ?? "", domainOf(r.url), ...r.tags, ...(r.usedIn ?? [])]
              .join(" ")
              .toLowerCase()
              .includes(q)
      )
      .sort((a, b) => compare(a, b, sort))
  }, [query, tags, sort])

  const filtered = query !== "" || tags.length > 0
  const clear = () => {
    setQuery("")
    setTags([])
  }

  const sortBy = (key: SortKey) =>
    setSort((s) => (s.key === key ? { key, dir: s.dir === "asc" ? "desc" : "asc" } : { key, dir: key === "added" ? "desc" : "asc" }))

  return (
    <PageShell>
      <PageHeader
        title="References"
        description="Sites and articles to study and rebuild from, not to install. Each is tagged when it's added."
      />

      <div className="flex flex-col gap-stack-s">
        <div className="flex flex-wrap items-center gap-gutter-2xs">
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search references"
            aria-label="Search references"
            icon={<IconSearch />}
            className="min-w-0 flex-1 sm:max-w-72"
          />
          <Select
            items={SORTS}
            value={`${sort.key}-${sort.dir}`}
            onValueChange={(v) => {
              const [key, dir] = (v as string).split("-") as [SortKey, Sort["dir"]]
              setSort({ key, dir })
            }}
          >
            <SelectTrigger aria-label="Sort" className="h-11! sm:hidden">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(SORTS).map(([v, label]) => (
                <SelectItem key={v} value={v}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div role="group" aria-label="Filter by tag" className="flex flex-wrap items-center gap-gutter-3xs">
          {ALL_TAGS.map((tag) => (
            <Toggle
              key={tag}
              size="sm"
              variant="outline"
              pressed={tags.includes(tag)}
              onPressedChange={() => toggleTag(tag)}
              className={cn("rounded-full", HIT_AREA)}
            >
              {tag}
            </Toggle>
          ))}
        </div>

        <div className="flex items-center gap-inline-xs text-caption text-label-secondary">
          <span aria-live="polite">
            {rows.length === REFERENCES.length ? `${rows.length} references` : `${rows.length} of ${REFERENCES.length}`}
          </span>
          {filtered && (
            <Button variant="ghost" size="xs" onClick={clear}>
              Clear
            </Button>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="py-stack-l text-body text-label-secondary">No references match.</p>
      ) : (
        <>
          {/* Phones: one card per reference, sorted by the menu above. */}
          <ul className="flex flex-col sm:hidden">
            {rows.map((r) => (
              <li key={r.url} className="flex flex-col gap-stack-2xs border-stroke-faint py-stack-s first:pt-0 [&:not(:first-child)]:border-t">
                <div className="flex items-baseline justify-between gap-inline-s">
                  <Name reference={r} />
                  <span className="shrink-0 font-mono text-caption text-label-secondary">{formatDate(r.added)}</span>
                </div>
                <p className="text-body text-label-secondary">{r.for}</p>
                {r.note && <p className="text-caption text-label-secondary">{r.note}</p>}
                <div className="flex flex-wrap items-center gap-gutter-3xs">
                  <Badge variant="outline">{r.kind}</Badge>
                  <Tags reference={r} active={tags} onToggle={toggleTag} />
                </div>
                <UsedIn reference={r} />
              </li>
            ))}
          </ul>

          {/* Wider screens: a sortable table. */}
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-stroke-faint">
                  <SortHeader label="Reference" k="name" sort={sort} onSort={sortBy} />
                  <SortHeader label="Kind" k="kind" sort={sort} onSort={sortBy} />
                  <th scope="col" className="pb-2 pr-inset-s text-control-sm font-medium text-label-secondary">
                    Tags
                  </th>
                  <th scope="col" className="pb-2 pr-inset-s text-control-sm font-medium text-label-secondary">
                    Used in
                  </th>
                  <SortHeader label="Added" k="added" sort={sort} onSort={sortBy} align="end" />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.url} className="border-b border-stroke-faint/60 align-top last:border-0">
                    <td className="py-3 pr-inset-s">
                      <div className="flex max-w-md flex-col gap-1">
                        <Name reference={r} />
                        <p className="text-control-sm text-label-secondary">{r.for}</p>
                        {r.note && <p className="text-control-xs text-label-secondary">{r.note}</p>}
                      </div>
                    </td>
                    <td className="py-3 pr-inset-s">
                      <Badge variant="outline">{r.kind}</Badge>
                    </td>
                    <td className="py-3 pr-inset-s">
                      <div className="flex flex-wrap gap-1">
                        <Tags reference={r} active={tags} onToggle={toggleTag} />
                      </div>
                    </td>
                    <td className="py-3 pr-inset-s">
                      <UsedIn reference={r} />
                    </td>
                    <td className="py-3 text-right font-mono text-control-xs whitespace-nowrap text-label-secondary">
                      {formatDate(r.added)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </PageShell>
  )
}

function SortHeader({
  label,
  k,
  sort,
  onSort,
  align = "start",
}: {
  label: string
  k: SortKey
  sort: Sort
  onSort: (k: SortKey) => void
  align?: "start" | "end"
}) {
  const active = sort.key === k
  const Icon = !active ? IconSelector : sort.dir === "asc" ? IconArrowUp : IconArrowDown
  return (
    <th
      scope="col"
      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
      className={cn("pb-2 pr-inset-s last:pr-0", align === "end" && "text-right")}
    >
      <button
        type="button"
        onClick={() => onSort(k)}
        className={cn(
          "inline-flex items-center gap-1 rounded-sm text-control-sm font-medium outline-none hover:text-label focus-visible:inset-ring-2 focus-visible:inset-ring-ring",
          active ? "text-label" : "text-label-secondary"
        )}
      >
        {label}
        <Icon aria-hidden className={cn("size-3.5", !active && "text-label-tertiary")} />
      </button>
    </th>
  )
}

function Name({ reference: r }: { reference: Reference }) {
  return (
    <span className="flex min-w-0 flex-col">
      <a
        href={r.url}
        target="_blank"
        rel="noopener noreferrer"
        className="w-fit font-medium text-label underline decoration-stroke-strong underline-offset-4 hover:decoration-label"
      >
        {r.name}
      </a>
      <span className="font-mono text-caption text-label-tertiary">{domainOf(r.url)}</span>
    </span>
  )
}

function Tags({
  reference: r,
  active,
  onToggle,
}: {
  reference: Reference
  active: string[]
  onToggle: (tag: string) => void
}) {
  return r.tags.map((tag) => (
    <Badge
      key={tag}
      variant={active.includes(tag) ? "default" : "secondary"}
      render={<button type="button" aria-pressed={active.includes(tag)} onClick={() => onToggle(tag)} />}
      className={cn("cursor-pointer", HIT_AREA)}
    >
      {tag}
    </Badge>
  ))
}

function UsedIn({ reference: r }: { reference: Reference }) {
  if (!r.usedIn?.length) return <span className="text-control-sm text-label-tertiary">–</span>
  return (
    <span className="flex flex-wrap gap-x-inline-xs text-control-sm text-label-secondary">
      {r.usedIn.map((u) =>
        u.startsWith("/") ? (
          <Link key={u} to={u} className="font-mono underline decoration-stroke-strong underline-offset-4 hover:text-label">
            {u}
          </Link>
        ) : (
          <span key={u}>{u}</span>
        )
      )}
    </span>
  )
}
