import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { assertImportAllowed, isLocalDatabase, remoteAllowed } from './guard'

// `pnpm --filter cms import`. The guard runs before Payload connects to anything.
assertImportAllowed(process.env, process.argv)

// Default: the repo's parent folder, where the sibling repos are checked out next to this one.
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..')
const MEDIA_ROOT_FLAG = '--media-root='
const mediaRoot = path.resolve(
  process.argv.find((arg) => arg.startsWith(MEDIA_ROOT_FLAG))?.slice(MEDIA_ROOT_FLAG.length) ?? process.env.IMPORT_MEDIA_ROOT ?? path.dirname(repoRoot),
)

const { getPayload } = await import('payload')
const { default: config } = await import('../payload.config')
const { runImport, purgeImported } = await import('./index')

const payload = await getPayload({ config })
let failed = false
try {
  console.log(`importing from ${mediaRoot}`)
  await runImport(payload, { mediaRoot })
  // Only a remote database has a live site to purge; locally the web app reads fresh data.
  if (!isLocalDatabase(process.env) && remoteAllowed(process.env, process.argv)) await purgeImported(payload)
} catch (err) {
  failed = true
  console.error(err)
} finally {
  await payload.destroy()
}
process.exit(failed ? 1 : 0)
