import { useState } from 'react'
import { useEarnings, useEarningsLedger, useEarningsStatement, type EarningsPeriod, type Granularity } from '@/entities/earnings'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { LEDGER_TYPE_LABEL, formatSigned, periodEnd, periodLabel } from '@/shared/lib/ledger'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatStrip } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { FormError } from '@/widgets/auth-shell'
import { FinanceTabs } from '@/widgets/seller-tabs'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { Segmented } from '@/shared/ui/section'
import { ChartPanel, type ChartMetric } from '@/widgets/chart-panel'
import { t } from '@/shared/i18n'
import { PayoutCard } from './payout-card'

const PERIOD_METRICS: ChartMetric<EarningsPeriod>[] = [
  { id: 'food', label: t('Tiền món'), value: (p) => p.foodValue, format: formatVnd },
  { id: 'commission', label: t('Hoa hồng'), value: (p) => p.commission, format: formatVnd },
  { id: 'orders', label: t('Số đơn'), value: (p) => p.orders, format: (n) => t('{v0} đơn', { v0: n }) },
]

const GRANULARITY_LABEL: Record<Granularity, string> = { day: t('Ngày'), week: t('Tuần'), month: t('Tháng') }

/** What the shop earns and owes (view-earnings.md): the balance in plain words, statements by period, and the ledger behind them. */
export function SellerEarningsPage() {
  const summary = useEarnings()
  const [granularity, setGranularity] = useState<Granularity>('week')
  const statement = useEarningsStatement(granularity)
  const [period, setPeriod] = useState<EarningsPeriod | null>(null)
  const paging = usePaging()
  const [view, setView] = useState<'statement' | 'ledger'>('statement')
  const ledger = useEarningsLedger({
    type: null,
    page: paging.page,
    size: paging.size,
    ...(period?.start ? { from: period.start, to: periodEnd(period.start, granularity) } : {}),
  })
  const s = summary.data
  const owing = (s?.balance ?? 0) < 0

  const periods = statement.data?.periods ?? []
  const ledgerItems = ledger.data?.items ?? []
  const pickPeriod = (p: EarningsPeriod) => {
    setPeriod(period?.start === p.start ? null : p)
    paging.reset()
    if (period?.start !== p.start) setView('ledger')
  }
  return (
    <ListPage>
      <FinanceTabs />
      <ListHeader title={t('Thu nhập')} hint={t('Mọi con số lấy từ sổ cái, cùng một sổ mà quản trị viên đối soát.')} />
      {summary.isError ? <FormError message={problemMessage(summary.error)} /> : null}
      <StatStrip
        loading={summary.isPending}
        stats={[
          {
            label: owing ? t('Quán đang nợ bonbon') : t('bonbon đang nợ quán'),
            value: <span className={owing ? 'text-danger-fg' : 'text-success-fg'}>{formatVnd(Math.abs(s?.balance ?? 0))}</span>,
            hint: owing ? t('Hoa hồng của đơn tiền mặt, quán chuyển khoản trả') : (s?.balance ?? 0) === 0 ? t('Hai bên không nợ nhau') : t('Tiền online đã trừ hoa hồng, chuyển theo đợt'),
          },
          {
            label: t('Lần chuyển gần nhất'),
            value: s?.lastPayoutAt ? formatVnd(s.lastPayoutAmount) : '—',
            hint: s?.lastPayoutAt ? formatDateTime(s.lastPayoutAt) : t('Chưa chuyển lần nào'),
          },
          {
            label: t('Đang giữ vì khiếu nại'),
            value: formatVnd(s?.heldForCases ?? 0),
            hint: (s?.heldForCases ?? 0) > 0 ? t('Chờ quyết định khiếu nại') : t('Không có khoản giữ'),
            tone: (s?.heldForCases ?? 0) > 0 ? 'warning' : undefined,
          },
          {
            label: t('Hoa hồng kỳ này'),
            value: formatVnd(periods[0]?.commission ?? 0),
            hint: periods[0]?.start ? periodLabel(periods[0].start, granularity) : undefined,
          },
        ]}
      />
      <PayoutCard payable={s?.payable ?? 0} pending={s?.pending ?? 0} />
      <ListToolbar
        views={[
          { id: 'statement', label: t('Sao kê theo kỳ') },
          { id: 'ledger', label: period?.start ? t('Sổ cái: {v0}', { v0: periodLabel(period.start, granularity).toLowerCase() }) : t('Sổ cái') },
        ]}
        view={view}
        onView={(id) => setView(id as 'statement' | 'ledger')}
        tools={
          view === 'statement' ? (
            <Segmented
              label={t('Chia theo')}
              options={(Object.keys(GRANULARITY_LABEL) as Granularity[]).map((g) => ({ id: g, label: GRANULARITY_LABEL[g] }))}
              value={granularity}
              onChange={(g) => {
                setGranularity(g)
                setPeriod(null)
                paging.reset()
              }}
            />
          ) : period ? (
            <Button size="sm" variant="outline" onClick={() => setPeriod(null)}>
              {t('Bỏ lọc kỳ')}
            </Button>
          ) : null
        }
      />
      {view === 'statement' ? (
        <>
          {statement.isError ? <FormError message={problemMessage(statement.error)} /> : null}
          {periods.length > 0 ? (
            <ChartPanel
              title={t('Tiền theo kỳ')}
              metrics={PERIOD_METRICS}
              current={[...periods].reverse()}
              label={(p) => periodLabel(p.start ?? '', granularity)}
              full={(p) => periodLabel(p.start ?? '', granularity)}
            />
          ) : null}
          <DenseTable>
            <Table>
              <TableHeader>
                <TableRow>
                  {[t('Kỳ'), t('Đơn'), t('Tiền món'), t('Giảm giá'), t('Phí giao'), t('Hoa hồng gồm VAT'), t('bonbon đã chuyển'), t('Quán đã trả'), t('Số dư cuối')].map((h, i) => (
                    <TableHead key={h} className={i ? 'text-right' : undefined}>
                      {h}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">
                    <span className="sr-only">{t('Thao tác')}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <RowsState pending={statement.isPending} empty={!!statement.data && periods.length === 0} cols={10} emptyText={t('Chưa có đơn nào trong 90 ngày gần nhất.')} />
                {periods.map((p) => (
                  <TableRow key={p.start} className={cn('cursor-pointer', period?.start === p.start && 'bg-accent-subtle')} onClick={() => pickPeriod(p)}>
                    <TableCell className="font-medium text-ink">{periodLabel(p.start ?? '', granularity)}</TableCell>
                    <TableCell className="text-right tabular-nums">{p.orders}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatVnd(p.foodValue)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{formatVnd(p.discounts)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{formatVnd(p.deliveryFees)}</TableCell>
                    <TableCell className="text-right tabular-nums" title={t('ròng {v0} + VAT {v1}', { v0: formatVnd(p.commissionNet), v1: formatVnd(p.commissionVat) })}>
                      {formatVnd(p.commission)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatVnd(p.payouts)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatVnd(p.collections)}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatSigned(p.closingBalance)}</TableCell>
                    <TableCell className="text-right">
                      <Button size="xs" variant="ghost">
                        {t('Xem đơn')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DenseTable>
        </>
      ) : (
        <>
          {ledger.isError ? <FormError message={problemMessage(ledger.error)} /> : null}
          <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={ledger.data?.total ?? 0} />}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Khoản')}</TableHead>
                  <TableHead>{t('Đơn')}</TableHead>
                  <TableHead className="w-full">{t('Chi tiết')}</TableHead>
                  <TableHead className="text-right">{t('Lúc')}</TableHead>
                  <TableHead className="text-right">{t('Số tiền')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <RowsState pending={ledger.isPending} empty={!!ledger.data && ledgerItems.length === 0} cols={5} emptyText={t('Chưa có khoản nào.')} />
                {ledgerItems.map((entry) => {
                  const detail = [
                    entry.itemsTotal !== undefined ? t('Món {v0}', { v0: formatVnd(entry.itemsTotal) }) : null,
                    entry.discount ? t('giảm {v0}', { v0: formatVnd(entry.discount) }) : null,
                    entry.itemsTotal !== undefined ? t('phí giao {v0}', { v0: formatVnd(entry.deliveryFee) }) : null,
                    entry.itemsTotal !== undefined ? t('hoa hồng {v0}', { v0: formatVnd(entry.commission) }) : null,
                    entry.reference ? t('mã giao dịch {v0}', { v0: entry.reference }) : null,
                    entry.note || null,
                  ]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <TableRow key={entry.id}>
                      <TableCell className="font-medium text-ink">{LEDGER_TYPE_LABEL[entry.type ?? ''] ?? entry.type}</TableCell>
                      <TableCell className="tabular-nums text-muted-foreground">{entry.orderNumber ? `#${entry.orderNumber}` : '—'}</TableCell>
                      <TableCell className="max-w-0 truncate text-muted-foreground" title={detail}>
                        {detail || '—'}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">{formatDateTime(entry.createdAt)}</TableCell>
                      <TableCell className={cn('text-right font-medium tabular-nums', (entry.amount ?? 0) < 0 ? 'text-danger-fg' : 'text-success-fg')}>{formatSigned(entry.amount)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </DenseTable>
        </>
      )}
    </ListPage>
  )
}
