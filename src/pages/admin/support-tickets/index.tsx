import { useState } from 'react'
import { Link } from 'react-router'
import { TICKET_STATUS, useAdminTicket, useTicketInbox, type TicketStatus } from '@/entities/support-ticket'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatRelative } from '@/shared/lib/format'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { bool, num, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel, FilterYesNo } from '@/shared/ui/filter-panel'
import { cn } from '@/shared/lib/utils'
import { DetailPane, useOpenRecord } from '@/shared/ui/workspace-slots'
import { AdminSupportTicketDetail } from '@/widgets/admin-support-ticket'

const TABS: { id: TicketStatus; label: string }[] = [
  { id: 'OPEN', label: t('Chờ trả lời') },
  { id: 'ANSWERED', label: t('Đã trả lời') },
  { id: 'CLOSED', label: t('Đã đóng') },
]

const FILTERS = ['q', 'audience', 'withOrder', 'waitingHours', 'createdFrom', 'createdTo'] as const

const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))

/** The support inbox (support-tickets.md): the ticket that has waited longest is on top. */
export function AdminSupportTicketsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('ticket:read')
  const [tab, setTab] = useState<TicketStatus>('OPEN')
  const paging = usePaging()
  const pane = useOpenRecord('ticket')
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const inbox = useTicketInbox(tab, paging.page, allowed, paging.size, {
    q: text(v.q),
    audience: text(v.audience),
    withOrder: bool(v.withOrder),
    waitingHours: num(v.waitingHours),
    createdFrom: text(v.createdFrom),
    createdTo: text(v.createdTo),
  })
  const items = inbox.data?.items ?? []
  const total = inbox.data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem phiếu hỗ trợ.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Phiếu hỗ trợ')} count={total} hint={t('Phiếu chờ lâu nhất ở trên cùng. Vấn đề về đơn đã giao đi qua khiếu nại.')} />
      <ListToolbar
        views={TABS.map((x) => ({ ...x, count: x.id === tab ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as TicketStatus)
          paging.reset()
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Tiêu đề hoặc số đơn')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Người gửi')} options={[{ value: 'CUSTOMER', label: t('Khách') }, { value: 'SHOP', label: t('Quán') }]} value={v.audience} onChange={(x) => f.set('audience', x)} />
            <FilterYesNo label={t('Gắn với đơn')} yes={t('Có đơn')} no={t('Không')} value={v.withOrder} onChange={(x) => f.set('withOrder', x)} />
            <FilterChoice label={t('Chưa có cập nhật')} allLabel={t('Bất kỳ')} options={[{ value: '4', label: t('Quá 4 giờ') }, { value: '24', label: t('Quá 1 ngày') }, { value: '72', label: t('Quá 3 ngày') }]} value={v.waitingHours} onChange={(x) => f.set('waitingHours', x)} />
            <FilterDates label={t('Ngày tạo')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
          </FilterPanel>
        }
      />
      {inbox.isError ? <FormError message={problemMessage(inbox.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-full">{t('Tiêu đề')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Người gửi')}</TableHead>
              <TableHead>{t('Phía')}</TableHead>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead className="text-right">{t('Cập nhật')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={inbox.isPending} empty={!!inbox.data && items.length === 0} cols={6} emptyText={f.active ? t('Không có phiếu nào khớp bộ lọc.') : t('Không có phiếu nào ở mục này.')} />
            {items.map((x) => {
              const status = TICKET_STATUS[x.status ?? ''] ?? { label: x.status ?? '', className: '' }
              const to = pane.href(x.id ?? '')
              return (
                <TableRow key={x.id} className={cn('cursor-pointer', pane.id === x.id && 'bg-grey-100')} onClick={() => pane.open(x.id ?? '')}>
                  <TableCell className="max-w-0">
                    <Link to={to} className="block truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      {x.subject}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                  </TableCell>
                  <TableCell className="max-w-48 truncate">{x.userName}</TableCell>
                  <TableCell className="text-muted-foreground">{x.audience === 'SHOP' ? t('Quán') : t('Khách')}</TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{x.orderNumber ? `#${x.orderNumber}` : '—'}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(x.updatedAt)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
      {pane.id ? (
        <DetailPane title={<TicketTitle id={pane.id} />} mode={pane.mode} onModeChange={pane.setMode} onClose={pane.close} pageHref={consolePath(`/support-tickets/${pane.id}`)}>
          <AdminSupportTicketDetail id={pane.id} />
        </DetailPane>
      ) : null}
    </ListPage>
  )
}

function TicketTitle({ id }: { id: string }) {
  const subject = useAdminTicket(id, true).data?.subject
  return (
    <>
      {t('Phiếu hỗ trợ')} <span className="px-1">/</span> <span className="text-ink">{subject ?? '…'}</span>
    </>
  )
}
