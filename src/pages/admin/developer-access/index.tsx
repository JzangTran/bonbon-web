import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useFeedback } from '@/shared/ui/feedback'
import { useSession } from '@/entities/session'
import { api, problemMessage, type components } from '@/shared/api'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { formatDateTime } from '@/shared/lib/format'
import { usePaging } from '@/shared/lib/use-paging'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { FormRow } from '@/shared/ui/form-row'
import { Pagination } from '@/shared/ui/pagination'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { text, useFilters } from '@/shared/lib/use-filters'
import { FilterDates, FilterPanel } from '@/shared/ui/filter-panel'

type Request = components['schemas']['AdminDeveloperAccessRequest']
type Status = 'PENDING' | 'APPROVED' | 'REJECTED' | 'REVOKED' | 'ALL'
const STATUS: Record<string, string> = { PENDING: 'Chờ duyệt', APPROVED: 'Đã duyệt', REJECTED: 'Từ chối', REVOKED: 'Đã thu hồi' }

const STATUS_CLASS: Record<string, string> = { PENDING: 'bg-warning-subtle text-warning-fg', APPROVED: 'bg-success-subtle text-success-fg', REJECTED: 'bg-danger-subtle text-danger-fg', REVOKED: 'bg-grey-100 text-muted-foreground' }

const FILTERS = ['q', 'createdFrom', 'createdTo'] as const

/**
 * Who asked for the API reference (developer portal), and the decision. Approving gives the DEVELOPER role (a new address also gets a
 * set-password email); rejecting and revoking need a reason the person reads.
 */
export function AdminDeveloperAccessPage() {
  const feedback = useFeedback()
  const { session } = useSession()
  const [status, setStatus] = useState<Status>('PENDING')
  const paging = usePaging(25)
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const [acting, setActing] = useState<{ request: Request; action: 'reject' | 'revoke' } | null>(null)
  const queryClient = useQueryClient()
  const queue = useQuery({
    queryKey: ['admin', 'developer-access', status, paging.page, paging.size, v],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/developer-access-requests', {
        params: { query: { status, page: paging.page, size: paging.size, q: text(v.q), createdFrom: text(v.createdFrom), createdTo: text(v.createdTo) } },
      })
      if (error || !data) throw error
      return data
    },
  })
  const approve = useMutation({
    mutationFn: async (id: string) => {
      const { error, response } = await api.POST('/api/admin/developer-access-requests/{id}/approve', { params: { path: { id } } })
      if (!response.ok) throw error
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'developer-access'] })
      feedback.success(t('Đã cấp quyền lập trình viên. Người gửi nhận email hướng dẫn đăng nhập trang tài liệu API.'))
    },
    onError: (e) => feedback.error(e),
  })
  if (!session?.permissions.has('developer-access:decide')) return <FormError message={t('Bạn không có quyền xem mục này.')} />

  const items = queue.data?.items ?? []
  const total = queue.data?.total ?? 0
  return (
    <ListPage>
      <ListHeader title={t('Yêu cầu truy cập API')} count={total} hint={t('Chỉ người được duyệt mới đọc được tài liệu API ở trang dành cho lập trình viên.')} />
      <ListToolbar
        views={[
          { id: 'PENDING', label: t('Chờ duyệt') },
          { id: 'APPROVED', label: t('Đã duyệt') },
          { id: 'REJECTED', label: t('Từ chối') },
          { id: 'REVOKED', label: t('Đã thu hồi') },
          { id: 'ALL', label: t('Tất cả') },
        ].map((x) => ({ ...x, count: x.id === status ? total : undefined }))}
        view={status}
        onView={(id) => {
          setStatus(id as Status)
          paging.setPage(0)
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Tên, email, công ty')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ createdFrom: '', createdTo: '' })}>
            <FilterDates label={t('Ngày gửi')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
          </FilterPanel>
        }
      />
      {queue.isError ? <FormError message={problemMessage(queue.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Người gửi')}</TableHead>
              <TableHead>{t('Công ty')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="w-full">{t('Mục đích')}</TableHead>
              <TableHead className="text-right">{t('Gửi lúc')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={queue.isPending} empty={!!queue.data && items.length === 0} cols={6} emptyText={f.active ? t('Không có yêu cầu nào khớp bộ lọc.') : status === 'PENDING' ? t('Không có yêu cầu chờ duyệt') : t('Chưa có yêu cầu')} />
            {items.map((r) => (
              <TableRow key={r.id}>
                <TableCell className="max-w-64">
                  <span className="block truncate font-medium text-ink">{r.name}</span>
                  <span className="block truncate text-caption text-muted-foreground">{r.email}</span>
                </TableCell>
                <TableCell className="max-w-48">
                  <span className="block truncate">{r.company || '—'}</span>
                  {r.website ? (
                    <a href={r.website} target="_blank" rel="noreferrer noopener" className="block truncate text-caption text-link">
                      {r.website}
                    </a>
                  ) : null}
                </TableCell>
                <TableCell>
                  <span className="flex gap-1">
                    <StatusPill className={STATUS_CLASS[r.status ?? ''] ?? 'bg-grey-100'}>{t(STATUS[r.status ?? ''] ?? '')}</StatusPill>
                    {r.existingAccount ? <StatusPill className="bg-grey-100 text-ink">{t('Đã có tài khoản')}</StatusPill> : null}
                  </span>
                </TableCell>
                <TableCell className="max-w-0 truncate text-muted-foreground" title={[r.purpose, r.reason].filter(Boolean).join(' — ')}>
                  {r.reason ? `${t('Lý do: ')}${r.reason}` : r.purpose}
                </TableCell>
                <TableCell className="text-right text-muted-foreground tabular-nums">{formatDateTime(r.createdAt)}</TableCell>
                <TableCell className="text-right">
                  <span className="flex justify-end gap-1">
                    {r.status === 'PENDING' ? (
                      <>
                        <Button size="xs" variant="ghost" onClick={() => setActing({ request: r, action: 'reject' })}>
                          {t('Từ chối')}
                        </Button>
                        <Button size="xs" disabled={approve.isPending} onClick={() => r.id && approve.mutate(r.id)}>
                          {t('Duyệt')}
                        </Button>
                      </>
                    ) : null}
                    {r.status === 'APPROVED' ? (
                      <Button size="xs" variant="outline" onClick={() => setActing({ request: r, action: 'revoke' })}>
                        {t('Thu hồi')}
                      </Button>
                    ) : null}
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DenseTable>
      {acting ? <ReasonDialog {...acting} onClose={() => setActing(null)} /> : null}
    </ListPage>
  )
}

function ReasonDialog({ request, action, onClose }: { request: Request; action: 'reject' | 'revoke'; onClose: () => void }) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: async () => {
      const path = action === 'reject' ? '/api/admin/developer-access-requests/{id}/reject' : '/api/admin/developer-access-requests/{id}/revoke'
      const { error: problem, response } = await api.POST(path, { params: { path: { id: request.id ?? '' } }, body: { reason: reason.trim() } })
      if (!response.ok) throw problem
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'developer-access'] })
      feedback.success(action === 'reject' ? t('Đã từ chối yêu cầu. Người gửi nhận email kèm lý do.') : t('Đã thu hồi quyền lập trình viên. Mọi phiên của tài khoản đã kết thúc; họ không còn đọc được tài liệu API.'))
      onClose()
    },
    onError: (e) => setError(problemMessage(e)),
  })
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{action === 'reject' ? t('Từ chối yêu cầu') : t('Thu hồi quyền truy cập API')}</DialogTitle>
          <DialogDescription>{request.email}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            if (!reason.trim()) return setError(t('Vui lòng nhập lý do.'))
            save.mutate()
          }}
        >
          <FormRow label={t('Lý do, người gửi đọc được')} htmlFor="dev-reason" required>
            <Textarea id="dev-reason" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
          </FormRow>
          <FormError message={error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('Huỷ')}
            </Button>
            <Button type="submit" variant="destructive" disabled={save.isPending}>
              {action === 'reject' ? t('Từ chối') : t('Thu hồi')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
