/**
 * After a deploy, Pages serves only the new build's files. A tab opened before it still asks for the old chunks and fails to
 * import them. The cure is one reload, which picks up the new build. If the chunk still fails right after, the browser has kept a
 * bad copy of it (an HTML page stored as the chunk while a deploy was spreading): the next step asks the server to clear this
 * site's HTTP cache (/reset-cache answers with Clear-Site-Data: "cache", which keeps the sign-in) and comes back. A failure after
 * that is a real error and is shown as one.
 */
const RELOADED = 'bonbon.reloaded-for-build-at'
const CLEARED = 'bonbon.cache-cleared-at'
const QUIET_MS = 30_000
const CLEAR_QUIET_MS = 5 * 60_000

type Store = Pick<Storage, 'getItem' | 'setItem'>

/** Whether an error is a failed import of one of the app's own chunks. */
export function isStaleBuildError(error: unknown): boolean {
  const message = error instanceof Error ? `${error.name} ${error.message}` : String(error ?? '')
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Unable to preload CSS/i.test(
    message,
  )
}

/**
 * Reloads the page, or after a reload that did not help clears the site's cache and comes back, unless both were just tried;
 * true when it is leaving the page.
 */
export function reloadForNewBuild(
  now = Date.now(),
  storage: Store = sessionStorage,
  reload = () => location.reload(),
  clearCache = () => location.replace(`/reset-cache?to=${encodeURIComponent(location.pathname + location.search)}`),
) {
  if (now - Number(storage.getItem(RELOADED) ?? 0) >= QUIET_MS) {
    storage.setItem(RELOADED, String(now))
    reload()
    return true
  }
  if (now - Number(storage.getItem(CLEARED) ?? 0) >= CLEAR_QUIET_MS) {
    storage.setItem(CLEARED, String(now))
    clearCache()
    return true
  }
  return false
}
