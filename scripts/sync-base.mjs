#!/usr/bin/env node
/**
 * sync-base — bring a sketch up to date with Project-Base, without touching
 * anything the sketch made its own.
 *
 * Every sketch is a full, self-contained copy of the template. This script is
 * the way back: it pulls the newest template, then for each file asks one
 * question — "has the sketch changed this since it last synced?"
 *
 *   - Unchanged in the sketch  → take the new base version (or delete it, if the
 *                                base removed it).
 *   - Changed in the sketch    → leave it alone and report it.
 *   - New in the base          → add it.
 *
 * The files a sketch is meant to make its own (Home, sketch-routes.tsx,
 * sketch.css, sketch.config.ts, vite.sketch.ts, README, CLAUDE.md) follow the same rule, so once the sketch edits
 * them they're never overwritten.
 *
 * "Since it last synced" comes from `.base-lock.json`, which records a
 * fingerprint of every base file and every base dependency as of the last
 * sync (or the spawn). package.json is merged key by key with the same rule,
 * so dependencies the sketch added, removed or pinned are left as they are.
 *
 * After applying, it runs `pnpm install`, `pnpm lint` and `pnpm build`. If they
 * pass, it commits the files it touched as one "Sync base to <commit>" commit.
 * If they fail, the changes stay uncommitted.
 *
 * Usage (from the sketch's folder):
 *   pnpm sync-base                       pull the latest template from GitHub
 *   pnpm sync-base --dry-run             show what would change, change nothing
 *   pnpm sync-base --from ../Project-Base   use a local Project-Base instead
 *   pnpm sync-base --ref <branch|tag|sha>   a specific template version
 *
 * A sketch spawned before this script existed has no lock. Adopt it once,
 * from the sketch's folder, with a local Project-Base clone (its git history
 * tells the script which of the sketch's files are untouched template files):
 *   node ../Project-Base/_template/scripts/sync-base.mjs --adopt
 *
 * Uncommitted work in the sketch is left alone: files with open edits count as
 * changed, and the commit includes only the files the sync touched.
 *
 *   pnpm sync-base --check               is this sketch behind? (the SessionStart hook)
 *   pnpm sync-base --promote <file>      copy a fix made here up to Project-Base
 *
 * Other flags: --no-verify (skip lint/build), --no-commit, --allow-dirty,
 * --repo owner/name. `--init --from <dir>` writes a fresh lock; new-project
 * calls it at spawn time.
 */
import { createHash } from "node:crypto"
import { execFileSync, spawnSync } from "node:child_process"
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  unlinkSync,
  writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { basename, dirname, join, relative, resolve, sep } from "node:path"
import { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"

const DEFAULT_REPO = "brycelewiswork/Project-Base"
const TEMPLATE_SUBDIR = "_template"
const LOCK_FILE = ".base-lock.json"

/**
 * Files the sketch is expected to make its own. They follow the same rule as
 * every other file: updated only while the sketch hasn't touched them. In
 * practice a sketch edits them early, after which the sync leaves them alone.
 * Listed here only so the report can say so and the seed can be adjusted.
 */
const SKETCH_OWNED = new Set([
  "src/pages/Home.tsx",
  "src/sketch-routes.tsx",
  "src/sketch.css",
  "src/sketch.config.ts",
  "vite.sketch.ts",
  "README.md",
  "CLAUDE.md",
])

/** Files every sketch has had since the first spawn, so a missing one was deleted on purpose. */
const ALWAYS_SPAWNED = new Set(["src/pages/Home.tsx", "README.md", "CLAUDE.md"])

/** Never synced at all. package.json is merged separately. */
const EXCLUDED_DIRS = ["node_modules", "dist", ".git", ".vite", "vite-cache", ".turbo"]
const EXCLUDED_FILES = new Set([
  "package.json",
  "pnpm-lock.yaml",
  LOCK_FILE,
  "_preview.png",
  ".DS_Store",
])
function isExcluded(path) {
  const parts = path.split("/")
  if (parts.some((p) => EXCLUDED_DIRS.includes(p))) return true
  const name = parts.at(-1)
  if (EXCLUDED_FILES.has(name)) return true
  if (name.endsWith(".local")) return true
  if ((name === ".env" || name.startsWith(".env.")) && name !== ".env.example") return true
  return false
}

/** package.json fields the base owns. Maps merge per key; the rest as a whole. */
const PKG_MAPS = ["dependencies", "devDependencies", "scripts"]
const PKG_SCALARS = ["type", "engines", "packageManager", "pnpm"]

// ---------------------------------------------------------------------------
// Content normalisation and hashing
// ---------------------------------------------------------------------------

const isBinary = (buf) => buf.subarray(0, 8000).includes(0)

/**
 * A few base files carry per-sketch bits the spawn script writes in. Normalise
 * those away before comparing, so the file still counts as "untouched".
 */
function normalize(path, buf) {
  if (isBinary(buf)) return buf
  let text = buf.toString("utf8").replace(/\r\n/g, "\n")
  if (path === "index.html") text = text.replace(/<title>[\s\S]*?<\/title>/, "<title></title>")
  // The spawn script flips the nav flag (in routes.tsx before sketch-routes.tsx
  // existed). Treat either value as untouched.
  if (path === "src/routes.tsx" || path === "src/sketch-routes.tsx") {
    text = text.replace("export const SHOW_SKETCH_NAV = false", "export const SHOW_SKETCH_NAV = true")
  }
  return Buffer.from(text, "utf8")
}

/** git's blob id of the normalised content, so it matches template history. */
function fingerprint(path, buf) {
  const body = normalize(path, buf)
  return createHash("sha1").update(`blob ${body.length}\0`).update(body).digest("hex")
}

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const option = (name) => {
  const i = args.indexOf(`--${name}`)
  if (i !== -1) return args[i + 1]
  const eq = args.find((a) => a.startsWith(`--${name}=`))
  return eq ? eq.slice(name.length + 3) : undefined
}

const tty = process.stdout.isTTY
const paint = (code) => (s) => (tty ? `\x1b[${code}m${s}\x1b[0m` : s)
const dim = paint(2)
const green = paint(32)
const yellow = paint(33)
const red = paint(31)
const cyan = paint(36)

function die(message) {
  console.error(red(`sync-base: ${message}`))
  process.exit(1)
}

function git(cwd, gitArgs, opts = {}) {
  return execFileSync("git", gitArgs, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], ...opts })
}
function tryGit(cwd, gitArgs) {
  try {
    return git(cwd, gitArgs).trim()
  } catch {
    return undefined
  }
}

const toPosix = (p) => p.split(sep).join("/")

function walk(root) {
  const out = []
  const visit = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name)
      const rel = toPosix(relative(root, abs))
      if (entry.isDirectory()) {
        if (!EXCLUDED_DIRS.includes(entry.name)) visit(abs)
      } else if (entry.isFile() && !isExcluded(rel)) {
        out.push(rel)
      }
    }
  }
  visit(root)
  return out
}

const readOrNull = (abs) => (existsSync(abs) ? readFileSync(abs) : null)
const readJson = (abs) => JSON.parse(readFileSync(abs, "utf8"))
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)

function sortKeys(obj) {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)))
}

// ---------------------------------------------------------------------------
// Resolving the template source
// ---------------------------------------------------------------------------

/** Accept either a Project-Base clone or its _template folder. */
function resolveLocalTemplate(from) {
  const abs = resolve(from)
  if (existsSync(join(abs, TEMPLATE_SUBDIR, "package.json"))) return join(abs, TEMPLATE_SUBDIR)
  if (existsSync(join(abs, "package.json")) && existsSync(join(abs, "scripts", "sync-base.mjs"))) return abs
  die(`no Project-Base template found at ${abs}`)
}

function localSource(from) {
  const dir = resolveLocalTemplate(from)
  const repoRoot = tryGit(dir, ["rev-parse", "--show-toplevel"])
  let files
  if (repoRoot) {
    // Tracked files plus new untracked ones, honouring .gitignore.
    files = git(dir, ["ls-files", "-co", "--exclude-standard", "-z", "."])
      .split("\0")
      .filter(Boolean)
      .map(toPosix)
      .filter((p) => !isExcluded(p) && existsSync(join(dir, p)))
  } else {
    files = walk(dir)
  }
  const remote = repoRoot && tryGit(repoRoot, ["remote", "get-url", "origin"])
  const repo = remote?.match(/github\.com[:/](.+?)(?:\.git)?$/)?.[1]
  return {
    dir,
    files,
    repoRoot,
    commit: repoRoot && tryGit(repoRoot, ["rev-parse", "HEAD"]),
    dirty: Boolean(repoRoot && tryGit(dir, ["status", "--porcelain", "."])),
    repo: repo ?? DEFAULT_REPO,
    cleanup: () => {},
  }
}

async function githubSource(repo, ref) {
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  const headers = { "User-Agent": "sync-base", ...(token ? { Authorization: `Bearer ${token}` } : {}) }

  const shaRes = await fetch(`https://api.github.com/repos/${repo}/commits/${encodeURIComponent(ref)}`, {
    headers: { ...headers, Accept: "application/vnd.github.sha" },
  })
  if (!shaRes.ok) {
    die(
      `couldn't resolve ${repo}@${ref} on GitHub (${shaRes.status}).` +
        (shaRes.status === 404 && !token ? " If the repo is private, set GITHUB_TOKEN or GH_TOKEN." : "") +
        " Or pass --from <path to a local Project-Base>.",
    )
  }
  const commit = (await shaRes.text()).trim()

  const tmp = mkdtempSync(join(tmpdir(), "sync-base-"))
  const tarRes = await fetch(`https://codeload.github.com/${repo}/tar.gz/${commit}`, { headers })
  if (!tarRes.ok) die(`couldn't download ${repo}@${commit.slice(0, 7)} (${tarRes.status})`)
  const tarball = join(tmp, "base.tar.gz")
  await pipeline(Readable.fromWeb(tarRes.body), (await import("node:fs")).createWriteStream(tarball))
  const untar = spawnSync("tar", ["-xzf", tarball, "-C", tmp], { stdio: "inherit" })
  if (untar.status !== 0) die("couldn't unpack the template archive (is `tar` installed?)")

  const top = readdirSync(tmp).find((n) => n !== "base.tar.gz" && statSync(join(tmp, n)).isDirectory())
  const dir = join(tmp, top, TEMPLATE_SUBDIR)
  if (!existsSync(dir)) die(`${repo}@${commit.slice(0, 7)} has no ${TEMPLATE_SUBDIR}/ folder`)
  return {
    dir,
    files: walk(dir),
    commit,
    dirty: false,
    repo,
    cleanup: () => rmSync(tmp, { recursive: true, force: true }),
  }
}

// ---------------------------------------------------------------------------
// Lock
// ---------------------------------------------------------------------------

function basePkgSnapshot(pkg) {
  const snap = {}
  for (const key of PKG_MAPS) snap[key] = { ...(pkg[key] ?? {}) }
  for (const key of PKG_SCALARS) if (pkg[key] !== undefined) snap[key] = pkg[key]
  return snap
}

function writeLock(sketchDir, source, files, pkg) {
  const lock = {
    note: "Written by `pnpm sync-base`. Records the Project-Base version this sketch last synced to; don't edit by hand.",
    version: 1,
    source: { repo: source.repo, commit: source.commit ?? null, dirty: source.dirty || undefined },
    syncedAt: new Date().toISOString(),
    files: sortKeys(files),
    package: pkg,
  }
  writeFileSync(join(sketchDir, LOCK_FILE), JSON.stringify(lock, null, 2) + "\n")
}

/** Fingerprints of the template's base-owned files, plus its package snapshot. */
function templateBaseline(source) {
  const files = {}
  for (const path of source.files) files[path] = fingerprint(path, readFileSync(join(source.dir, path)))
  return { files, pkg: basePkgSnapshot(readJson(join(source.dir, "package.json"))) }
}

// ---------------------------------------------------------------------------
// Adoption: reconstruct a baseline for a sketch that has no lock yet
// ---------------------------------------------------------------------------

/**
 * Walk Project-Base's git history for the template folder and collect every
 * version each file has ever had. A sketch file that matches any of them is an
 * untouched template file; anything else the sketch changed.
 */
function historyBaseline(source) {
  if (!source.repoRoot) die("--adopt needs --from <a local Project-Base git clone> (it reads the template's history)")
  const prefix = toPosix(relative(source.repoRoot, source.dir))
  const strip = (p) => (prefix ? p.slice(prefix.length + 1) : p)

  const raw = git(source.repoRoot, ["log", "--format=", "--raw", "--no-renames", "--abbrev=40", "--", prefix || "."], {
    maxBuffer: 1 << 28,
  })
  const blobs = new Map() // path -> Set(blob id)
  for (const line of raw.split("\n")) {
    if (!line.startsWith(":")) continue
    const [meta, path] = line.split("\t")
    const [, , , blob, status] = meta.split(" ")
    if (status === "D") continue
    const rel = strip(toPosix(path))
    if (!blobs.has(rel)) blobs.set(rel, new Set())
    blobs.get(rel).add(blob)
  }

  const catBlob = (blob) => execFileSync("git", ["cat-file", "-p", blob], { cwd: source.repoRoot, maxBuffer: 1 << 26 })
  const known = new Map() // path -> Set(fingerprint)
  for (const [path, ids] of blobs) {
    // Raw blob ids already equal fingerprints, except for files we normalise.
    if (path === "index.html" || path === "src/routes.tsx" || path === "src/sketch-routes.tsx") {
      known.set(path, new Set([...ids].map((id) => fingerprint(path, catBlob(id)))))
    } else {
      known.set(path, ids)
    }
  }

  const pkgValues = {} // field -> key -> [values]
  for (const id of blobs.get("package.json") ?? []) {
    let pkg
    try {
      pkg = JSON.parse(catBlob(id).toString("utf8"))
    } catch {
      continue
    }
    for (const field of PKG_MAPS) {
      for (const [k, v] of Object.entries(pkg[field] ?? {})) {
        ;((pkgValues[field] ??= {})[k] ??= []).push(v)
      }
    }
    for (const field of PKG_SCALARS) if (pkg[field] !== undefined) (pkgValues[field] ??= []).push(pkg[field])
  }
  return { known, pkgValues }
}

// ---------------------------------------------------------------------------
// Planning
// ---------------------------------------------------------------------------

/**
 * Decide what happens to each file. `wasBase(path, fp)` answers "is this the
 * fingerprint of a base version the sketch hasn't touched?" — from the lock
 * normally, from template history when adopting.
 */
function planFiles({ sketchDir, source, lockFiles, wasBase, sketchTitle, priorBasePaths }) {
  const plan = { add: [], update: [], remove: [], seed: [], same: [], modified: [], owned: [], collision: [], deletedLocally: [], keptRemoved: [] }
  const nextLock = {}
  const templateFiles = new Set(source.files)
  const legacyRoutes = readOrNull(join(sketchDir, "src/routes.tsx"))

  for (const path of source.files) {
    const t = readFileSync(join(source.dir, path))
    const s = readOrNull(join(sketchDir, path))

    const tFp = fingerprint(path, t)
    const content = prepare(path, t, s, sketchTitle, legacyRoutes)

    if (!s) {
      // With a lock we know it was there. Adopting, we only know that for the
      // files every spawn starts with (e.g. a sketch that replaced Home.tsx
      // with its own page).
      if (lockFiles ? lockFiles[path] !== undefined : ALWAYS_SPAWNED.has(path)) {
        plan.deletedLocally.push(path) // the sketch deleted a base file on purpose
      } else {
        ;(SKETCH_OWNED.has(path) ? plan.seed : plan.add).push({ path, content })
        nextLock[path] = tFp
      }
      continue
    }

    const sFp = fingerprint(path, s)
    if (sFp === tFp) {
      plan.same.push(path)
      nextLock[path] = tFp
    } else if (wasBase(path, sFp)) {
      plan.update.push({ path, content })
      nextLock[path] = tFp
    } else if (lockFiles && lockFiles[path] === undefined) {
      plan.collision.push(path) // sketch has its own file where the base now has one
    } else {
      ;(SKETCH_OWNED.has(path) ? plan.owned : plan.modified).push(path)
      // Keep it marked as a base file the sketch changed, so later syncs keep
      // leaving it alone instead of mistaking it for a sketch-only file.
      nextLock[path] = lockFiles?.[path] ?? tFp
    }
  }

  // Base files the template no longer has.
  for (const path of priorBasePaths) {
    if (templateFiles.has(path) || isExcluded(path)) continue
    const s = readOrNull(join(sketchDir, path))
    if (!s) continue
    if (wasBase(path, fingerprint(path, s))) plan.remove.push(path)
    else plan.keptRemoved.push(path)
  }
  return { plan, nextLock }
}

/**
 * The content to write for a base file, carrying over the per-sketch bits:
 * the page <title>, and the nav flag in sketch-routes.tsx (hidden by default
 * in a sketch).
 */
function prepare(path, templateBuf, sketchBuf, title, legacyRoutes) {
  if (path === "index.html" && title) {
    return Buffer.from(templateBuf.toString("utf8").replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`), "utf8")
  }
  if (path === "src/sketch-routes.tsx") {
    // Keep the sketch's choice; a sketch from before sketch-routes.tsx existed
    // made it in routes.tsx (passed in as `legacyRoutes`).
    const from = sketchBuf ?? legacyRoutes
    const show = from?.toString("utf8").includes("export const SHOW_SKETCH_NAV = true") ?? false
    return Buffer.from(
      templateBuf
        .toString("utf8")
        .replace(/export const SHOW_SKETCH_NAV = (true|false)/, `export const SHOW_SKETCH_NAV = ${show}`),
      "utf8",
    )
  }
  return templateBuf
}

/**
 * Dependencies the sketch's own code still imports, after the planned file
 * changes. Removing one of those would break the sketch, so it stays.
 */
function importedDeps(sketchDir, plan) {
  const replaced = new Set([...plan.update.map((u) => u.path), ...plan.remove])
  const used = new Map() // dep -> first file that imports it
  const pattern = /(?:from\s+|import\s*\(\s*|require\s*\(\s*|import\s+)["']((?:@[^/"']+\/)?[^/"'.][^/"']*)/g
  for (const path of walk(sketchDir)) {
    if (replaced.has(path) || !/\.(m?[jt]sx?|css)$/.test(path)) continue
    const text = readFileSync(join(sketchDir, path), "utf8")
    for (const m of text.matchAll(pattern)) if (!used.has(m[1])) used.set(m[1], path)
  }
  return used
}

/** Resolve an `@/…` or relative import to a sketch file path, if it exists. */
function resolveLocalImport(sketchDir, fromPath, spec) {
  let base
  if (spec.startsWith("@/")) base = `src/${spec.slice(2)}`
  else if (spec.startsWith("./") || spec.startsWith("../")) base = toPosix(join(dirname(fromPath), spec))
  else return null
  const candidates = [base, ...[".ts", ".tsx", ".js", ".jsx", ".mjs", ".css"].map((e) => base + e), `${base}/index.ts`, `${base}/index.tsx`]
  return candidates.find((c) => existsSync(join(sketchDir, c))) ?? null
}

/**
 * Keep the plan from breaking the sketch's own code:
 *   - a base file the template dropped stays if a kept file still imports it;
 *   - sketch-routes.tsx isn't created while the sketch keeps its own
 *     routes.tsx (nothing would import it, and its Home import may not exist).
 */
function protectSketchCode(sketchDir, plan, nextLock) {
  const routesKept = [...plan.modified, ...plan.owned].includes("src/routes.tsx")
  if (routesKept) {
    plan.seed = plan.seed.filter((f) => f.path !== "src/sketch-routes.tsx")
    delete nextLock["src/sketch-routes.tsx"]
  }

  const replaced = new Set([...plan.update.map((u) => u.path), ...plan.remove])
  const removing = new Set(plan.remove)
  const importers = new Map()
  const pattern = /(?:from\s+|import\s*\(\s*|import\s+)["']([^"']+)["']/g
  for (const path of walk(sketchDir)) {
    if (replaced.has(path) || !/\.(m?[jt]sx?|css)$/.test(path)) continue
    const text = readFileSync(join(sketchDir, path), "utf8")
    for (const m of text.matchAll(pattern)) {
      const target = resolveLocalImport(sketchDir, path, m[1])
      if (target && removing.has(target) && !importers.has(target)) importers.set(target, path)
    }
  }
  for (const [target, by] of importers) {
    plan.remove = plan.remove.filter((p) => p !== target)
    plan.keptRemoved.push(`${target} (base removed it, but ${by} still imports it)`)
  }
}

/** Merge the base-owned package.json fields with the same rule as files. */
function planPackage({ sketchPkg, templatePkg, lockPkg, pkgValues, stillImported }) {
  const next = structuredClone(sketchPkg)
  const changes = []
  const kept = []
  const changedDeps = [] // [field, name] of base deps added or updated
  const wasBaseValue = (field, key, value) => {
    if (lockPkg) return key === undefined ? same(lockPkg[field], value) : same(lockPkg[field]?.[key], value)
    const values = key === undefined ? pkgValues[field] : pkgValues[field]?.[key]
    return (values ?? []).some((v) => same(v, value))
  }
  const lockHas = (field, key) =>
    lockPkg ? (key === undefined ? lockPkg[field] !== undefined : lockPkg[field]?.[key] !== undefined) : true

  for (const field of PKG_MAPS) {
    const t = templatePkg[field] ?? {}
    const s = sketchPkg[field] ?? {}
    const l = lockPkg?.[field] ?? {}
    const out = { ...s }
    // Adopting: anything the template has ever listed counts as a base key.
    const prior = lockPkg ? Object.keys(l) : Object.keys(pkgValues[field] ?? {})
    for (const key of new Set([...Object.keys(t), ...prior])) {
      const tv = t[key]
      const sv = s[key]
      if (tv !== undefined) {
        if (sv === tv) continue
        if (sv === undefined && (!lockPkg || l[key] === undefined)) {
          out[key] = tv
          changes.push(`+ ${field}.${key} ${tv}`)
          if (field !== "scripts") changedDeps.push([field, key])
        } else if (sv !== undefined && wasBaseValue(field, key, sv)) {
          out[key] = tv
          changes.push(`~ ${field}.${key} ${sv} → ${tv}`)
          if (field !== "scripts") changedDeps.push([field, key])
        } else if (sv === undefined) {
          kept.push(`${field}.${key} (removed by this sketch; base has ${tv})`)
        } else {
          kept.push(`${field}.${key} ${sv} (base has ${tv})`)
        }
      } else if (sv !== undefined && lockHas(field, key)) {
        if (field !== "scripts" && stillImported.has(key)) {
          kept.push(`${field}.${key} (base removed it, but ${stillImported.get(key)} still imports it)`)
        } else if (wasBaseValue(field, key, sv)) {
          delete out[key]
          changes.push(`- ${field}.${key}`)
        } else {
          kept.push(`${field}.${key} ${sv} (base removed it)`)
        }
      }
    }
    if (Object.keys(out).length) next[field] = field === "scripts" ? out : sortKeys(out)
    else delete next[field]
  }

  for (const field of PKG_SCALARS) {
    const tv = templatePkg[field]
    const sv = sketchPkg[field]
    if (same(tv, sv)) continue
    if (sv === undefined || wasBaseValue(field, undefined, sv)) {
      if (tv === undefined) delete next[field]
      else next[field] = tv
      changes.push(`~ ${field}`)
    } else {
      kept.push(`${field} (changed by this sketch)`)
    }
  }
  return { next, changes, kept, changedDeps }
}

/**
 * The exact versions the template's own pnpm-lock.yaml resolved for its
 * direct dependencies — the versions Project-Base was actually tested with.
 * A tiny line parser for the `importers: .:` block, so no YAML dependency.
 */
function templateResolved(templateDir) {
  const lock = readOrNull(join(templateDir, "pnpm-lock.yaml"))?.toString("utf8")
  const out = {}
  if (!lock) return out
  let inRoot = false
  let section = null
  let name = null
  for (const line of lock.split("\n")) {
    if (/^\S/.test(line)) {
      if (inRoot) break
      continue
    }
    if (line === "  .:") {
      inRoot = true
      continue
    }
    if (!inRoot) continue
    if (/^  \S/.test(line)) break // next importer
    const sec = line.match(/^    (dependencies|devDependencies):$/)
    if (sec) {
      section = sec[1]
      continue
    }
    const dep = line.match(/^      '?(.+?)'?:$/)
    if (dep) {
      name = dep[1]
      continue
    }
    const ver = line.match(/^        version: ([^(\s]+)/)
    if (ver && section && name) (out[section] ??= {})[name] = ver[1]
  }
  return out
}

// ---------------------------------------------------------------------------
// Running
// ---------------------------------------------------------------------------

/** Each step gets this long; nothing here should take more than a minute or two. */
const STEP_TIMEOUT_MS = 5 * 60 * 1000

/** Run quietly with a time limit; print the output only if the command fails. */
function run(cmd, cmdArgs, cwd) {
  process.stdout.write(dim(`  ${cmd} ${cmdArgs.join(" ")} … `))
  const started = Date.now()
  const res = spawnSync(cmd, cmdArgs, {
    cwd,
    stdio: ["ignore", "pipe", "pipe"], // pnpm can hang waiting on an inherited stdin
    encoding: "utf8",
    maxBuffer: 1 << 28,
    timeout: STEP_TIMEOUT_MS,
    killSignal: "SIGKILL",
    shell: process.platform === "win32",
    env: { ...process.env, CI: "true" }, // no interactive prompts
  })
  const secs = `${((Date.now() - started) / 1000).toFixed(1)}s`
  if (res.status === 0) {
    console.log(green("ok ") + dim(secs))
    return true
  }
  if (res.error?.code === "ETIMEDOUT" || res.signal === "SIGKILL") {
    console.log(red(`timed out after ${secs}`))
  } else {
    console.log(red("failed ") + dim(secs))
  }
  console.log(`${res.stdout ?? ""}${res.stderr ?? ""}`.trim().split("\n").slice(-40).join("\n"))
  return false
}

function report(plan, pkgPlan) {
  const section = (title, items, color, fmt = (x) => x) => {
    if (!items.length) return
    console.log(`\n  ${color(title)} ${dim(`(${items.length})`)}`)
    for (const item of items) console.log(`    ${fmt(item)}`)
  }
  const p = (x) => x.path ?? x
  section("Added from base", plan.add, green, p)
  section("Updated to base", plan.update, green, p)
  section("Removed (base dropped them)", plan.remove, green)
  section("Created (sketch-owned, were missing)", plan.seed, cyan, p)
  section("Dependencies", pkgPlan.changes, green)
  section("Kept: changed in this sketch", plan.modified, yellow)
  section("Kept: sketch-owned, edited by this sketch (expected)", plan.owned, dim)
  section("Kept: the base added a file this sketch already has", plan.collision, yellow)
  section("Kept: deleted in this sketch", plan.deletedLocally, yellow)
  section("Kept: base removed it, but this sketch changed it", plan.keptRemoved, yellow)
  section("Kept: dependencies this sketch changed", pkgPlan.kept, yellow)
}

/**
 * --check (the SessionStart hook): is this sketch behind Project-Base? One
 * GitHub request with a short timeout; silent when up to date or offline, so
 * it never slows or clutters a session. Output follows the hook contract.
 */
async function check(sketchDir, lock) {
  const hook = (userMessage, context) =>
    process.stdout.write(
      JSON.stringify({
        systemMessage: userMessage,
        hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: context },
      }),
    )
  if (!lock) {
    hook(
      "This sketch isn't connected to Project-Base yet, so it can't receive upgrades.",
      "This sketch has no .base-lock.json, so Project-Base upgrades can't reach it. Offer to adopt it once the user's open work is committed: `node ../Project-Base/_template/scripts/sync-base.mjs --adopt --dry-run`, then without --dry-run.",
    )
    return
  }
  const repo = lock.source?.repo ?? DEFAULT_REPO
  const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN
  const headers = { "User-Agent": "sync-base", ...(token ? { Authorization: `Bearer ${token}` } : {}) }
  const get = (url, accept = "application/vnd.github+json") =>
    fetch(url, { headers: { ...headers, Accept: accept }, signal: AbortSignal.timeout(3000) })
  let latest
  try {
    const res = await get(`https://api.github.com/repos/${repo}/commits/main`, "application/vnd.github.sha")
    if (!res.ok) return
    latest = (await res.text()).trim()
  } catch {
    return // offline or slow: say nothing
  }
  const current = lock.source?.commit
  if (!latest || latest === current) return

  let count = null
  let titles = []
  if (current) {
    try {
      const res = await get(`https://api.github.com/repos/${repo}/compare/${current}...${latest}`)
      if (res.ok) {
        const data = await res.json()
        count = data.ahead_by
        titles = (data.commits ?? []).slice(-8).map((c) => `- ${c.commit.message.split("\n")[0]}`)
      }
    } catch {
      // keep the generic message
    }
  }
  const n = count ? `${count} update${count === 1 ? "" : "s"}` : "updates"
  hook(
    `Project-Base has ${n} since this sketch last synced. Run \`pnpm sync-base\` to bring them in.`,
    [
      `This sketch is behind Project-Base (${n}; last synced ${current?.slice(0, 7) ?? "unknown"}, latest ${latest.slice(0, 7)}).`,
      ...(titles.length ? ["Recent changes:", ...titles] : []),
      "Before substantial work, offer to run `pnpm sync-base --dry-run` and then `pnpm sync-base`. It only updates files this sketch hasn't changed, leaves open work alone, and commits its own changes.",
    ].join("\n"),
  )
}

/**
 * --promote <path>: carry a fix made in this sketch up to Project-Base, by
 * copying the file into Project-Base's template working tree. The user then
 * commits and pushes Project-Base, and every sketch gets it on its next sync.
 */
function promote(sketchDir, path) {
  if (!path) die("--promote needs a file path, e.g. --promote src/components/ui/slider.tsx")
  const rel = toPosix(relative(sketchDir, resolve(sketchDir, path)))
  if (SKETCH_OWNED.has(rel) || isExcluded(rel)) die(`${rel} belongs to this sketch, not the base; there's nothing to promote.`)
  const src = join(sketchDir, rel)
  if (!existsSync(src)) die(`no file at ${rel}`)
  const fromDir = option("from") ?? resolve(sketchDir, "..", "Project-Base")
  const template = resolveLocalTemplate(fromDir)
  const dest = join(template, rel)
  const repoRoot = tryGit(template, ["rev-parse", "--show-toplevel"])
  if (repoRoot && existsSync(dest) && tryGit(template, ["status", "--porcelain", "--", rel]) && !flag("force")) {
    die(`Project-Base already has uncommitted changes to ${rel}. Commit or review those first (or pass --force to overwrite).`)
  }
  mkdirSync(dirname(dest), { recursive: true })
  writeFileSync(dest, readFileSync(src))
  console.log(green(`\n  Promoted ${rel} to ${dest}`))
  console.log(dim("  Next: review and commit it in Project-Base, push, then run `pnpm sync-base` here and in other sketches."))
}

async function main() {
  const sketchDir = process.cwd()
  const isTemplate = basename(sketchDir) === TEMPLATE_SUBDIR && existsSync(join(dirname(sketchDir), "new-project.sh"))
  if (flag("check")) {
    // Never fail a session start: anything unexpected stays silent.
    if (isTemplate || !existsSync(join(sketchDir, "package.json"))) return
    const lockPath = join(sketchDir, LOCK_FILE)
    return check(sketchDir, existsSync(lockPath) ? readJson(lockPath) : null).catch(() => {})
  }
  if (!existsSync(join(sketchDir, "package.json"))) die("run this from a sketch's folder (no package.json here)")
  if (isTemplate) die("this is Project-Base's own template. Run sync-base inside a spawned sketch.")
  if (flag("promote")) return promote(sketchDir, option("promote"))

  const from = option("from")
  const lockPath = join(sketchDir, LOCK_FILE)
  const lock = existsSync(lockPath) ? readJson(lockPath) : null

  // --init: record the current template as this sketch's baseline (spawn time).
  if (flag("init")) {
    if (!from) die("--init needs --from <Project-Base or its _template folder>")
    const source = localSource(from)
    const { files, pkg } = templateBaseline(source)
    writeLock(sketchDir, source, files, pkg)
    console.log(`  wrote ${LOCK_FILE} (base ${source.commit?.slice(0, 7) ?? "unknown"}${source.dirty ? ", with uncommitted changes" : ""})`)
    return
  }

  const adopt = flag("adopt")
  if (!lock && !adopt) {
    die(`no ${LOCK_FILE} here. For a sketch spawned before sync existed, run once:\n  node ../Project-Base/${TEMPLATE_SUBDIR}/scripts/sync-base.mjs --adopt`)
  }

  const dryRun = flag("dry-run")
  const isRepo = Boolean(tryGit(sketchDir, ["rev-parse", "--is-inside-work-tree"]))
  // Uncommitted work is fine: files with open edits count as changed by the
  // sketch, so the sync never writes to them, and the commit includes only the
  // files the sync touched. The exception is the files the sync itself
  // rewrites, which would mix your edits into the sync commit.
  const dirtyPaths = isRepo
    ? (tryGit(sketchDir, ["status", "--porcelain", "--untracked-files=no"]) ?? "")
        .split("\n")
        .filter(Boolean)
        .map((l) => l.slice(3).replace(/^"|"$/g, ""))
    : []
  const blocking = dirtyPaths.filter((p) => ["package.json", "pnpm-lock.yaml", LOCK_FILE].includes(p))
  if (blocking.length && !dryRun && !flag("allow-dirty")) {
    die(`uncommitted edits to ${blocking.join(", ")}. Commit or stash those first; the sync rewrites them.`)
  }

  const adoptFrom = from ?? (adopt && existsSync(resolve(sketchDir, "..", "Project-Base")) ? resolve(sketchDir, "..", "Project-Base") : undefined)
  const source = adoptFrom
    ? localSource(adoptFrom)
    : await githubSource(option("repo") ?? lock?.source?.repo ?? DEFAULT_REPO, option("ref") ?? "main")

  try {
    console.log(`\n  ${cyan("◆ sync-base")}  ${source.repo}@${source.commit?.slice(0, 7) ?? "local"}${source.dirty ? dim(" (uncommitted changes)") : ""}`)
    console.log(dim(`  from ${lock ? `${lock.source?.commit?.slice(0, 7) ?? "unknown"} (${lock.syncedAt?.slice(0, 10)})` : "no lock: adopting from template history"}`))

    let wasBase
    let pkgValues = {}
    let priorBasePaths
    if (lock) {
      wasBase = (path, fp) => lock.files[path] === fp
      priorBasePaths = Object.keys(lock.files)
    } else {
      const history = historyBaseline(source)
      pkgValues = history.pkgValues
      wasBase = (path, fp) => history.known.get(path)?.has(fp) ?? false
      priorBasePaths = [...history.known.keys()]
    }

    const sketchPkg = readJson(join(sketchDir, "package.json"))
    const templatePkg = readJson(join(source.dir, "package.json"))
    const sketchTitle = readOrNull(join(sketchDir, "index.html"))?.toString("utf8").match(/<title>([\s\S]*?)<\/title>/)?.[1] ?? sketchPkg.name

    // When adopting, every file the template has ever shipped counts as base.
    const lockFiles = lock?.files ?? null
    const { plan, nextLock } = planFiles({ sketchDir, source, lockFiles, wasBase, sketchTitle, priorBasePaths })
    protectSketchCode(sketchDir, plan, nextLock)
    const stillImported = importedDeps(sketchDir, plan)
    const pkgPlan = planPackage({ sketchPkg, templatePkg, lockPkg: lock?.package ?? null, pkgValues, stillImported })

    report(plan, pkgPlan)
    const claude = readOrNull(join(sketchDir, "CLAUDE.md"))?.toString("utf8")
    const claudeUpdated = plan.update.some((u) => u.path === "CLAUDE.md")
    if (claude && !claudeUpdated && !claude.includes("@CLAUDE.base.md")) {
      console.log(
        yellow("\n  Note: this sketch's CLAUDE.md doesn't import the base rules.") +
          dim("\n  It's an older full copy. Move any sketch-specific notes into a short CLAUDE.md that starts with\n  `@CLAUDE.base.md` (see the template's CLAUDE.md), so rule updates reach this sketch."),
      )
    }
    const touched = plan.add.length + plan.update.length + plan.remove.length + plan.seed.length + pkgPlan.changes.length
    if (!touched) {
      console.log(green("\n  Already up to date with the base."))
      if (!dryRun) writeLock(sketchDir, source, nextLock, basePkgSnapshot(templatePkg))
      return
    }
    if (dryRun) {
      console.log(dim("\n  Dry run: nothing was changed."))
      return
    }

    for (const { path, content } of [...plan.add, ...plan.update, ...plan.seed]) {
      const abs = join(sketchDir, path)
      mkdirSync(dirname(abs), { recursive: true })
      writeFileSync(abs, content)
    }
    for (const path of plan.remove) unlinkSync(join(sketchDir, path))
    writeFileSync(join(sketchDir, "package.json"), JSON.stringify(pkgPlan.next, null, 2) + "\n")
    writeLock(sketchDir, source, nextLock, basePkgSnapshot(templatePkg))

    console.log("")
    // A changed range would otherwise resolve to the newest match, which may not
    // be what the template tested (e.g. motion ^14.0.0 → 14.14.0 with different
    // types). Install the template's exact versions first, then restore the
    // ranges: pnpm keeps a locked version that still satisfies its range.
    const resolved = templateResolved(source.dir)
    const pinned = structuredClone(pkgPlan.next)
    let pins = 0
    for (const [field, name] of pkgPlan.changedDeps) {
      const exact = resolved[field]?.[name]
      if (exact && pinned[field]?.[name]) {
        pinned[field][name] = exact
        pins++
      }
    }
    const install = () => run("pnpm", ["install", "--no-frozen-lockfile"], sketchDir)
    if (pins) {
      writeFileSync(join(sketchDir, "package.json"), JSON.stringify(pinned, null, 2) + "\n")
      const ok = install()
      writeFileSync(join(sketchDir, "package.json"), JSON.stringify(pkgPlan.next, null, 2) + "\n")
      if (!ok) die("pnpm install failed. The synced files are in place, uncommitted.")
    }
    if (!install()) die("pnpm install failed. The synced files are in place, uncommitted.")

    let verified = true
    if (!flag("no-verify")) {
      verified = run("pnpm", ["lint"], sketchDir) && run("pnpm", ["build"], sketchDir)
    }

    const short = source.commit?.slice(0, 7) ?? "local"
    if (!verified) {
      console.log(red(`\n  Lint or build failed after syncing to ${short}. The changes are in place but not committed; fix them, then commit.`))
      if (plan.modified.length) {
        console.log(
          yellow("  Likely cause: a base file this sketch changed, so it didn't get the upgrade the new base code expects:") +
            `\n${plan.modified.map((m) => `    ${m}`).join("\n")}` +
            dim("\n  Move the sketch's changes into its own files (sketch-routes.tsx, sketch.css, vite.sketch.ts),\n  restore the base version, and sync again."),
        )
      }
      process.exit(1)
    }
    if (isRepo && !flag("no-commit")) {
      // Commit only what the sync touched; any other open work stays as it was.
      const touched = [
        ...plan.add.map((f) => f.path),
        ...plan.update.map((f) => f.path),
        ...plan.seed.map((f) => f.path),
        ...plan.remove,
        "package.json",
        "pnpm-lock.yaml",
        LOCK_FILE,
      ]
      git(sketchDir, ["add", "-A", "--", ...touched])
      const body = [
        `Sync base to ${source.repo}@${short}`,
        "",
        ...(plan.add.length ? [`Added: ${plan.add.length}`] : []),
        ...(plan.update.length ? [`Updated: ${plan.update.length}`] : []),
        ...(plan.remove.length ? [`Removed: ${plan.remove.length}`] : []),
        ...(pkgPlan.changes.length ? ["", "Dependencies:", ...pkgPlan.changes.map((c) => `  ${c}`)] : []),
        ...(plan.modified.length ? ["", "Kept (changed in this sketch):", ...plan.modified.map((m) => `  ${m}`)] : []),
      ].join("\n")
      git(sketchDir, ["commit", "-q", "-F", "-", "--", ...touched], { input: body, stdio: ["pipe", "pipe", "ignore"] })
      const others = dirtyPaths.length ? ` Your other uncommitted changes are untouched.` : ""
      console.log(green(`\n  Synced to ${short} and committed.${others}`))
    } else {
      console.log(green(`\n  Synced to ${short}. Not committed.`))
    }
  } finally {
    source.cleanup()
  }
}

main().catch((err) => die(err?.stack ?? String(err)))
