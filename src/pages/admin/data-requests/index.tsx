import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useFeedback } from '@/shared/ui/feedback'
import { useSession } from '@/entities/session'
import { api, problemMessage, type components } from '@/shared/api'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { usePaging } from '@/shared/lib/use-paging'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { FormRow } from '@/shared/ui/form-row'
import { Input } from '@/shared/ui/input'
import { Pagination } from '@/shared/ui/pagination'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { bool, text, useFilters } from '@/shared/lib/use-filters'
import { FilterCheck, FilterChoice, FilterDates, FilterPanel } from '@/shared/ui/filter-panel'

type Request = components['schemas']['AdminDataRequest']
type Status = 'OPEN' | 'COMPLETED' | 'REJECTED' | 'ALL'
type Action = 'START' | 'COMPLETE' | 'REJECT' | 'EXTEND'

const TYPE: Record<string, string> = { ACCESS: 'Tải dữ liệu', CORRECT: 'Sửa dữ liệu', WITHDRAW: 'Rút lại đồng ý', RESTRICT: 'Hạn chế xử lý', OBJECT: 'Phản đối xử lý', DELETE: 'Xoá dữ liệu' }
const STATUS: Record<string, string> = { RECEIVED: 'Mới', IN_PROGRESS: 'Đang xử lý', COMPLETED: 'Hoàn thành', REJECTED: 'Từ chối' }

const STATUS_CLASS: Record<string, string> = { RECEIVED: 'bg-warning-subtle text-warning-fg', IN_PROGRESS: 'bg-info-subtle text-info-fg', COMPLETED: 'bg-success-subtle text-success-fg', REJECTED: 'bg-danger-subtle text-danger-fg' }

const FILTERS = ['q', 'type', 'audience', 'overdue', 'extended', 'receivedFrom', 'receivedTo'] as const
const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))
const TYPE_OPTIONS = [
  { value: 'ACCESS', label: t('Xem dữ liệu') },
  { value: 'CORRECT', label: t('Sửa') },
  { value: 'WITHDRAW', label: t('Rút đồng ý') },
  { value: 'RESTRICT', label: t('Hạn chế xử lý') },
  { value: 'OBJECT', label: t('Phản đối') },
  { value: 'DELETE', label: t('Xoá') },
]

/**
 * Requests about personal data (data-subject-requests.md), soonest deadline first, overdue ones marked. Built like the SLA queues of
 * Zendesk and Freshdesk: what is due shows first, each row says how long is left, and every action is one dialog with its reason.
 */
export function AdminDataRequestsPage() {
  const { session } = useSession()
  const [status, setStatus] = useState<Status>('OPEN')
  const paging = usePaging(25)
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const [acting, setActing] = useState<{ request: Request; action: Action } | null>(null)
  const queue = useQuery({
    queryKey: ['admin', 'data-requests', status, paging.page, paging.size, v],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/data-requests', {
        params: {
          query: {
            status,
            page: paging.page,
            size: paging.size,
            q: text(v.q),
            type: text(v.type),
            audience: text(v.audience),
            overdue: bool(v.overdue),
            extended: bool(v.extended),
            receivedFrom: text(v.receivedFrom),
            receivedTo: text(v.receivedTo),
          },
        },
      })
      if (error || !data) throw error
      return data
    },
  })
  if (!session?.permissions.has('data-request:handle')) return <FormError message={t('Bạn không có quyền xem mục này.')} />

  const items = queue.data?.items ?? []
  const total = queue.data?.total ?? 0
  return (
    <ListPage>
      <ListHeader title={t('Yêu cầu về dữ liệu cá nhân')} count={total} hint={t('Phản hồi trong 2 ngày làm việc, hoàn thành trong 10–15 ngày; gia hạn được một lần có lý do.')} />
      <ListToolbar
        views={[
          { id: 'OPEN', label: t('Cần xử lý') },
          { id: 'COMPLETED', label: t('Hoàn thành') },
          { id: 'REJECTED', label: t('Từ chối') },
          { id: 'ALL', label: t('Tất cả') },
        ].map((x) => ({ ...x, count: x.id === status ? total : undefined }))}
        view={status}
        onView={(id) => {
          setStatus(id as Status)
          paging.setPage(0)
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Email hoặc tên')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Loại yêu cầu')} options={TYPE_OPTIONS} value={v.type} onChange={(x) => f.set('type', x)} />
            <FilterChoice label={t('Tài khoản')} options={[{ value: 'CUSTOMER', label: t('Khách') }, { value: 'SELLER', label: t('Người bán') }]} value={v.audience} onChange={(x) => f.set('audience', x)} />
            <FilterCheck label={t('Chỉ yêu cầu đã quá hạn trả lời')} value={v.overdue} onChange={(x) => f.set('overdue', x)} />
            <FilterCheck label={t('Chỉ yêu cầu đã gia hạn')} value={v.extended} onChange={(x) => f.set('extended', x)} />
            <FilterDates label={t('Ngày nhận')} from={v.receivedFrom} to={v.receivedTo} onChange={(a, b) => f.setMany({ receivedFrom: a, receivedTo: b })} />
          </FilterPanel>
        }
      />
      {queue.isError ? <FormError message={problemMessage(queue.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Loại')}</TableHead>
              <TableHead>{t('Người yêu cầu')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="w-full">{t('Chi tiết')}</TableHead>
              <TableHead className="text-right">{t('Nhận lúc')}</TableHead>
              <TableHead className="text-right">{t('Hạn')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={queue.isPending} empty={!!queue.data && items.length === 0} cols={7} emptyText={f.active ? t('Không có yêu cầu nào khớp bộ lọc.') : status === 'OPEN' ? t('Không còn yêu cầu nào cần xử lý') : t('Chưa có yêu cầu')} />
            {items.map((r) => {
              const open = r.status === 'RECEIVED' || r.status === 'IN_PROGRESS'
              const note = open ? null : r.responseNote
              return (
                <TableRow key={r.id} className={cn(r.overdue && 'bg-danger-subtle/30')}>
                  <TableCell className="font-medium text-ink">{t(TYPE[r.type ?? ''] ?? r.type ?? '')}</TableCell>
                  <TableCell className="max-w-64">
                    <span className="block truncate">{r.name}</span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {r.email} · {r.audience === 'SELLER' ? t('Người bán') : t('Khách')}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="flex gap-1">
                      <StatusPill className={STATUS_CLASS[r.status ?? ''] ?? 'bg-grey-100'}>{t(STATUS[r.status ?? ''] ?? '')}</StatusPill>
                      {r.overdue ? <StatusPill className="bg-danger-subtle text-danger-fg">{t('Quá hạn')}</StatusPill> : null}
                      {r.extended ? (
                        <StatusPill className="bg-grey-100 text-ink">
                          <span title={r.extensionReason ?? undefined}>{t('Đã gia hạn')}</span>
                        </StatusPill>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-0 truncate text-muted-foreground" title={[r.details, note].filter(Boolean).join(' — ')}>
                    {note ? `${t('Trả lời: ')}${note}` : r.details || '—'}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatDateTime(r.receivedAt)}</TableCell>
                  <TableCell className={cn('text-right tabular-nums', r.overdue ? 'font-medium text-danger-fg' : 'text-muted-foreground')} title={open ? formatDateTime(r.dueAt) : undefined}>
                    {open ? formatRelative(r.dueAt) : '—'}
                  </TableCell>
                  <TableCell className="text-right">
                    {open ? (
                      <span className="flex justify-end gap-1">
                        {r.status === 'RECEIVED' ? (
                          <Button size="xs" variant="outline" onClick={() => setActing({ request: r, action: 'START' })}>
                            {t('Bắt đầu')}
                          </Button>
                        ) : null}
                        {!r.extended ? (
                          <Button size="xs" variant="ghost" onClick={() => setActing({ request: r, action: 'EXTEND' })}>
                            {t('Gia hạn')}
                          </Button>
                        ) : null}
                        <Button size="xs" variant="ghost" onClick={() => setActing({ request: r, action: 'REJECT' })}>
                          {t('Từ chối')}
                        </Button>
                        <Button size="xs" onClick={() => setActing({ request: r, action: 'COMPLETE' })}>
                          {t('Hoàn thành')}
                        </Button>
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
      {acting ? <ActDialog {...acting} onClose={() => setActing(null)} /> : null}
    </ListPage>
  )
}

const ACTION_TEXT: Record<Action, { title: string; note: string; needsNote: boolean }> = {
  START: { title: 'Bắt đầu xử lý', note: 'Ghi chú (không bắt buộc)', needsNote: false },
  COMPLETE: { title: 'Hoàn thành yêu cầu', note: 'Trả lời cho người yêu cầu', needsNote: false },
  REJECT: { title: 'Từ chối yêu cầu', note: 'Lý do từ chối, ví dụ dữ liệu giao dịch phải lưu theo luật', needsNote: true },
  EXTEND: { title: 'Gia hạn một lần', note: 'Lý do gia hạn', needsNote: true },
}

function ActDialog({ request, action, onClose }: { request: Request; action: Action; onClose: () => void }) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const [note, setNote] = useState('')
  const [days, setDays] = useState('10')
  const [error, setError] = useState<string | null>(null)
  const text = ACTION_TEXT[action]
  const save = useMutation({
    mutationFn: async () => {
      const { error: problem, response } = await api.PATCH('/api/admin/data-requests/{id}', {
        params: { path: { id: request.id ?? '' } },
        body: { action, note: note.trim() || undefined, extendDays: action === 'EXTEND' ? Number(days) : undefined },
      })
      if (!response.ok) throw problem
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'data-requests'] })
      feedback.success(action === 'COMPLETE' || action === 'REJECT' ? t('Đã đóng yêu cầu. Người yêu cầu nhận email về kết quả.') : t('Đã cập nhật.'))
      onClose()
    },
    onError: (e) => setError(problemMessage(e)),
  })
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (text.needsNote && !note.trim()) return setError(t('Vui lòng nhập lý do.'))
    const n = Number(days)
    if (action === 'EXTEND' && (!Number.isInteger(n) || n < 1 || n > 30)) return setError(t('Gia hạn từ 1 đến 30 ngày.'))
    save.mutate()
  }
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{t(text.title)}</DialogTitle>
          <DialogDescription>
            {t(TYPE[request.type ?? ''] ?? '')} · {request.email}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          {action === 'EXTEND' ? (
            <FormRow label={t('Số ngày gia hạn')} htmlFor="dsr-days" required>
              <Input id="dsr-days" type="number" min={1} max={30} value={days} onChange={(e) => setDays(e.target.value)} />
            </FormRow>
          ) : null}
          <FormRow label={t(text.note)} htmlFor="dsr-note" required={text.needsNote}>
            <Textarea id="dsr-note" rows={3} maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          </FormRow>
          <FormError message={error} />
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              {t('Huỷ')}
            </Button>
            <Button type="submit" variant={action === 'REJECT' ? 'destructive' : 'default'} disabled={save.isPending}>
              {t(text.title)}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
