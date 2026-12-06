import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSettlementOverview, type ShopFilter } from '@/entities/settlement'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatRelative, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { intlLocale, t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatStrip, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { num, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterPanel, FilterSort } from '@/shared/ui/filter-panel'

const TABS: { id: ShopFilter; label: string }[] = [
  { id: 'ALL', label: t('Tất cả quán') },
  { id: 'OWED_TO_SHOP', label: t('Nền tảng nợ quán') },
  { id: 'OWED_BY_SHOP', label: t('Quán nợ nền tảng') },
]

const percent = (rate: number | undefined | null) => (rate === undefined || rate === null ? '—' : `${rate.toLocaleString(intlLocale)}%`)

const FILTERS = ['minAmount', 'minOrders', 'noPayoutDays', 'sort'] as const
const SORTS = [
  { value: 'balance_desc', label: t('Số dư lớn trước') },
  { value: 'balance_asc', label: t('Quán nợ nhiều trước') },
  { value: 'orders_desc', label: t('Nhiều đơn trước') },
  { value: 'last_payout_asc', label: t('Lâu chưa chi trả trước') },
]

/** Who owes whom: platform totals and every shop's balance (view-settlement-overview.md). */
export function AdminSettlementPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('settlement:read')
  const [filter, setFilter] = useState<ShopFilter>('ALL')
  const paging = usePaging()
  const navigate = useNavigate()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const overview = useSettlementOverview(filter, paging.page, allowed, paging.size, {
    minAmount: num(v.minAmount),
    minOrders: num(v.minOrders),
    noPayoutDays: num(v.noPayoutDays),
    sort: text(v.sort),
  })
  const data = overview.data
  const totals = data?.totals
  const shops = data?.shops
  const pick = (id: ShopFilter) => {
    setFilter((cur) => (cur === id && id !== 'ALL' ? 'ALL' : id))
    paging.reset()
  }

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem đối soát.')}</p>

  const total = shops?.total ?? 0
  const items = shops?.items ?? []
  return (
    <ListPage>
      <ListHeader title={t('Đối soát')} count={total} hint={t('Số dư dương là nền tảng nợ quán, số dư âm là quán nợ nền tảng. Mọi số liệu tính từ sổ cái.')} />
      <StatStrip
        loading={overview.isPending}
        stats={[
          { label: t('Hoa hồng đã tính'), value: formatVnd(totals?.commission), hint: t('ròng {v0} · VAT {v1}', { v0: formatVnd(totals?.commissionNet), v1: formatVnd(totals?.commissionVat) }) },
          { label: t('Tỷ lệ thực tế bình quân'), value: percent(totals?.effectiveRate), hint: t('{v0} đơn · {v1} quán', { v0: totals?.orders?.toLocaleString(intlLocale) ?? 0, v1: totals?.shops ?? 0 }) },
          { label: t('Nền tảng đang nợ các quán'), value: formatVnd(totals?.owedToShops), hint: t('tổng các số dư dương'), onClick: () => pick('OWED_TO_SHOP'), active: filter === 'OWED_TO_SHOP' },
          { label: t('Các quán đang nợ nền tảng'), value: formatVnd(totals?.owedByShops), hint: t('tổng các số dư âm'), tone: 'warning', onClick: () => pick('OWED_BY_SHOP'), active: filter === 'OWED_BY_SHOP' },
        ]}
      />
      <ListToolbar
        views={TABS}
        view={filter}
        onView={(id) => pick(id as ShopFilter)}
        filters={
          <FilterPanel active={f.active} onReset={f.reset} note={t('Các số tổng phía trên là của cả nền tảng, không đổi theo bộ lọc.')}>
            <FilterChoice label={t('Số dư từ')} allLabel={t('Bất kỳ')} options={[{ value: '100000', label: '100.000 đ' }, { value: '500000', label: '500.000 đ' }, { value: '1000000', label: '1 triệu' }]} value={v.minAmount} onChange={(x) => f.set('minAmount', x)} />
            <FilterChoice label={t('Số đơn đã ghi sổ')} allLabel={t('Bất kỳ')} options={[{ value: '5', label: t('Từ 5') }, { value: '20', label: t('Từ 20') }, { value: '50', label: t('Từ 50') }]} value={v.minOrders} onChange={(x) => f.set('minOrders', x)} />
            <FilterChoice label={t('Chưa được chi trả')} allLabel={t('Bất kỳ')} options={[{ value: '7', label: t('Quá 7 ngày') }, { value: '14', label: t('Quá 14 ngày') }, { value: '30', label: t('Quá 30 ngày') }]} value={v.noPayoutDays} onChange={(x) => f.set('noPayoutDays', x)} />
            <FilterSort options={SORTS} value={v.sort} onChange={(x) => f.set('sort', x)} />
          </FilterPanel>
        }
      />
      {overview.isError ? <FormError message={problemMessage(overview.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Quán')}</TableHead>
              <TableHead className="text-right">{t('Số dư')}</TableHead>
              <TableHead className="text-right">{t('Đơn')}</TableHead>
              <TableHead className="text-right">{t('Giá trị món')}</TableHead>
              <TableHead className="text-right">{t('Hoa hồng')}</TableHead>
              <TableHead className="text-right">{t('Tỷ lệ')}</TableHead>
              <TableHead className="text-right">{t('Chi trả gần nhất')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={overview.isPending} empty={!!shops && items.length === 0} cols={7} emptyText={t('Chưa có quán nào ở mục này.')} />
            {items.map((shop) => {
              const to = consolePath(`/settlement/${shop.vendorId}`)
              const owes = (shop.balance ?? 0) < 0
              return (
                <TableRow key={shop.vendorId} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell className="max-w-72">
                    <span className="flex items-center gap-1.5">
                      <Link to={to} className="truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                        {shop.name}
                      </Link>
                      {shop.lowRate ? (
                        <StatusPill className="bg-warning-subtle text-warning-fg">
                          <span title={t('Tỷ lệ hoa hồng thực tế thấp hơn hẳn mức chung: kiểm tra ngành của các món')}>{t('Tỷ lệ thấp')}</span>
                        </StatusPill>
                      ) : null}
                    </span>
                  </TableCell>
                  <TableCell className={cn('text-right font-medium tabular-nums', owes ? 'text-danger-fg' : 'text-success-fg')}>
                    {owes ? `−${formatVnd(shop.owed)}` : formatVnd(shop.balance ?? 0)}
                    {!owes && (shop.payable ?? 0) !== (shop.balance ?? 0) ? (
                      <span className="block text-caption font-normal text-muted-foreground">{t('Chi trả được {v0}', { v0: formatVnd(shop.payable ?? 0) })}</span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{shop.orders}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{formatVnd(shop.foodValue)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatVnd(shop.commission)}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{percent(shop.effectiveRate)}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{shop.lastPayoutAt ? formatRelative(shop.lastPayoutAt) : t('Chưa lần nào')}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}
