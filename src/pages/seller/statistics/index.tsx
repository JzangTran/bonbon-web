import { useBestSellingDishes, useDeliveryRunStats, useRevenueStats, type RevenueBucket } from '@/entities/statistics'
import { problemMessage } from '@/shared/api'
import { shortLabel } from '@/shared/lib/date-range'
import { deltaText } from '@/shared/lib/delta'
import { formatVnd } from '@/shared/lib/format'
import { periodLabel } from '@/shared/lib/ledger'
import { DenseTable, ListHeader, ListPage, RowsState, StatStrip } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { FormError } from '@/widgets/auth-shell'
import { ChartPanel, type ChartMetric } from '@/widgets/chart-panel'
import { RangePicker, granularityLabel, useStatsRange } from '@/widgets/range-picker'
import { FinanceTabs } from '@/widgets/seller-tabs'
import { intlLocale, t } from '@/shared/i18n'

const METRICS: ChartMetric<RevenueBucket>[] = [
  { id: 'revenue', label: t('Doanh thu'), value: (b) => b.revenue, format: formatVnd },
  { id: 'orders', label: t('Đơn đã giao'), value: (b) => b.orders, format: (n) => t('{v0} đơn', { v0: n.toLocaleString(intlLocale) }) },
  { id: 'aov', label: t('Giá trị TB'), value: (b) => b.averageOrderValue, format: formatVnd },
]

/** How the shop is selling (view-revenue-statistics.md, view-best-selling-dishes.md): figures, revenue over time, the dishes that carry it. */
export function SellerStatisticsPage() {
  const state = useStatsRange('7d')
  const { range, granularity, compare, previous } = state
  const revenue = useRevenueStats(range, granularity)
  const before = useRevenueStats(previous, granularity, compare)
  const dishes = useBestSellingDishes(range)
  const runs = useDeliveryRunStats(range)
  const totals = revenue.data?.totals
  const prev = compare ? before.data?.totals : undefined
  const buckets = revenue.data?.buckets ?? []
  const dishItems = dishes.data?.items ?? []
  const maxQty = Math.max(1, ...dishItems.map((d) => d.quantity ?? 0))

  return (
    <ListPage className="gap-5">
      <FinanceTabs />
      <ListHeader title={t('Doanh thu')} hint={t('Chỉ tính đơn đã giao theo ngày giao, giờ Việt Nam: tiền khách đã trả, gồm phí giao, chưa trừ hoa hồng.')} />
      <RangePicker state={state} />
      {revenue.isError ? <FormError message={problemMessage(revenue.error)} /> : null}
      <div data-bleed="" className={revenue.isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <StatStrip
          foldable={false}
          loading={revenue.isPending}
          stats={[
            { label: t('Đơn đã giao'), value: (totals?.orders ?? 0).toLocaleString(intlLocale), hint: deltaText(totals?.orders, prev?.orders) },
            { label: t('Doanh thu'), value: formatVnd(totals?.revenue), hint: deltaText(totals?.revenue, prev?.revenue) },
            { label: t('Giá trị đơn trung bình'), value: formatVnd(totals?.averageOrderValue), hint: deltaText(totals?.averageOrderValue, prev?.averageOrderValue) },
            { label: t('Món bán chạy nhất'), value: <span className="block truncate">{dishItems[0]?.name ?? '—'}</span>, hint: dishItems[0] ? t('{v0} phần', { v0: dishItems[0].quantity }) : undefined },
          ]}
        />
      </div>

      {revenue.data ? (
        <ChartPanel
          title={t('Theo {v0}', { v0: granularityLabel(granularity).toLowerCase() })}
          description={t('Di chuột hoặc dùng phím mũi tên trên biểu đồ để xem từng kỳ.')}
          metrics={METRICS}
          current={buckets}
          previous={compare ? before.data?.buckets : undefined}
          label={(b) => shortLabel(b.start ?? '', granularity)}
          full={(b) => periodLabel(b.start ?? '', granularity)}
          empty={<p className="py-10 text-center text-muted-foreground">{t('Chưa có đơn nào được giao trong khoảng này.')}</p>}
        />
      ) : null}

      <ListHeader level={2} title={t('Món bán chạy')} hint={t('Mười món bán nhiều phần nhất trong khoảng đã chọn.')} />
      {dishes.isError ? <FormError message={problemMessage(dishes.error)} /> : null}
      <DenseTable numbered={false}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">#</TableHead>
              <TableHead>{t('Món')}</TableHead>
              <TableHead className="w-1/3">{t('Số phần')}</TableHead>
              <TableHead className="text-right">{t('Doanh thu')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={dishes.isPending} empty={!!dishes.data && dishItems.length === 0} cols={4} emptyText={t('Chưa có món nào được bán trong khoảng này.')} />
            {dishItems.map((d, i) => (
              <TableRow key={d.menuItemId}>
                <TableCell className="text-muted-foreground tabular-nums">{i + 1}</TableCell>
                <TableCell className="font-medium text-ink">{d.name}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-grey-200">
                      <div className="h-full rounded-full bg-[var(--chart-1)]" style={{ width: `${Math.round(((d.quantity ?? 0) / maxQty) * 100)}%` }} />
                    </div>
                    <span className="w-12 text-right tabular-nums">{d.quantity}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right tabular-nums">{formatVnd(d.revenue)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DenseTable>

      <ListHeader level={2} title={t('Chuyến giao')} hint={t('Đơn đã giao trong khoảng: đi chung một chuyến so với đi lẻ. Thời gian tính từ lúc ra giao tới lúc giao xong.')} />
      {runs.isError ? <FormError message={problemMessage(runs.error)} /> : null}
      <div data-bleed="">
        <StatStrip
          foldable={false}
          loading={runs.isPending}
          stats={[
            {
              label: t('Chuyến giao'),
              value: (runs.data?.runs ?? 0).toLocaleString(intlLocale),
              hint: runs.data?.ordersPerRun != null ? t('{v0} đơn mỗi chuyến', { v0: runs.data.ordersPerRun.toLocaleString(intlLocale) }) : t('Chưa có chuyến nào'),
            },
            { label: t('Đơn gom / đơn lẻ'), value: `${runs.data?.batchedOrders ?? 0} / ${runs.data?.singleOrders ?? 0}` },
            { label: t('Phút giao trung bình'), value: `${minutes(runs.data?.batchedMinutes)} / ${minutes(runs.data?.singleMinutes)}`, hint: t('đơn gom / đơn lẻ') },
            { label: t('Tỉ lệ giao trễ'), value: `${share(runs.data?.batchedLateShare)} / ${share(runs.data?.singleLateShare)}`, hint: t('đơn gom / đơn lẻ') },
          ]}
        />
      </div>
    </ListPage>
  )
}

function minutes(v: number | null | undefined): string {
  return v == null ? '—' : Math.round(v).toLocaleString(intlLocale)
}

function share(v: number | null | undefined): string {
  return v == null ? '—' : `${Math.round(v * 100)}%`
}
