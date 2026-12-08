import { useState } from 'react'
import { Link } from 'react-router'
import { CASE_STATUS, CASE_TYPE_LABEL, useAdminCase, useAdminCases, type CaseStatus } from '@/entities/order-case'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatRelative, formatVnd } from '@/shared/lib/format'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { bool, num, text, useFilters } from '@/shared/lib/use-filters'
import { FilterCheck, FilterChoice, FilterDates, FilterPanel, FilterRange } from '@/shared/ui/filter-panel'
import { DetailPane, useOpenRecord } from '@/shared/ui/workspace-slots'
import { AdminOrderCaseDetail } from '@/widgets/admin-order-case'

const TABS: { id: CaseStatus; label: string }[] = [
  { id: 'OPEN', label: t('Cần quyết') },
  { id: 'AWAITING_SHOP', label: t('Chờ quán') },
  { id: 'UPHELD', label: t('Đã chấp nhận') },
  { id: 'DISMISSED', label: t('Đã bác bỏ') },
]

const FILTERS = ['q', 'type', 'shopResponse', 'shopOverdue', 'minRefund', 'maxRefund', 'openedFrom', 'openedTo'] as const
const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))
const TYPE_OPTIONS = ['MISSING_ITEM', 'WRONG_ITEM', 'QUALITY', 'NOT_RECEIVED', 'CUSTOMER_NO_SHOW', 'SUSPECTED_FAKE'].map((value) => ({ value, label: CASE_TYPE_LABEL[value] ?? value }))
const RESPONSE_OPTIONS = [
  { value: 'DISPUTED', label: t('Phản đối') },
  { value: 'ACCEPTED', label: t('Chấp nhận') },
  { value: 'NONE', label: t('Chưa trả lời') },
]

/** Complaints about delivered orders that the shop disputed or did not answer, waiting for a decision (review-order-cases.md). */
export function AdminOrderCasesPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('order-case:read')
  const [tab, setTab] = useState<CaseStatus>('OPEN')
  const paging = usePaging()
  const pane = useOpenRecord('case')
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const cases = useAdminCases(tab, paging.page, allowed, paging.size, {
    q: text(v.q),
    type: text(v.type),
    shopResponse: text(v.shopResponse),
    shopOverdue: bool(v.shopOverdue),
    minRefund: num(v.minRefund),
    maxRefund: num(v.maxRefund),
    openedFrom: text(v.openedFrom),
    openedTo: text(v.openedTo),
  })
  const data = cases.data
  const items = data?.items ?? []
  const total = data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem khiếu nại về đơn hàng.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Khiếu nại đơn hàng')} count={total} hint={t('Quán có 12 giờ để trả lời; chỉ khiếu nại quán phản đối hoặc không trả lời mới cần quyết.')} />
      <ListToolbar
        views={TABS.map((x) => ({ ...x, count: x.id === tab ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as CaseStatus)
          paging.reset()
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Số đơn hoặc tên khách')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Loại khiếu nại')} options={TYPE_OPTIONS} value={v.type} onChange={(x) => f.set('type', x)} />
            <FilterChoice label={t('Quán trả lời')} options={RESPONSE_OPTIONS} value={v.shopResponse} onChange={(x) => f.set('shopResponse', x)} />
            <FilterCheck label={t('Chỉ khiếu nại quán trả lời trễ hạn')} value={v.shopOverdue} onChange={(x) => f.set('shopOverdue', x)} />
            <FilterRange label={t('Số tiền hoàn')} unit="đ" step={1000} min={v.minRefund} max={v.maxRefund} onChange={(a, b) => f.setMany({ minRefund: a, maxRefund: b })} />
            <FilterDates label={t('Ngày mở')} from={v.openedFrom} to={v.openedTo} onChange={(a, b) => f.setMany({ openedFrom: a, openedTo: b })} />
          </FilterPanel>
        }
      />
      {cases.isError ? <FormError message={problemMessage(cases.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Loại')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Quán trả lời')}</TableHead>
              <TableHead>{t('Quán')}</TableHead>
              <TableHead>{t('Khách')}</TableHead>
              <TableHead className="text-right">{t('Tiền hoàn')}</TableHead>
              <TableHead className="text-right">{t('Mở lúc')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={cases.isPending} empty={!!data && items.length === 0} cols={8} emptyText={f.active ? t('Không có khiếu nại nào khớp bộ lọc.') : t('Không có khiếu nại nào ở mục này.')} />
            {items.map((item) => {
              const status = CASE_STATUS[item.status ?? ''] ?? { label: item.status ?? '', className: '' }
              const to = pane.href(item.id ?? '')
              return (
                <TableRow key={item.id} className={cn('cursor-pointer', pane.id === item.id && 'bg-grey-100')} onClick={() => pane.open(item.id ?? '')}>
                  <TableCell>
                    <Link to={to} className="font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      #{item.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{CASE_TYPE_LABEL[item.type ?? ''] ?? item.type}</TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                  </TableCell>
                  <TableCell className={cn(item.shopResponse === 'DISPUTED' ? 'text-destructive' : 'text-muted-foreground')}>
                    {item.shopResponse === 'DISPUTED' ? t('Phản đối') : item.shopResponse === 'ACCEPTED' ? t('Chấp nhận') : t('Chưa trả lời')}
                  </TableCell>
                  <TableCell className="max-w-48 truncate">{item.vendorName}</TableCell>
                  <TableCell className="max-w-40 truncate text-muted-foreground">{item.customerName}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatVnd(item.refundAmount)}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{item.status === 'OPEN' ? formatRelative(item.openedAt) : formatDateTime(item.openedAt)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
      {pane.id ? (
        <DetailPane title={<CaseTitle id={pane.id} />} mode={pane.mode} onModeChange={pane.setMode} onClose={pane.close} pageHref={consolePath(`/order-cases/${pane.id}`)}>
          <AdminOrderCaseDetail id={pane.id} />
        </DetailPane>
      ) : null}
    </ListPage>
  )
}

function CaseTitle({ id }: { id: string }) {
  const n = useAdminCase(id, true).data?.orderCase?.orderNumber
  return (
    <>
      {t('Khiếu nại đơn hàng')} <span className="px-1">/</span> <span className="text-ink">{n ? `#${n}` : '…'}</span>
    </>
  )
}
