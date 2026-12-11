// The import writes real content and uploads real media, so it only runs against a local
// database unless told otherwise, like `assertNoExampleSecrets` does for the seed.

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1', '[::1]']

export const ALLOW_REMOTE_FLAG = '--allow-remote'
export const ALLOW_REMOTE_ENV = 'IMPORT_ALLOW_REMOTE'

export const isLocalDatabase = (env: Record<string, string | undefined>): boolean =>
  !env.DATABASE_URL || LOCAL_HOSTS.includes(new URL(env.DATABASE_URL).hostname)

export const remoteAllowed = (env: Record<string, string | undefined>, argv: string[]): boolean =>
  argv.includes(ALLOW_REMOTE_FLAG) || env[ALLOW_REMOTE_ENV] === '1'

// Throws unless the import may run. A remote database needs the explicit opt-in, and then also
// the web app's address and secret, because the import ends by purging the web cache itself.
export function assertImportAllowed(env: Record<string, string | undefined>, argv: string[] = []): void {
  if (isLocalDatabase(env)) return
  const host = new URL(env.DATABASE_URL as string).hostname
  if (!remoteAllowed(env, argv)) {
    throw new Error(`Refusing to import into ${host}: pass ${ALLOW_REMOTE_FLAG} (or set ${ALLOW_REMOTE_ENV}=1) to import into a remote database`)
  }
  const missing = ['WEB_URL', 'REVALIDATE_SECRET'].filter((key) => !env[key])
  if (missing.length) throw new Error(`Refusing to import into ${host}: ${missing.join(' and ')} must be set so the web cache can be purged afterwards`)
}
