/**
 * After a deploy, Pages serves only the new build's files. A tab opened before it still asks for the old chunks, gets the HTML
 * fallback instead and fails to import them. The cure is one reload, which picks up the new build; a second failure within a
 * short while is a real error and is shown as one.
 */
const KEY = "bonbon.reloaded-for-build-at";
const QUIET_MS = 30_000;

/** Whether an error is a failed import of one of the app's own chunks. */
export function isStaleBuildError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? "");
  return /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|ChunkLoadError|Unable to preload CSS/i.test(
    message,
  );
}

/** Reloads the page unless it was already reloaded for this a moment ago; true when it reloads. */
export function reloadForNewBuild(
  now = Date.now(),
  storage: Pick<Storage, "getItem" | "setItem"> = sessionStorage,
  reload = () => location.reload(),
) {
  const last = Number(storage.getItem(KEY) ?? 0);
  if (now - last < QUIET_MS) return false;
  storage.setItem(KEY, String(now));
  reload();
  return true;
}
