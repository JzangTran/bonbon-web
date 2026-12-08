import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import type { PaneMode } from './detail-pane'

/**
 * The record a list has open in its DetailPane, kept in the address (`?<key>=id&pane=full`): a link can be shared, Back closes
 * it, and the list's own filters in the address stay as they were.
 */
export function useOpenRecord(key: string) {
  const [params, setParams] = useSearchParams()
  const id = params.get(key)
  const mode: PaneMode = params.get('pane') === 'full' ? 'full' : 'drawer'
  const href = useCallback(
    (recordId: string) => {
      const next = new URLSearchParams(params)
      next.set(key, recordId)
      return `?${next}`
    },
    [params, key],
  )
  const open = useCallback((recordId: string) => setParams((p) => (p.set(key, recordId), p)), [setParams, key])
  const setMode = useCallback(
    (m: PaneMode) => setParams((p) => (m === 'full' ? p.set('pane', 'full') : p.delete('pane'), p), { replace: true }),
    [setParams],
  )
  const close = useCallback(() => setParams((p) => (p.delete(key), p.delete('pane'), p)), [setParams, key])
  return { id, mode, href, open, setMode, close }
}
