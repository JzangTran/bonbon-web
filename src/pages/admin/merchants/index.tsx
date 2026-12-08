import { useState } from 'react'
import { ArchiveIcon, BanIcon, CircleCheckIcon, ClockIcon, LayersIcon, StoreIcon, XCircleIcon } from 'lucide-react'
import { Link } from 'react-router'
import { useAreaCoverage, useMerchantSummary, useMerchants, type MerchantRow, type MerchantStatus } from '@/entities/merchant-directory'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDay } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Avatar } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import { Card } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { PageTabs } from '@/shared/ui/workspace-slots'
import { Pagination } from '@/shared/ui/pagination'
import { Sparkline, TrendChange } from '@/shared/ui/sparkline'
import { usePaging } from '@/shared/lib/use-paging'
import { bool, num, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel, FilterSelect, FilterSort, FilterYesNo } from '@/shared/ui/filter-panel'
import { useProvinces } from '@/entities/geo'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, StatStrip, StatusPill, TableGroup, ListGroupBy, type View } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { ShopMap } from './shop-map'
import { ShopPane } from './shop-pane'
import { useShopPane } from './use-shop-pane'
import { intlLocale, t } from '@/shared/i18n'

const STATUS_TABS: View[] = [
  { id: 'APPROVED', label: t('Đang hoạt động'), icon: CircleCheckIcon },
  { id: 'SUSPENDED', label: t('Bị đình chỉ'), icon: BanIcon },
  { id: 'PENDING', label: t('Chờ duyệt'), icon: ClockIcon },
  { id: 'REJECTED', label: t('Bị từ chối'), icon: XCircleIcon },
  { id: 'CLOSED', label: t('Đã đóng'), icon: ArchiveIcon },
  { id: 'ALL', label: t('Tất cả'), icon: LayersIcon },
]
const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  APPROVED: { label: t('Hoạt động'), className: 'bg-success-subtle text-success-fg' },
  PENDING: { label: t('Chờ duyệt'), className: 'bg-warning-subtle text-warning-fg' },
  REJECTED: { label: t('Bị từ chối'), className: 'bg-danger-subtle text-danger-fg' },
  SUSPENDED: { label: t('Bị đình chỉ'), className: 'bg-danger-subtle text-danger-fg' },
  CLOSING: { label: t('Đang đóng'), className: 'bg-warning-subtle text-warning-fg' },
  CLOSED: { label: t('Đã đóng'), className: 'bg-muted text-muted-foreground' },
}
const COMMISSION_STAGE: Record<string, string> = {
  OVERDUE: t('Nợ hoa hồng quá hạn'),
  RESTRICTED: t('Hạn chế vì nợ hoa hồng'),
  PAUSED: t('Tạm ngừng nhận đơn vì nợ hoa hồng'),
  REVIEW: t('Chờ xem xét vì nợ hoa hồng'),
}

/** A ward or province without its kind ("Phường Hoàn Kiếm" → "Hoàn Kiếm", "Thành phố Hà Nội" → "Hà Nội"), to fit a list column; the full name is in the cell's title. */
const shortPlace = (name?: string | null) => (name ?? '').replace(/^(Phường|Xã|Đặc khu|Thị trấn|Quận|Huyện|Thành phố|Tỉnh)\s+/u, '').trim()

type Tab = 'list' | 'map' | 'coverage'

/** Every shop in any status, and the area the shops' own delivery radii add up to (view-merchant-directory.md, view-area-coverage.md). */
export function AdminMerchantsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('merchant-approval:read')
  const [tab, setTab] = useState<Tab>('list')

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem danh sách cửa hàng.')}</p>

  return (
    <ListPage>
      <PageTabs
        label={t('Cửa hàng')}
        tabs={[
          { id: 'list', label: t('Danh sách') },
          { id: 'map', label: t('Bản đồ') },
          { id: 'coverage', label: t('Vùng phủ') },
        ]}
        value={tab}
        onValueChange={(id) => setTab(id as Tab)}
      />
      {tab === 'list' ? <Directory /> : tab === 'map' ? <ShopMap /> : <Coverage />}
      <ShopPane />
    </ListPage>
  )
}

const FILTERS = ['province', 'rating', 'acceptingOrders', 'restricted', 'commissionDebt', 'minPoints', 'minOrders', 'createdFrom', 'createdTo', 'sort'] as const
const KEYS = ['status', 'q', ...FILTERS] as const

/** "4" is 4 stars and up, "low" below 3 stars, "none" no review yet. */
const RATING_OPTIONS = [
  { value: '4.5', label: t('Từ 4,5★') },
  { value: '4', label: t('Từ 4★') },
  { value: '3', label: t('Từ 3★') },
  { value: 'low', label: t('Dưới 3★') },
  { value: 'none', label: t('Chưa có') },
]
const SORTS = [
  { value: 'newest', label: t('Mới tạo trước') },
  { value: 'oldest', label: t('Cũ trước') },
  { value: 'rating', label: t('Đánh giá cao trước') },
  { value: 'orders', label: t('Nhiều đơn đã giao trước') },
  { value: 'points', label: t('Nhiều điểm phạt trước') },
  { value: 'name', label: t('Tên A–Z') },
]

function Directory() {
  const paging = usePaging()
  const f = useFilters(KEYS, paging.reset)
  const v = f.values
  const active = f.active - (v.status ? 1 : 0) - (v.q ? 1 : 0)
  const resetFilters = () => f.setMany(Object.fromEntries(FILTERS.map((k) => [k, ''])))
  const status = (v.status || 'APPROVED') as MerchantStatus
  const q = v.q
  const provinces = useProvinces()
  const summary = useMerchantSummary(true)
  const pane = useShopPane()
  const merchants = useMerchants(status, q, paging.page, true, paging.size, {
    province: text(v.province),
    minRating: v.rating === 'low' || v.rating === 'none' ? undefined : num(v.rating),
    maxRating: v.rating === 'low' ? 2.99 : undefined,
    unrated: v.rating === 'none' ? true : undefined,
    acceptingOrders: bool(v.acceptingOrders),
    restricted: bool(v.restricted),
    commissionDebt: bool(v.commissionDebt),
    minPoints: num(v.minPoints),
    minOrders: num(v.minOrders),
    createdFrom: text(v.createdFrom),
    createdTo: text(v.createdTo),
    sort: text(v.sort),
  })
  const [groupBy, setGroupBy] = useState('')
  const data = merchants.data
  const items = data?.items ?? []
  const total = data?.total ?? 0
  const s = summary.data
  const n = (x?: number) => (x ?? 0).toLocaleString(intlLocale)
  const show = (next: Partial<Record<(typeof KEYS)[number], string>>) => f.setMany({ ...Object.fromEntries(KEYS.map((k) => [k, ''])), q, ...next, status: next.status === 'APPROVED' ? '' : next.status })

  return (
    <>
      <ListHeader icon={StoreIcon} title={t('Cửa hàng')} count={total} hint={t('Muốn xử lý hồ sơ chờ duyệt, vào mục Duyệt cửa hàng.')} />
      <StatStrip
        loading={summary.isPending}
        stats={[
          {
            label: t('Đang hoạt động'),
            value: n(s?.approved),
            hint: s?.approvedLast30Days ? t('+{v0} trong 30 ngày', { v0: s.approvedLast30Days }) : undefined,
            tone: 'success',
            onClick: () => show({ status: 'APPROVED' }),
          },
          {
            label: t('Tạm ngưng nhận đơn'),
            value: n(s?.notAccepting),
            hint: t('Quán đang hoạt động'),
            onClick: () => show({ status: 'APPROVED', acceptingOrders: 'false' }),
            active: status === 'APPROVED' && v.acceptingOrders === 'false',
          },
          {
            label: t('Chờ duyệt'),
            value: n(s?.pending),
            hint: s?.pendingOver48h ? t('{v0} hồ sơ quá 48 giờ', { v0: s.pendingOver48h }) : t('Không hồ sơ nào trễ'),
            tone: s?.pendingOver48h ? 'danger' : undefined,
            onClick: () => show({ status: 'PENDING' }),
            active: status === 'PENDING' && !active,
          },
          {
            label: t('Nợ hoa hồng'),
            value: n(s?.commissionDebt),
            hint: s?.restricted ? t('{v0} quán bị hạn chế hiển thị', { v0: s.restricted }) : undefined,
            tone: s?.commissionDebt ? 'warning' : undefined,
            onClick: () => show({ status: 'APPROVED', commissionDebt: 'true' }),
            active: v.commissionDebt === 'true',
          },
          {
            label: t('Bị đình chỉ'),
            value: n(s?.suspended),
            onClick: () => show({ status: 'SUSPENDED' }),
            active: status === 'SUSPENDED' && !active,
          },
        ]}
      />
      <ListToolbar
        views={STATUS_TABS}
        view={status}
        onView={(id) => f.set('status', id === 'APPROVED' ? '' : id)}
        search={<ListSearch value={q} onChange={(x) => f.set('q', x)} placeholder={t('Tên, phường, tỉnh')} label={t('Tìm cửa hàng')} />}
        tools={
          <ListGroupBy
            options={[
              { id: 'province', label: t('Tỉnh, thành phố') },
              { id: 'status', label: t('Trạng thái') },
            ]}
            value={groupBy}
            onChange={setGroupBy}
          />
        }
        filters={
          <FilterPanel active={active} onReset={resetFilters}>
            <FilterSelect
              label={t('Tỉnh, thành phố')}
              options={(provinces.data ?? []).map((p) => ({ value: p.name, label: p.name }))}
              value={v.province}
              onChange={(x) => f.set('province', x)}
            />
            <FilterChoice label={t('Điểm đánh giá')} options={RATING_OPTIONS} value={v.rating} onChange={(x) => f.set('rating', x)} />
            <FilterYesNo label={t('Nhận đơn')} yes={t('Đang nhận')} no={t('Tạm ngưng')} value={v.acceptingOrders} onChange={(x) => f.set('acceptingOrders', x)} />
            <FilterYesNo label={t('Hạn chế hiển thị')} yes={t('Bị hạn chế')} no={t('Không')} value={v.restricted} onChange={(x) => f.set('restricted', x)} />
            <FilterYesNo label={t('Hoa hồng quá hạn')} yes={t('Đang nợ')} no={t('Không nợ')} value={v.commissionDebt} onChange={(x) => f.set('commissionDebt', x)} />
            <FilterChoice
              label={t('Điểm phạt còn hiệu lực')}
              options={[
                { value: '1', label: t('Từ 1') },
                { value: '3', label: t('Từ 3') },
                { value: '6', label: t('Từ 6') },
              ]}
              value={v.minPoints}
              onChange={(x) => f.set('minPoints', x)}
            />
            <FilterChoice
              label={t('Đơn đã giao')}
              allLabel={t('Bất kỳ')}
              options={[
                { value: '10', label: t('Từ 10') },
                { value: '50', label: t('Từ 50') },
                { value: '100', label: t('Từ 100') },
              ]}
              value={v.minOrders}
              onChange={(x) => f.set('minOrders', x)}
            />
            <FilterDates label={t('Ngày tạo')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
            <FilterSort options={SORTS} value={v.sort} onChange={(x) => f.set('sort', x)} />
          </FilterPanel>
        }
      />
      {merchants.isError ? <FormError message={problemMessage(merchants.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Cửa hàng')}</TableHead>
              <TableHead>{t('Khu vực')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="text-right">{t('Đánh giá')}</TableHead>
              <TableHead className="text-right">{t('Đơn đã giao')}</TableHead>
              <TableHead>{t('Xu hướng 8 tuần')}</TableHead>
              <TableHead className="text-right">{t('Điểm phạt')}</TableHead>
              <TableHead className="text-right">{t('Bán kính')}</TableHead>
              <TableHead>{t('Cần chú ý')}</TableHead>
              <TableHead className="text-right">{t('Ngày tạo')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {merchants.isPending
              ? Array.from({ length: 8 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={10}>
                      <Skeleton className="h-4" />
                    </TableCell>
                  </TableRow>
                ))
              : null}
            {data && items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={10} className="py-10 text-center text-muted-foreground">
                  {q || active ? t('Không có cửa hàng nào khớp.') : t('Chưa có cửa hàng nào ở mục này.')}
                </TableCell>
              </TableRow>
            ) : null}
            {groupBy
              ? groupRows(items, (m) => (groupBy === 'status' ? (STATUS_BADGE[m.status ?? '']?.label ?? m.status ?? '—') : m.province || t('Chưa có tỉnh'))).map(([key, rows]) => (
                  <TableGroup key={key} label={key} count={rows.length}>
                    {rows.map((m) => (
                      <MerchantRowView key={m.vendorId} m={m} href={pane.href(m.vendorId ?? '')} onOpen={() => pane.open(m.vendorId ?? '')} selected={pane.id === m.vendorId} />
                    ))}
                  </TableGroup>
                ))
              : items.map((m) => <MerchantRowView key={m.vendorId} m={m} href={pane.href(m.vendorId ?? '')} onOpen={() => pane.open(m.vendorId ?? '')} selected={pane.id === m.vendorId} />)}
          </TableBody>
        </Table>
      </DenseTable>
    </>
  )
}

function MerchantRowView({ m, href, onOpen, selected }: { m: MerchantRow; href: string; onOpen: () => void; selected: boolean }) {
  const badge = STATUS_BADGE[m.status ?? ''] ?? { label: m.status ?? '', className: '' }
  // each kind of trouble keeps its own colour, as the tags of a CRM column do
  const flags = [
    m.performanceRestricted ? { text: t('Hạn chế hiển thị'), className: 'bg-danger-subtle text-danger-fg' } : null,
    m.commissionStage && COMMISSION_STAGE[m.commissionStage] ? { text: COMMISSION_STAGE[m.commissionStage], className: 'bg-warning-subtle text-warning-fg' } : null,
    m.suspension === 'SCHEDULED' ? { text: t('Có lịch đình chỉ'), className: 'bg-info-subtle text-info-fg' } : null,
  ].filter((x): x is { text: string; className: string } => !!x)
  const area = [shortPlace(m.ward), shortPlace(m.province)].filter(Boolean).join(', ')
  return (
    <TableRow className={cn('cursor-pointer', selected && 'bg-grey-100')} onClick={onOpen} aria-selected={selected}>
      <TableCell className="max-w-64">
        <span className="flex min-w-0 items-center gap-2">
          <Avatar size="xs" square name={m.name ?? '?'} src={m.logoUrl} className="bg-grey-100 text-text-secondary" />
          <Link to={href} className="truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
            {m.name ?? t('Chưa đặt tên')}
          </Link>
        </span>
      </TableCell>
      <TableCell className="max-w-56 truncate text-muted-foreground" title={[m.ward, m.province].filter(Boolean).join(', ')}>
        {area || '—'}
      </TableCell>
      <TableCell>
        <StatusPill className={badge.className}>{badge.label}</StatusPill>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {m.ratingAverage !== undefined && m.ratingAverage !== null ? (
          <>
            {m.ratingAverage.toLocaleString(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
            <span className="text-muted-foreground"> ★ · {m.ratingCount}</span>
          </>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">{(m.deliveredOrders ?? 0).toLocaleString(intlLocale)}</TableCell>
      <TableCell>
        <span className="flex items-center gap-2">
          <Sparkline values={m.weeklyDelivered ?? []} label={t('Đơn đã giao 8 tuần: {v0}', { v0: (m.weeklyDelivered ?? []).join(', ') })} />
          <TrendChange values={m.weeklyDelivered ?? []} />
        </span>
      </TableCell>
      <TableCell className={cn('text-right tabular-nums', m.activePoints ? 'font-medium text-warning-fg' : 'text-muted-foreground')}>{m.activePoints || '—'}</TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">{m.deliveryRadiusKm !== undefined && m.deliveryRadiusKm !== null ? `${m.deliveryRadiusKm} km` : '—'}</TableCell>
      <TableCell>
        {flags.length ? (
          <span className="flex gap-1">
            {flags.map((x) => (
              <StatusPill key={x.text} className={x.className}>
                {x.text}
              </StatusPill>
            ))}
          </span>
        ) : null}
      </TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">{formatDay(m.createdAt)}</TableCell>
    </TableRow>
  )
}

function Coverage() {
  const [province, setProvince] = useState('')
  const [ward, setWard] = useState('')
  const [applied, setApplied] = useState({ province: '', ward: '' })
  const coverage = useAreaCoverage(applied.province, applied.ward, true)
  const pane = useShopPane()
  const data = coverage.data
  const items = data?.items ?? []
  const outliers = items.filter((s) => s.outlier).length

  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-muted-foreground">
        {t('Không có vùng do quản trị vẽ: mỗi quán tự đặt bán kính giao. Quán có bán kính lớn hơn ')}{data?.outlierFactor ?? 2}{t(' lần trung vị của tỉnh được đánh dấu để xem kỹ; đây chỉ là quan sát, không có gì bị hạn chế tự động.')}
      </p>
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setApplied({ province: province.trim(), ward: ward.trim() })
        }}
      >
        <Input className="w-48" placeholder={t('Tỉnh / thành')} aria-label={t('Lọc theo tỉnh hoặc thành')} value={province} onChange={(e) => setProvince(e.target.value)} />
        <Input className="w-48" placeholder={t('Phường / xã')} aria-label={t('Lọc theo phường hoặc xã')} value={ward} onChange={(e) => setWard(e.target.value)} />
        <Button type="submit" variant="outline">
          {t('Lọc')}
        </Button>
      </form>
      {coverage.isError ? <FormError message={problemMessage(coverage.error)} /> : null}
      {coverage.isPending ? <Skeleton className="h-32" /> : null}
      {data ? (
        <p className="text-body-sm">
          {items.length}{t(' cửa hàng đang hoạt động')}
          {outliers > 0 ? <span className="text-warning-fg"> · {outliers}{t(' quán bán kính lớn bất thường')}</span> : null}
        </p>
      ) : null}
      {data && items.length === 0 ? <Card className="p-6 text-muted-foreground">{t('Không có cửa hàng nào trong phạm vi này.')}</Card> : null}
      {items.length > 0 ? (
        <div className="overflow-x-auto rounded-xl border border-grey-200">
          <table className="w-full text-ui">
            <thead className="text-small text-muted-foreground">
              <tr>
                {[t('Cửa hàng'), t('Khu vực'), t('Bán kính'), t('Trung vị tỉnh'), t('Đơn đã giao')].map((h) => (
                  <th key={h} className="px-3 py-2.5 text-left font-normal whitespace-nowrap [&:nth-child(n+3)]:text-right">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.vendorId} className={cn('border-t border-grey-100 hover:bg-grey-50', s.outlier && 'bg-warning-subtle/40')}>
                  <td className="px-3 py-3">
                    <Link to={pane.href(s.vendorId ?? '')} className="text-link font-medium">
                      {s.name}
                    </Link>
                    <p className="text-caption text-muted-foreground">{s.address}</p>
                  </td>
                  <td className="px-3 py-3">{[s.ward, s.province].filter(Boolean).join(', ') || '—'}</td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {s.radiusKm} km
                    {s.outlier ? <StatusPill className="ml-2 bg-warning-subtle text-warning-fg">{t('Xem kỹ')}</StatusPill> : null}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{s.provinceMedianRadiusKm} km</td>
                  <td className="px-3 py-3 text-right tabular-nums">{(s.deliveredOrders ?? 0).toLocaleString(intlLocale)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  )
}

/** The rows in groups by a key, in the order each key first appears. */
function groupRows<T>(rows: T[], key: (row: T) => string): [string, T[]][] {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const k = key(row)
    groups.set(k, [...(groups.get(k) ?? []), row])
  }
  return [...groups]
}
