import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CASE_STATUS, CASE_TYPE_LABEL, useShopCases, type CaseStatus } from '@/entities/order-case'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { useNow } from '@/shared/lib/use-now'
import { FormError } from '@/widgets/auth-shell'
import { OrderCaseTabs } from '@/widgets/seller-tabs'
import { merchantPath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

const TABS: { id: CaseStatus; label: string }[] = [
  { id: 'AWAITING_SHOP', label: t('Chờ quán trả lời') },
  { id: 'OPEN', label: t('Chờ quản trị') },
  { id: 'UPHELD', label: t('Đã chấp nhận') },
  { id: 'DISMISSED', label: t('Đã bác bỏ') },
]

/** What customers reported about this shop's delivered orders (respond-to-order-case.md). */
export function SellerOrderCasesPage() {
  const [tab, setTab] = useState<CaseStatus>('AWAITING_SHOP')
  const paging = usePaging()
  const navigate = useNavigate()
  const cases = useShopCases(tab, paging.page, paging.size)
  const now = useNow(60_000)
  const data = cases.data
  const items = data?.items ?? []
  const total = data?.total ?? 0

  return (
    <ListPage>
      <OrderCaseTabs />
      <ListHeader title={t('Khiếu nại của khách')} count={total} hint={t('Bạn có 12 giờ để chấp nhận và hoàn tiền cho khách, hoặc phản đối để quản trị viên quyết định.')} />
      <ListToolbar
        views={TABS.map((x) => ({ ...x, count: x.id === tab ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as CaseStatus)
          paging.reset()
        }}
      />
      {cases.isError ? <FormError message={problemMessage(cases.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Loại')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="text-right">{t('Khách được hoàn')}</TableHead>
              <TableHead className="text-right">{t('Quán chịu')}</TableHead>
              <TableHead className="text-right">{t('Hạn trả lời')}</TableHead>
              <TableHead className="text-right">{t('Mở lúc')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={cases.isPending} empty={!!data && items.length === 0} cols={7} emptyText={t('Không có khiếu nại nào ở mục này.')} />
            {items.map((item) => {
              const status = CASE_STATUS[item.status ?? ''] ?? { label: item.status ?? '', className: '' }
              const hoursLeft = item.status === 'AWAITING_SHOP' && item.shopResponseDueAt ? Math.max(0, Math.ceil((new Date(item.shopResponseDueAt).getTime() - now) / 3_600_000)) : null
              const to = merchantPath(`/order-cases/${item.id}`)
              return (
                <TableRow key={item.id} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell>
                    <Link to={to} className="font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      #{item.orderNumber}
                    </Link>
                  </TableCell>
                  <TableCell>{CASE_TYPE_LABEL[item.type ?? ''] ?? item.type}</TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatVnd(item.refundAmount)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatVnd(item.shopBears)}</TableCell>
                  <TableCell className={cn('text-right tabular-nums', hoursLeft !== null && hoursLeft <= 3 ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                    {hoursLeft !== null ? t('còn {v0} giờ', { v0: hoursLeft }) : '—'}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatDateTime(item.openedAt)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}
