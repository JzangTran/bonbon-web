import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { useFeedback } from '@/shared/ui/feedback'
import { useSession } from '@/entities/session'
import { api, problemMessage } from '@/shared/api'
import { consolePath } from '@/shared/config/sites'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { SubPage } from '@/shared/ui/sub-page'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel } from '@/shared/ui/filter-panel'

type Status = 'OPEN' | 'ANSWERED' | 'CLOSED'
const KEY = ['contact-requests'] as const
const TABS: { id: Status; label: string }[] = [
  { id: 'OPEN', label: t('Chờ trả lời') },
  { id: 'ANSWERED', label: t('Đã trả lời') },
  { id: 'CLOSED', label: t('Đã đóng') },
]
const STATUS: Record<string, { label: string; className: string }> = {
  OPEN: { label: t('Chờ trả lời'), className: 'bg-warning-subtle text-warning-fg' },
  ANSWERED: { label: t('Đã trả lời'), className: 'bg-success-subtle text-success-fg' },
  CLOSED: { label: t('Đã đóng'), className: 'bg-muted text-muted-foreground' },
}
const ROLE: Record<string, string> = { CUSTOMER: t('Khách đặt món'), SELLER: t('Người bán'), OTHER: t('Khác') }
const TOPIC: Record<string, string> = { ORDER: t('Đơn hàng'), ACCOUNT: t('Tài khoản'), SHOP: t('Mở quán, cửa hàng'), PAYMENT: t('Thanh toán'), OTHER: t('Khác') }

const FILTERS = ['q', 'role', 'topic', 'createdFrom', 'createdTo'] as const

const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))

/** What people wrote on the public contact form of the help site; the one that has waited longest is on top. */
export function AdminContactRequestsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('ticket:read')
  const [tab, setTab] = useState<Status>('OPEN')
  const paging = usePaging()
  const navigate = useNavigate()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const inbox = useQuery({
    queryKey: [...KEY, tab, paging.page, paging.size, v],
    enabled: allowed,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/support/contact-requests', {
        params: { query: { status: tab, page: paging.page, size: paging.size, q: text(v.q), role: text(v.role), topic: text(v.topic), createdFrom: text(v.createdFrom), createdTo: text(v.createdTo) } },
      })
      if (error || !data) throw error
      return data
    },
  })
  const items = inbox.data?.items ?? []
  const total = inbox.data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem yêu cầu liên hệ.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Yêu cầu liên hệ')} count={total} hint={t('Gửi từ trang Liên hệ hỗ trợ; câu trả lời đi tới email người gửi để lại.')} />
      <ListToolbar
        views={TABS.map((x) => ({ ...x, count: x.id === tab ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as Status)
          paging.reset()
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Họ tên, email, nội dung')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Người gửi là')} options={[{ value: 'CUSTOMER', label: t('Khách') }, { value: 'SELLER', label: t('Người bán') }, { value: 'OTHER', label: t('Khác') }]} value={v.role} onChange={(x) => f.set('role', x)} />
            <FilterChoice label={t('Chủ đề')} options={[{ value: 'ORDER', label: t('Đơn hàng') }, { value: 'ACCOUNT', label: t('Tài khoản') }, { value: 'SHOP', label: t('Mở quán') }, { value: 'PAYMENT', label: t('Thanh toán') }, { value: 'OTHER', label: t('Khác') }]} value={v.topic} onChange={(x) => f.set('topic', x)} />
            <FilterDates label={t('Ngày gửi')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
          </FilterPanel>
        }
      />
      {inbox.isError ? <FormError message={problemMessage(inbox.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Người gửi')}</TableHead>
              <TableHead>{t('Email')}</TableHead>
              <TableHead>{t('Là')}</TableHead>
              <TableHead>{t('Chủ đề')}</TableHead>
              <TableHead className="w-full">{t('Nội dung')}</TableHead>
              <TableHead className="text-right">{t('Gửi lúc')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={inbox.isPending} empty={!!inbox.data && items.length === 0} cols={6} emptyText={f.active ? t('Không có yêu cầu nào khớp bộ lọc.') : t('Không có yêu cầu nào ở mục này.')} />
            {items.map((r) => {
              const to = consolePath(`/contact-requests/${r.id}`)
              return (
                <TableRow key={r.id} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell>
                    <Link to={to} className="font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      {r.fullName}
                    </Link>
                  </TableCell>
                  <TableCell className="max-w-56 truncate text-muted-foreground">{r.email}</TableCell>
                  <TableCell className="text-muted-foreground">{ROLE[r.role ?? ''] ?? r.role}</TableCell>
                  <TableCell>{TOPIC[r.topic ?? ''] ?? r.topic}</TableCell>
                  <TableCell className="max-w-0 truncate text-muted-foreground" title={r.preview}>
                    {r.preview}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums" title={formatDateTime(r.createdAt)}>
                    {formatRelative(r.createdAt)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}

/** One request: what the person wrote, the answers already sent, and the answer box. */
export function AdminContactRequestPage() {
  const feedback = useFeedback()
  const { id } = useParams()
  const { session } = useSession()
  const queryClient = useQueryClient()
  const canReply = !!session?.permissions.has('ticket:reply')
  const [body, setBody] = useState('')
  const request = useQuery({
    queryKey: [...KEY, 'one', id],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/support/contact-requests/{id}', { params: { path: { id: id! } } })
      if (error || !data) throw error
      return data
    },
  })
  const done = (message: string) => () => {
    void queryClient.invalidateQueries({ queryKey: KEY })
    feedback.success(message)
  }
  const answer = useMutation({
    mutationFn: async () => {
      const { data, error } = await api.POST('/api/admin/support/contact-requests/{id}/answer', { params: { path: { id: id! } }, body: { body } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      setBody('')
      done(t('Đã gửi câu trả lời qua email. Yêu cầu chuyển sang Đã trả lời; người gửi trả lời lại thì yêu cầu mở lại.'))()
    },
  })
  const close = useMutation({
    mutationFn: async () => {
      const { data, error } = await api.POST('/api/admin/support/contact-requests/{id}/close', { params: { path: { id: id! } } })
      if (error || !data) throw error
      return data
    },
    onSuccess: done(t('Đã đóng yêu cầu. Yêu cầu chuyển sang Đã đóng; bạn vẫn xem lại được trong lịch sử.')),
  })
  const r = request.data
  const status = STATUS[r?.status ?? ''] ?? { label: r?.status ?? '', className: '' }

  return (
    <SubPage back={{ to: consolePath('/contact-requests'), label: t('Yêu cầu liên hệ') }} title={r ? `${r.fullName} · ${TOPIC[r.topic ?? ''] ?? r.topic}` : t('Yêu cầu liên hệ')}>
      {request.isPending ? <Skeleton className="h-64" /> : null}
      {request.isError ? <FormError message={problemMessage(request.error)} /> : null}
      {r ? (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
            <Badge className={status.className}>{status.label}</Badge>
            <span>{ROLE[r.role ?? ''] ?? r.role}</span>·<a href={`mailto:${r.email}`} className="text-link text-ink">{r.email}</a>·
            <span>{formatDateTime(r.createdAt)}</span>
          </div>
          <p className="rounded-card bg-surface p-4 border border-border whitespace-pre-wrap">{r.message}</p>
          {(r.answers ?? []).length > 0 ? (
            <section className="flex flex-col gap-3">
              <h2 className="text-h3">{t('Đã trả lời')}</h2>
              {(r.answers ?? []).map((a) => (
                <div key={a.id} className="flex flex-col gap-1 border-l border-primary pl-4">
                  <span className="text-caption text-muted-foreground">
                    {a.adminName} · {formatDateTime(a.createdAt)}
                  </span>
                  <p className="whitespace-pre-wrap">{a.body}</p>
                </div>
              ))}
            </section>
          ) : null}
          {canReply && r.status !== 'CLOSED' ? (
            <form
              className="flex flex-col gap-3"
              onSubmit={(e) => {
                e.preventDefault()
                if (body.trim()) answer.mutate()
              }}
            >
              <Label htmlFor="answer">{t('Trả lời qua email tới ')}{r.email}</Label>
              <Textarea id="answer" rows={6} maxLength={2000} showCount value={body} onChange={(e) => setBody(e.target.value)} />
              {answer.isError ? <FormError message={problemMessage(answer.error)} /> : null}
              {close.isError ? <FormError message={problemMessage(close.error)} /> : null}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={!body.trim() || answer.isPending}>
                  {t('Gửi trả lời')}
                </Button>
                <Button type="button" variant="outline" disabled={close.isPending} onClick={() => close.mutate()}>
                  {t('Đóng yêu cầu')}
                </Button>
              </div>
            </form>
          ) : null}
        </div>
      ) : null}
    </SubPage>
  )
}
