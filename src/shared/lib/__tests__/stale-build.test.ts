import { describe, expect, it, vi } from 'vitest'
import { isStaleBuildError, reloadForNewBuild } from '../stale-build'

function memory() {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) }
}

describe('stale build', () => {
  it('knows a failed chunk import from other errors', () => {
    expect(isStaleBuildError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/lib-DVcqwrRq.js'))).toBe(true)
    expect(isStaleBuildError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isStaleBuildError(new Error('Cannot read properties of undefined'))).toBe(false)
    expect(isStaleBuildError(undefined)).toBe(false)
  })

  it('reloads first, clears the cache if that did not help, then gives up', () => {
    const storage = memory()
    const reload = vi.fn()
    const clear = vi.fn()
    expect(reloadForNewBuild(1_000_000, storage, reload, clear)).toBe(true)
    expect(reloadForNewBuild(1_005_000, storage, reload, clear)).toBe(true)
    expect(reloadForNewBuild(1_010_000, storage, reload, clear)).toBe(false)
    expect([reload.mock.calls.length, clear.mock.calls.length]).toEqual([1, 1])
  })

  it('starts over after a while', () => {
    const storage = memory()
    const reload = vi.fn()
    const clear = vi.fn()
    reloadForNewBuild(1_000_000, storage, reload, clear)
    reloadForNewBuild(1_005_000, storage, reload, clear)
    expect(reloadForNewBuild(1_040_000, storage, reload, clear)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
