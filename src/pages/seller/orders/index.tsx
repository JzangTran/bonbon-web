import { useQueryClient } from '@tanstack/react-query'
import { BellIcon, BellOffIcon, WifiOffIcon } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import {
  OrderStatusBadge,
  SHOP_ORDERS_KEY,
  useOrderSocket,
  useShopOrders,
  type OrderEvent,
  type OrderStatus,
  type ShopOrderSummary,
} from '@/entities/order'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatRelative, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { type PageTab } from '@/shared/ui/workspace-slots'
import { FormError } from '@/widgets/auth-shell'
import { DeliveryRuns } from './delivery-runs'
import { OrderActions } from './order-actions'
import { OrderSheet } from './order-sheet'
import { countdown, useNow } from './use-now'
import { t } from '@/shared/i18n'
import { useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel } from '@/shared/ui/filter-panel'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatStrip } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

type Tab = 'new' | 'progress' | 'runs' | 'history'

const IN_PROGRESS: OrderStatus[] = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY']
const FINISHED: OrderStatus[] = ['DELIVERED', 'REJECTED', 'CANCELLED', 'NOT_DELIVERED']
const SOUND_KEY = 'bonbon.orderSound'

function readSoundPreference(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

/** Two short beeps. Browsers only allow sound after the page has been used once, so a failure is simply silent. */
function beep() {
  try {
    const context = new AudioContext()
    const start = context.currentTime
    for (const offset of [0, 0.3]) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.frequency.value = 880
      gain.gain.setValueAtTime(0.2, start + offset)
      gain.gain.exponentialRampToValueAtTime(0.001, start + offset + 0.2)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(start + offset)
      oscillator.stop(start + offset + 0.22)
    }
    setTimeout(() => void context.close(), 1000)
  } catch {
    // No audio available: the banner still shows.
  }
}

/** The shop's orders (view-new-orders-list.md, update-order-status.md, view-order-history.md), live over a socket. */
export function SellerOrdersPage() {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<Tab>('new')
  const [openId, setOpenId] = useState<string | null>(null)
  const [soundOn, setSoundOn] = useState(readSoundPreference)

  const soundRef = useRef(soundOn)
  useEffect(() => {
    soundRef.current = soundOn
  }, [soundOn])

  const socket = useOrderSocket(session?.accessToken ?? null, (event: OrderEvent) => {
    void queryClient.invalidateQueries({ queryKey: SHOP_ORDERS_KEY })
    if (event.channel === 'shop' && event.to === 'PLACED' && soundRef.current) beep()
  })
  const live = socket === 'live'

  const fresh = useShopOrders({ statuses: ['PLACED'], oldestFirst: true }, live)
  const progress = useShopOrders({ statuses: IN_PROGRESS, oldestFirst: true }, live)
  const waiting = fresh.data?.total ?? 0

  // Unanswered orders keep nagging every 30 s until the shop answers them (or the timeout does).
  useEffect(() => {
    if (waiting === 0 || !soundOn) return
    const timer = setInterval(beep, 30_000)
    return () => clearInterval(timer)
  }, [waiting, soundOn])

  const toggleSound = () => {
    const next = !soundOn
    setSoundOn(next)
    try {
      localStorage.setItem(SOUND_KEY, next ? 'on' : 'off')
    } catch {
      // The preference just does not persist.
    }
    if (next) beep()
  }

  const tabs: PageTab[] = [
    { id: 'new', label: t('Mới'), count: waiting, alert: true },
    { id: 'progress', label: t('Đang làm'), count: progress.data?.total ?? 0 },
    { id: 'runs', label: t('Chuyến giao') },
    { id: 'history', label: t('Lịch sử') },
  ]

  return (
    <ListPage>
      <ListHeader
        title={t('Đơn hàng')}
        hint={t('Đơn mới hiện ngay khi khách đặt. Nhận đơn trong vài phút, nếu không đơn sẽ tự bị từ chối.')}
        actions={
          <Button variant="outline" size="sm" aria-pressed={soundOn} onClick={toggleSound}>
            {soundOn ? <BellIcon /> : <BellOffIcon />} {soundOn ? t('Đang bật âm báo') : t('Âm báo đang tắt')}
          </Button>
        }
      />
      {socket === 'offline' ? (
        <p className="flex items-center gap-2 rounded-sm bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg" role="status">
          <WifiOffIcon className="size-4" aria-hidden="true" />
          {t(' Mất kết nối trực tiếp, đang tự tải lại mỗi 10 giây.')}
        </p>
      ) : null}
      <StatStrip
        loading={fresh.isPending || progress.isPending}
        stats={[
          { label: t('Đơn mới chờ nhận'), value: waiting, hint: waiting ? t('Nhận trước khi hết giờ') : t('Không có đơn chờ'), tone: waiting ? 'danger' : undefined, onClick: () => setTab('new'), active: tab === 'new' },
          { label: t('Đang làm'), value: progress.data?.total ?? 0, hint: t('Đã nhận, chưa giao xong'), onClick: () => setTab('progress'), active: tab === 'progress' },
          { label: t('Tạm tính đơn đang làm'), value: formatVnd((progress.data?.items ?? []).reduce((sum, o) => sum + (o.grandTotal ?? 0), 0)), hint: t('Tổng tiền các đơn trên trang') },
        ]}
      />
      {tab === 'history' ? (
        <History live={live} onOpen={setOpenId} views={tabs} onView={(id) => setTab(id as Tab)} />
      ) : (
        <>
          <ListToolbar views={tabs} view={tab} onView={(id) => setTab(id as Tab)} />
          {tab === 'new' ? <OrderList query={fresh} empty={t('Chưa có đơn mới. Đơn mới sẽ hiện ở đây ngay khi khách đặt.')} onOpen={setOpenId} /> : null}
          {tab === 'progress' ? <OrderList query={progress} empty={t('Không có đơn nào đang làm.')} onOpen={setOpenId} /> : null}
          {tab === 'runs' ? <DeliveryRuns live={live} onOpen={setOpenId} /> : null}
        </>
      )}
      <OrderSheet id={openId} onClose={() => setOpenId(null)} />
    </ListPage>
  )
}

type ListQuery = ReturnType<typeof useShopOrders>

function OrderList({ query, empty, onOpen, footer }: { query: ListQuery; empty: string; onOpen: (id: string) => void; footer?: ReactNode }) {
  const now = useNow()
  const items = query.data?.items ?? []
  return (
    <>
      {query.isError ? <FormError message={problemMessage(query.error)} /> : null}
      <DenseTable footer={footer}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Khách')}</TableHead>
              <TableHead className="w-full">{t('Món')}</TableHead>
              <TableHead className="text-right">{t('Tổng')}</TableHead>
              <TableHead className="text-right">{t('Hạn')}</TableHead>
              <TableHead className="text-right">{t('Đặt lúc')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={query.isPending} empty={!!query.data && items.length === 0} cols={8} emptyText={empty} />
            {items.map((order) => (
              <OrderRow key={order.id} order={order} now={now} onOpen={() => onOpen(order.id!)} />
            ))}
          </TableBody>
        </Table>
      </DenseTable>
    </>
  )
}

function OrderRow({ order, now, onOpen }: { order: ShopOrderSummary; now: number; onOpen: () => void }) {
  const status = order.status as OrderStatus
  const response = countdown(order.responseDeadline, now)
  const handover = countdown(order.handoverDeadline, now)
  const due = response ?? handover
  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell>
        <button type="button" className="font-medium text-ink tabular-nums hover:underline" aria-label={t('Mở đơn #{v0}', { v0: order.number })}>
          #{order.number}
        </button>
      </TableCell>
      <TableCell>
        <OrderStatusBadge status={status} />
      </TableCell>
      <TableCell className="max-w-44 truncate">
        {order.customerName}
        {order.groupSize ? <span className="ml-2 text-xs text-muted-foreground">{t('Đơn nhóm · {v0} người', { v0: order.groupSize })}</span> : null}
      </TableCell>
      <TableCell className="max-w-0 truncate text-muted-foreground" title={order.itemsPreview}>
        {order.itemsPreview}
      </TableCell>
      <TableCell className="text-right font-medium tabular-nums">{formatVnd(order.grandTotal)}</TableCell>
      <TableCell className={cn('text-right tabular-nums', due?.urgent ? 'font-medium text-destructive' : 'text-muted-foreground')}>
        {response ? t('nhận trong {v0}', { v0: response.text }) : handover ? t('giao trong {v0}', { v0: handover.text }) : '—'}
      </TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(order.placedAt)}</TableCell>
      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
        <OrderActions id={order.id!} status={status} size="xs" />
      </TableCell>
    </TableRow>
  )
}

const HISTORY_FILTERS = ['status', 'from', 'to'] as const
const HISTORY_STATUS = [
  { value: 'DELIVERED', label: t('Đã giao') },
  { value: 'REJECTED', label: t('Quán từ chối') },
  { value: 'CANCELLED', label: t('Đã huỷ') },
  { value: 'NOT_DELIVERED', label: t('Giao không thành công') },
]

function History({ live, onOpen, statuses, views, onView }: { live: boolean; onOpen: (id: string) => void; statuses?: OrderStatus[]; views?: PageTab[]; onView?: (id: string) => void }) {
  const paging = usePaging()
  const f = useFilters(HISTORY_FILTERS, paging.reset)
  const v = f.values
  const query = useShopOrders({ statuses: v.status ? [v.status as OrderStatus] : (statuses ?? FINISHED), from: v.from, to: v.to, page: paging.page, size: paging.size }, live)
  const total = query.data?.total ?? 0
  return (
    <>
      <ListToolbar
        views={views?.map((x) => ({ id: x.id, label: x.label, count: x.count || undefined }))}
        view="history"
        onView={onView}
        filters={
          <FilterPanel active={f.active} onReset={f.reset}>
            <FilterChoice label={t('Trạng thái')} options={statuses ? HISTORY_STATUS.filter((x) => statuses.includes(x.value as OrderStatus)) : HISTORY_STATUS} value={v.status} onChange={(x) => f.set('status', x)} />
            <FilterDates label={t('Ngày đặt')} from={v.from} to={v.to} onChange={(a, b) => f.setMany({ from: a, to: b })} />
          </FilterPanel>
        }
      />
      <OrderList query={query} empty={f.active ? t('Không có đơn nào trong bộ lọc này.') : t('Chưa có đơn nào.')} onOpen={onOpen} footer={<Pagination paging={paging} total={total} />} />
    </>
  )
}

const CANCELLED: OrderStatus[] = ['REJECTED', 'CANCELLED', 'NOT_DELIVERED']

/** Orders that did not end in a delivery: refused by the shop, cancelled by the customer, or not delivered. */
export function SellerCancelledOrdersPage() {
  const [openId, setOpenId] = useState<string | null>(null)
  return (
    <ListPage>
      <ListHeader title={t('Đơn hủy')} />
      <History live={false} statuses={CANCELLED} onOpen={setOpenId} />
      <OrderSheet id={openId} onClose={() => setOpenId(null)} />
    </ListPage>
  )
}
