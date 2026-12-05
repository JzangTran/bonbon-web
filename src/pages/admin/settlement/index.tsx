import { useState } from 'react'
import { Link } from 'react-router'
import { useSettlementOverview, type ShopFilter } from '@/entities/settlement'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatRelative, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Card } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { PageTabs } from '@/shared/ui/workspace-slots'
import { consolePath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { StatRow, StatsPanel, StatTile } from '@/shared/ui/section'
import { intlLocale, t } from '@/shared/i18n'

const TABS: { id: ShopFilter; label: string }[] = [
  { id: 'ALL', label: t('Tất cả quán') },
  { id: 'OWED_TO_SHOP', label: t('Nền tảng nợ quán') },
  { id: 'OWED_BY_SHOP', label: t('Quán nợ nền tảng') },
]

const percent = (rate: number | undefined | null) => (rate === undefined || rate === null ? '—' : `${rate.toLocaleString(intlLocale)}%`)

/** Who owes whom: platform totals and every shop's balance (view-settlement-overview.md). */
export function AdminSettlementPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('settlement:read')
  const [filter, setFilter] = useState<ShopFilter>('ALL')
  const paging = usePaging()
  const overview = useSettlementOverview(filter, paging.page, allowed, paging.size)
  const data = overview.data
  const totals = data?.totals
  const shops = data?.shops

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem đối soát.')}</p>

  return (
    <div className="flex max-w-5xl flex-col gap-10">
      <div>
        <h1 className="text-title-1">{t('Đối soát')}</h1>
        <p className="text-body-sm text-muted-foreground">
          {t('Số dư dương là nền tảng nợ quán, chủ yếu tiền khách trả online. Số dư âm là quán nợ nền tảng, thường là hoa hồng đơn tiền mặt. Mọi số liệu tính từ sổ cái.')}
        </p>
      </div>
      {overview.isError ? <FormError message={problemMessage(overview.error)} /> : null}
      {overview.isPending ? <Skeleton className="h-32" /> : null}

      {totals ? (
        <StatsPanel>
          <StatRow>
          <Stat label={t('Hoa hồng đã tính')} value={formatVnd(totals.commission)} hint={t('ròng {v0} · VAT {v1}', { v0: formatVnd(totals.commissionNet), v1: formatVnd(totals.commissionVat) })} />
          <Stat label={t('Tỷ lệ thực tế bình quân')} value={percent(totals.effectiveRate)} hint={t('{v0} đơn · {v1} quán', { v0: totals.orders?.toLocaleString(intlLocale), v1: totals.shops })} />
          <Stat label={t('Nền tảng đang nợ các quán')} value={formatVnd(totals.owedToShops)} hint={t('tổng các số dư dương')} />
          <Stat label={t('Các quán đang nợ nền tảng')} value={formatVnd(totals.owedByShops)} hint={t('tổng các số dư âm')} />
          </StatRow>
        </StatsPanel>
      ) : null}

      <PageTabs
        label={t('Đối soát')}
        tabs={TABS}
        value={filter}
        onValueChange={(id) => {
          setFilter(id as ShopFilter)
          paging.reset()
        }}
      />

      {shops && (shops.items ?? []).length === 0 ? <Card className="p-6 text-muted-foreground">{t('Chưa có quán nào ở mục này.')}</Card> : null}
      <ul className="flex flex-col gap-2">
        {(shops?.items ?? []).map((shop) => (
          <li key={shop.vendorId}>
            <Link to={consolePath(`/settlement/${shop.vendorId}`)} className="block rounded-sm border bg-card p-4 hover:bg-muted/50">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">
                  {shop.name}
                  {shop.lowRate ? (
                    <Badge className="ml-2 bg-warning-subtle text-warning-fg" title={t('Tỷ lệ hoa hồng thực tế thấp hơn hẳn mức chung: kiểm tra ngành của các món')}>
                      {t('Tỷ lệ thấp bất thường')}
                    </Badge>
                  ) : null}
                </p>
                <p className={cn('text-title-3 tabular-nums', (shop.balance ?? 0) < 0 ? 'text-danger-fg' : 'text-success-fg')}>
                  {(shop.balance ?? 0) < 0 ? t('Quán nợ {v0}', { v0: formatVnd(shop.owed) }) : t('Nền tảng nợ {v0}', { v0: formatVnd(shop.payable) })}
                </p>
              </div>
              <p className="mt-1 text-body-sm text-muted-foreground">
                {shop.orders}{t(' đơn · món ')}{formatVnd(shop.foodValue)}{t(' · hoa hồng ')}{formatVnd(shop.commission)} ({percent(shop.effectiveRate)}) ·{' '}
                {shop.lastPayoutAt ? t('chi trả gần nhất {v0}', { v0: formatRelative(shop.lastPayoutAt) }) : t('chưa chi trả lần nào')}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <Pagination paging={paging} total={shops?.total ?? 0} />
    </div>
  )
}

function Stat({ label, value, hint }: { label: string; value: string; hint: string }) {
  return <StatTile label={label} value={value} hint={hint} />
}
