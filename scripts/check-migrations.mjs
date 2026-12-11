// Checks that the migrations in this tree move real data forward without losing any.
// It is a single-purpose script, not a test harness: CI never runs migrations (the integration
// suite pushes the schema), and the only data-moving migration so far is the one that gives
// existing photo series a sortable date. Run it with `node scripts/check-migrations.mjs [base-ref]`.
//
// 1. Start a throwaway PGlite (its own temporary directory and port, never the dev database).
// 2. Check the base commit out into a temporary git worktree (linked to the installed packages) and let *its* code migrate and
//    seed the database, so the rows are written by the old schema.
// 3. Migrate that same database with the code of the current tree.
// 4. Compare row counts and dates, then remove the worktree and the database.
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { execFileSync, spawn } from 'node:child_process'
import { mkdirSync, mkdtempSync, readdirSync, rmSync, symlinkSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { rootDir } from './load-env.mjs'

// The tables whose rows a migration must never drop or duplicate.
const COUNTED_TABLES = ['projects', 'projects_locales', 'projects_blocks_photo', 'projects_blocks_photo_locales', 'projects_blocks_video', '_projects_v']

const git = (...args) => execFileSync('git', args, { cwd: rootDir, encoding: 'utf8' }).trim()
const baseRef = process.argv[2] ?? git('merge-base', 'main', 'HEAD')

const freePort = () =>
  new Promise((resolve, reject) => {
    const probe = createServer()
    probe.once('error', reject)
    probe.listen(0, '127.0.0.1', () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })

// The Payload CLI called the way `apps/cms/package.json` scripts call it, but without pnpm,
// whose pre-run dependency check would try to reinstall the linked worktree.
// Asynchronous on purpose: PGlite runs in this process, and a blocking spawn would stop it
// from ever answering the child.
const payloadCli = (checkout, args, env) =>
  new Promise((resolve, reject) => {
    const cwd = join(checkout, 'apps/cms')
    const child = spawn(process.execPath, [join(cwd, 'node_modules/payload/bin.js'), ...args], {
      cwd,
      env: { ...process.env, ...env, NODE_OPTIONS: '--no-deprecation --import ../../scripts/load-env.mjs' },
      stdio: 'inherit',
    })
    child.on('error', reject)
    child.on('exit', (code) => (code === 0 ? resolve() : reject(new Error(`payload ${args.join(' ')} failed in ${cwd}`))))
  })

// The worktree needs the installed packages but must run its own copy of the workspace packages
// (`@repo/shared`), or the base code would import the current tree's helpers. `pnpm install` would
// do it, but it needs every tarball in the offline store. Instead the root `node_modules` (the
// real packages) is shared, and each app gets its own `node_modules` of links, with
// `@repo/shared` pointing into the worktree. The base commit and this tree use the same lockfile
// for everything the CMS imports, so sharing the packages does not change what runs.
function linkDependencies(target) {
  symlinkSync(join(rootDir, 'node_modules'), join(target, 'node_modules'))
  for (const workspace of ['apps/cms', 'packages/shared']) {
    const from = join(rootDir, workspace, 'node_modules')
    const to = join(target, workspace, 'node_modules')
    mkdirSync(to)
    for (const entry of readdirSync(from)) {
      if (entry === '@repo') continue
      symlinkSync(join(from, entry), join(to, entry))
    }
  }
  mkdirSync(join(target, 'apps/cms/node_modules/@repo'))
  symlinkSync(join(target, 'packages/shared'), join(target, 'apps/cms/node_modules/@repo/shared'))
}

const failures = []
const expect = (ok, message) => {
  if (!ok) failures.push(message)
}

const workDir = mkdtempSync(join(tmpdir(), 'check-migrations-'))
const worktree = join(workDir, 'base')
let db
let server
let worktreeAdded = false

try {
  db = await PGlite.create(join(workDir, 'pglite'))
  const port = await freePort()
  server = new PGLiteSocketServer({ db, port, host: '127.0.0.1', maxConnections: 10 })
  await server.start()
  const env = {
    DATABASE_URL: `postgres://postgres:postgres@127.0.0.1:${port}/postgres`,
    // Set but empty, so the hooks skip their purge instead of calling a web app that is not there.
    WEB_URL: '',
    REVALIDATE_SECRET: '',
    VERCEL: '',
  }

  console.log(`[check-migrations] base ${baseRef}`)
  git('worktree', 'add', '--detach', worktree, baseRef)
  worktreeAdded = true
  linkDependencies(worktree)
  await payloadCli(worktree, ['migrate'], env)
  await payloadCli(worktree, ['run', 'src/seed/run.ts'], env)

  const count = async (table) => Number((await db.query(`SELECT count(*) AS n FROM "${table}"`)).rows[0].n)
  const before = {}
  for (const table of COUNTED_TABLES) before[table] = await count(table)
  expect(before.projects > 0, 'the base seed created no projects, so the check would prove nothing')
  expect(before._projects_v > 0, 'the base seed created no project versions, so the check would prove nothing')

  await payloadCli(rootDir, ['migrate'], env)

  for (const table of COUNTED_TABLES) {
    const after = await count(table)
    expect(after === before[table], `${table}: ${before[table]} rows before the migration, ${after} after`)
  }

  const projects = (await db.query('SELECT id, created_at, sort_date FROM "projects"')).rows
  for (const row of projects) {
    expect(
      row.sort_date && new Date(row.sort_date).getTime() === new Date(row.created_at).getTime(),
      `project ${row.id}: sort_date ${row.sort_date} is not its created_at ${row.created_at}`,
    )
  }
  const versions = (
    await db.query(
      `SELECT v.id, v.parent_id, v.version_sort_date, p.created_at
         FROM "_projects_v" v JOIN "projects" p ON p.id = v.parent_id`,
    )
  ).rows
  expect(versions.length === before._projects_v, 'some project versions have no parent project')
  for (const row of versions) {
    expect(
      row.version_sort_date && new Date(row.version_sort_date).getTime() === new Date(row.created_at).getTime(),
      `version ${row.id} of project ${row.parent_id}: version_sort_date ${row.version_sort_date} differs from the project's created_at ${row.created_at}`,
    )
  }
} finally {
  if (worktreeAdded) {
    try {
      git('worktree', 'remove', '--force', worktree)
    } catch (err) {
      console.error(`[check-migrations] could not remove the worktree ${worktree}: ${err.message}`)
    }
  }
  await server?.stop()
  await db?.close()
  rmSync(workDir, { recursive: true, force: true })
}

if (failures.length) {
  console.error(`[check-migrations] FAILED\n- ${failures.join('\n- ')}`)
  process.exit(1)
}
console.log('[check-migrations] ok: every row survived and every sort date was backfilled')
