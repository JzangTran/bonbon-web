import { confirmDialog } from '@/shared/ui/confirm'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronLeftIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useFeedback } from '@/shared/ui/feedback'
import { useSession } from '@/entities/session'
import { api, problemMessage, type components } from '@/shared/api'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { Section, ShopApplicationSections } from '@/widgets/shop-application'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'

type Detail = components['schemas']['ShopApplicationDetail']

const STATUS: Record<string, { label: string; className: string }> = {
  PENDING: { label: t('Chờ duyệt'), className: 'bg-warning-subtle text-warning-fg' },
  APPROVED: { label: t('Đã duyệt'), className: 'bg-success-subtle text-success-fg' },
  REJECTED: { label: t('Đã từ chối'), className: 'bg-danger-subtle text-danger-fg' },
  SUSPENDED: { label: t('Đang bị khoá'), className: 'bg-danger-subtle text-danger-fg' },
}
const QUICK_REASONS = [t('Ảnh giấy tờ bị mờ, vui lòng chụp lại.'), t('Tên chủ tài khoản không khớp tên trên giấy tờ.'), t('Địa chỉ cửa hàng chưa chính xác.')]

/** One application: everything except identity documents, which open separately and are logged. */
export function ShopReviewDetailPage() {
  const { vendorId = '' } = useParams()
  const { session } = useSession()
  const application = useQuery({
    queryKey: ['admin', 'shop-review', 'detail', vendorId],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant-approvals/{vendorId}', {
        params: { path: { vendorId } },
      })
      if (error || !data) throw error
      return data
    },
  })

  if (!session?.permissions.has('merchant-approval:read')) {
    return <p className="text-muted-foreground">{t('Bạn không có quyền duyệt cửa hàng.')}</p>
  }
  if (application.isPending) {
    return <Skeleton className="h-96 max-w-5xl" />
  }
  if (application.isError || !application.data.shop) {
    return <FormError message={problemMessage(application.error)} />
  }
  const shop = application.data.shop
  const status = STATUS[shop.status ?? ''] ?? { label: shop.status ?? '', className: '' }

  return (
    <div className="flex max-w-6xl flex-col gap-10">
      <Link to={consolePath('/shop-review')} className="text-link inline-flex items-center gap-1 text-body-sm">
        <ChevronLeftIcon className="size-4" />{t(' Duyệt cửa hàng')}
      </Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-title-1">{shop.name ?? t('Chưa đặt tên')}</h1>
        <Badge className={status.className}>{status.label}</Badge>
        <span className="text-body-sm text-muted-foreground" title={formatDateTime(shop.submittedAt)}>
          {t('Gửi ')}{formatRelative(shop.submittedAt)}
        </span>
      </div>
      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_36rem] flex-col gap-4">
          <ShopApplicationSections shop={shop} canViewIdentity={session.permissions.has('merchant-approval:read-identity')} />
          {application.data.history?.length ? (
            <Section title={t('Lịch sử quyết định')}>
              <ul className="flex flex-col gap-2 text-body-sm">
                {application.data.history.map((d, i) => (
                  <li key={i}>
                    <span className="font-medium">{d.decision === 'APPROVED' ? t('Duyệt') : t('Từ chối')}</span> ·{' '}
                    {formatDateTime(d.decidedAt)}
                    {d.reason ? <span className="text-muted-foreground"> — {d.reason}</span> : null}
                  </li>
                ))}
              </ul>
            </Section>
          ) : null}
        </div>
        {shop.status === 'PENDING' && session.permissions.has('merchant-approval:decide') ? (
          <DecisionPanel shop={shop} />
        ) : null}
      </div>
    </div>
  )
}

function DecisionPanel({ shop }: { shop: Detail }) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [confirmApprove, setConfirmApprove] = useState(false)
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const done = async (message: string) => {
    feedback.success(message)
    await queryClient.invalidateQueries({ queryKey: ['admin', 'shop-review'] })
    navigate(consolePath('/shop-review'))
  }
  const approve = useMutation({
    mutationFn: async () => {
      const { error: problem } = await api.POST('/api/merchant-approvals/{vendorId}/approve', {
        params: { path: { vendorId: shop.vendorId! } },
      })
      if (problem) throw problem
    },
    onSuccess: () => done(t('Đã duyệt {v0}. Người bán sẽ nhận email.', { v0: shop.name })),
    onError: (e) => setError(problemMessage(e)),
  })
  const reject = useMutation({
    mutationFn: async () => {
      const { error: problem } = await api.POST('/api/merchant-approvals/{vendorId}/reject', {
        params: { path: { vendorId: shop.vendorId! } },
        body: { reason: reason.trim() },
      })
      if (problem) throw problem
    },
    onSuccess: () => done(t('Đã từ chối {v0}. Người bán sẽ nhận email kèm lý do.', { v0: shop.name })),
    onError: (e) => setError(problemMessage(e)),
  })

  return (
    <aside className="flex w-full flex-[1_1_20rem] flex-col gap-4 lg:max-w-sm">
      <Card size="sm">
        <CardHeader>
          <CardTitle>{t('Quyết định')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Button onClick={() => setConfirmApprove(true)}>{t('Duyệt cửa hàng')}</Button>
          <p className="text-caption text-muted-foreground">{t('Người bán nhận email ngay khi duyệt hoặc từ chối.')}</p>
          <FormError message={error} />
        </CardContent>
      </Card>
      <Card size="sm" className="border-destructive/40">
        <CardHeader>
          <CardTitle>{t('Từ chối')}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => (
              <Button key={r} type="button" variant="outline" size="sm" onClick={() => setReason(r)}>
                {r.replace(/[.,].*$/, '')}
              </Button>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="reject-reason">{t('Lý do, người bán sẽ thấy')}</Label>
            <Textarea id="reject-reason" rows={4} maxLength={1000} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
          <Button
            variant="destructive"
            disabled={reason.trim().length < 5 || reject.isPending}
            onClick={async () => {
              if (await confirmDialog(t('Từ chối hồ sơ {v0}?', { v0: shop.name }))) reject.mutate()
            }}
          >
            {t('Từ chối hồ sơ')}
          </Button>
        </CardContent>
      </Card>
      <Dialog open={confirmApprove} onOpenChange={setConfirmApprove}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Duyệt ')}{shop.name}?</DialogTitle>
            <DialogDescription>{t('Cửa hàng sẽ hiện với khách trong khu khi có món đang bán.')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={approve.isPending}
              onClick={() => {
                setConfirmApprove(false)
                approve.mutate()
              }}
            >
              {t('Duyệt')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </aside>
  )
}
