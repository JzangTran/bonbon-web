import { useEffect, useState } from 'react'
import { t } from '@/shared/i18n'
import { Button } from './button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './dialog'

type Pending = { message: string; resolve: (ok: boolean) => void }
let show: ((pending: Pending) => void) | null = null

/**
 * Asks the user to confirm in the page's own dialog and resolves with the answer. It replaces `window.confirm`, which some
 * browsers (embedded ones among them) block, so the action would silently never run.
 */
export function confirmDialog(message: string): Promise<boolean> {
  return new Promise((resolve) => {
    if (show) show({ message, resolve })
    else resolve(window.confirm(message))
  })
}

/** Mount once near the root: shows the question of `confirmDialog`. */
export function ConfirmHost() {
  const [pending, setPending] = useState<Pending | null>(null)
  useEffect(() => {
    show = setPending
    return () => {
      show = null
    }
  }, [])
  const answer = (ok: boolean) => {
    pending?.resolve(ok)
    setPending(null)
  }
  return (
    <Dialog open={!!pending} onOpenChange={(open) => !open && answer(false)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('Xác nhận')}</DialogTitle>
          <DialogDescription>{pending?.message}</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => answer(false)}>
            {t('Không')}
          </Button>
          <Button onClick={() => answer(true)}>{t('Đồng ý')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
