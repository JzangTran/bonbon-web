import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useFeedback } from '@/shared/ui/feedback'
import { api, problemMessage } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { t } from '@/shared/i18n'

export type ReportTarget = { type: 'SHOP' | 'MESSAGE' | 'REVIEW' | 'REVIEW_RESPONSE'; id: string }

/** The reasons the admins keep for this kind of content; "Khác" comes last and needs a note. */
function useReasonOptions(type: ReportTarget['type'] | undefined) {
  return useQuery({
    queryKey: ['report-reasons', type],
    enabled: !!type,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports/reasons', { params: { query: { targetType: type ?? 'SHOP' } } })
      if (error || !data) throw error
      return data
    },
  })
}

/**
 * Report a message, review, reply or shop (report-content.md): a reason, an optional note (required for "other"), sent once. The content
 * stays visible until an administrator decides; the reporter is told the outcome later.
 */
export function ReportDialog({ target, open, onOpenChange }: { target: ReportTarget | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const feedback = useFeedback()
  const reasons = useReasonOptions(open ? target?.type : undefined)
  const [reason, setReason] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const send = useMutation({
    mutationFn: async () => {
      if (!target || !reason) return null
      const { data, error } = await api.POST('/api/reports', {
        body: { targetType: target.type, targetId: target.id, reasonCode: reason, note: note.trim() || undefined },
      })
      if (error || !data) throw error
      return data
    },
    onSuccess: (data) => {
      feedback.success(data?.alreadyReported ? t('Bạn đã báo cáo nội dung này rồi. Chúng tôi đang xem xét.') : t('Cảm ơn bạn. Chúng tôi sẽ xem xét trong vòng 24 giờ.'))
      setReason(null)
      setNote('')
      onOpenChange(false)
    },
  })
  const chosen = reasons.data?.find((r) => r.code === reason)
  const needsNote = !!chosen?.needsNote && note.trim() === ''

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t('Báo cáo vi phạm')}</DialogTitle>
          <DialogDescription>
            {t('Báo cáo được gửi tới quản trị viên bonbon. Người bị báo cáo không biết ai đã báo cáo. Nội dung vẫn hiện cho tới khi có quyết định.')}
          </DialogDescription>
        </DialogHeader>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-label">{t('Lý do')}</legend>
          {reasons.isPending ? <Skeleton className="h-32" /> : null}
          {reasons.isError ? <p className="text-body-sm text-destructive">{problemMessage(reasons.error)}</p> : null}
          {(reasons.data ?? []).map((r) => (
            <label key={r.code} className="flex cursor-pointer items-start gap-2 rounded-md border p-2 text-body-sm has-checked:border-primary has-checked:bg-accent">
              <input type="radio" name="report-reason" className="mt-1" checked={reason === r.code} onChange={() => setReason(r.code)} />
              <span className="font-medium">{r.label}</span>
            </label>
          ))}
        </fieldset>
        <div className="flex flex-col gap-1">
          <label htmlFor="report-note" className="text-label">
            {chosen?.needsNote ? t('Mô tả') : t('Mô tả thêm nếu có')}
          </label>
          <Textarea id="report-note" maxLength={500} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          <span className="self-end text-caption text-muted-foreground">{note.length}/500</span>
        </div>
        {send.isError ? <p role="alert" className="text-body-sm text-destructive">{problemMessage(send.error)}</p> : null}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('Huỷ')}
          </Button>
          <Button disabled={!reason || needsNote || send.isPending} onClick={() => send.mutate()}>
            {send.isPending ? t('Đang gửi…') : t('Gửi báo cáo')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
