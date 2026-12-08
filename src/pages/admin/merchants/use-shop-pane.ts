import { useCallback } from 'react'
import { useSearchParams } from 'react-router'
import type { PaneMode } from '@/shared/ui/workspace-slots'

/**
 * The shop open beside the directory, kept in the address (`?shop=…&pane=full`): a link can be shared, Back closes it, and the
 * list's own filters stay as they were.
 */
export function useShopPane() {
  const [params, setParams] = useSearchParams()
  const id = params.get('shop')
  const mode: PaneMode = params.get('pane') === 'full' ? 'full' : 'drawer'
  const href = useCallback((vendorId: string) => {
    const next = new URLSearchParams(params)
    next.set('shop', vendorId)
    return `?${next}`
  }, [params])
  const open = useCallback((vendorId: string) => setParams((p) => (p.set('shop', vendorId), p)), [setParams])
  const setMode = useCallback(
    (m: PaneMode) => setParams((p) => (m === 'full' ? p.set('pane', 'full') : p.delete('pane'), p), { replace: true }),
    [setParams],
  )
  const close = useCallback(() => setParams((p) => (p.delete('shop'), p.delete('pane'), p)), [setParams])
  return { id, mode, href, open, setMode, close }
}
