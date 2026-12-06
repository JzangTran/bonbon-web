import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { CheckCircle2Icon, CircleIcon, ExternalLinkIcon } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { useCart } from '@/entities/cart'
import {
  PAYMENT_LABEL,
  STATUS_LABEL,
  STATUS_TONE,
  openMomo,
  useBankTransfer,
  useMyOrder,
  useOrderAction,
  useRetryPayment,
  type OrderDetail,
  type OrderStatus,
} from '@/entities/customer-order'
import { api, problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Skeleton } from '@/shared/ui/skeleton'
import { OrderFeedback } from './order-feedback'

const ACTORS: Record<string, string> = { CUSTOMER: t('Bạn'), SHOP: t('Quán'), SYSTEM: t('Hệ thống'), ADMIN: t('Quản trị') }
const CANCELLABLE: OrderStatus[] = ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED']
const REORDERABLE: OrderStatus[] = ['DELIVERED', 'REJECTED', 'CANCELLED']
/** The steps an order goes through when all is well, for the progress bar. */
const HAPPY: OrderStatus[] = ['PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']

/** One order: where it is now, what the customer can do (pay, cancel, confirm received, order again), the timeline, the dishes, the address. */
export function CustomerOrderPage() {
  const { id = '' } = useParams()
  const order = useMyOrder(id)
  const action = useOrderAction(id)
  const cart = useCart()
  const navigate = useNavigate()
  const [reordering, setReordering] = useState(false)
  const data = order.data
  const status = data?.status
  const previous = useRef<OrderStatus | undefined>(undefined)
  // the server has the payment: that, and only that, is the proof (coming back from MoMo is not)
  useEffect(() => {
    if (previous.current === 'PENDING_PAYMENT' && status === 'PLACED') toast.success(t('Đã thanh toán. Quán xác nhận đơn trong vài phút.'))
    previous.current = status
  }, [status])

  if (order.isError) return <p className="py-16 text-center text-body text-muted-foreground">{problemMessage(order.error, t('Không tìm thấy đơn hàng này.'))}</p>
  if (!data || !status)
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-32 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    )

  const cancel = () => {
    if (!window.confirm(t('Huỷ đơn này? Bạn có thể huỷ miễn phí cho đến khi quán bắt đầu chuẩn bị.'))) return
    action.mutate('cancel', { onSuccess: () => toast.success(t('Đã huỷ đơn. Nếu bạn đã trả trước, bonbon hoàn tiền và báo bạn khi xong.')) })
  }
  const reorder = async () => {
    setReordering(true)
    try {
      const result = await reorderLines(data)
      if (!result) return toast.error(t('Không tải được thực đơn của quán lúc này. Hãy thử lại sau.'))
      if (!result.lines.length) return toast.error(t('Các món của đơn này hiện không còn bán.'))
      if (cart.lines.length && cart.shop?.id !== result.shop.id && !window.confirm(t('Giỏ hàng đang có món của “{v0}”. Đặt lại sẽ xoá giỏ cũ. Tiếp tục?', { v0: cart.shop?.name }))) return
      cart.replaceAll(result.shop, result.lines)
      if (result.dropped.length) toast.info(t('Đã bỏ vì không còn bán: {v0}.', { v0: result.dropped.join(', ') }))
      navigate(appPath('/cart'))
    } finally {
      setReordering(false)
    }
  }

  const step = HAPPY.indexOf(status)
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link to={appPath('/orders')} className="text-caption text-link">
            {t('← Đơn hàng')}
          </Link>
          <h1 className="text-title-2 font-semibold">{data.shop?.name}</h1>
          <p className="flex flex-wrap items-center gap-2 text-body-sm text-muted-foreground">
            <span className={cn('rounded-md px-1.5 py-0.5 text-caption', STATUS_TONE[status])}>{STATUS_LABEL[status]}</span>
            {t('Đơn #{v0} · đặt lúc {v1}', { v0: data.number, v1: formatDateTime(data.placedAt) })}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {CANCELLABLE.includes(status) ? (
            <Button variant="outline" disabled={action.isPending} onClick={cancel}>
              {status === 'PENDING_PAYMENT' ? t('Huỷ đơn chưa thanh toán') : t('Huỷ đơn')}
            </Button>
          ) : null}
          {status === 'OUT_FOR_DELIVERY' ? (
            <Button disabled={action.isPending} onClick={() => action.mutate('received', { onSuccess: () => toast.success(t('Đã xác nhận bạn nhận được món. Chúc bạn ngon miệng!')) })}>
              {t('Đã nhận được món')}
            </Button>
          ) : null}
          {REORDERABLE.includes(status) ? (
            <Button disabled={reordering} onClick={() => void reorder()}>
              {t('Đặt lại đơn này')}
            </Button>
          ) : null}
        </div>
      </div>

      {step >= 0 ? (
        <ol className="grid grid-cols-5 gap-1" aria-label={t('Tiến độ đơn')}>
          {HAPPY.map((s, i) => (
            <li key={s} className="flex flex-col gap-1.5">
              <span className={cn('h-1.5 rounded-full', i <= step ? 'bg-ink' : 'bg-grey-200')} />
              <span className={cn('text-caption', i === step ? 'font-medium text-ink' : 'text-text-tertiary')}>{STATUS_LABEL[s]}</span>
            </li>
          ))}
        </ol>
      ) : null}

      {status === 'DELIVERED' ? <OrderFeedback order={data} /> : null}
      {status === 'PENDING_PAYMENT' ? <MomoCard order={data} /> : null}
      {data.paymentMethod === 'BANK_TRANSFER' && data.paymentStatus !== 'PAID' && !['REJECTED', 'CANCELLED', 'NOT_DELIVERED'].includes(status) ? <BankTransferCard orderId={data.id!} /> : null}
      {data.refund ? (
        <Card title={t('Hoàn tiền')}>
          <p className="text-body-sm">
            {t('{v0} · {v1}', { v0: formatVnd(data.refund.amount), v1: data.refund.status === 'COMPLETED' ? t('đã hoàn xong') : t('đang xử lý') })}
          </p>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-[1fr_16rem]">
        <Card title={t('Món đã đặt')}>
          <ul className="flex flex-col divide-y divide-grey-100">
            {(data.items ?? []).map((line, i) => (
              <li key={i} className="flex gap-3 py-2">
                <span className="w-6 text-ui tabular-nums">{line.quantity}×</span>
                <div className="min-w-0 flex-1">
                  <p className="text-ui">{line.name}</p>
                  {(line.options ?? []).length ? <p className="text-caption text-text-tertiary">{(line.options ?? []).map((o) => o.name).join(', ')}</p> : null}
                  {line.note ? <p className="text-caption text-text-tertiary">{t('Ghi chú: {v0}', { v0: line.note })}</p> : null}
                </div>
                <span className="text-ui tabular-nums">{formatVnd(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="mt-2 flex flex-col gap-1 border-t border-grey-200 pt-3 text-ui">
            <Row label={t('Tiền món')} value={formatVnd(data.totals?.itemsTotal)} />
            {data.totals?.discount ? <Row label={t('Giảm giá')} value={`−${formatVnd(data.totals.discount)}`} /> : null}
            <Row label={t('Phí giao')} value={formatVnd(data.totals?.deliveryFee)} />
            <div className="flex justify-between pt-1 font-semibold">
              <span>{t('Tổng cộng')}</span>
              <span className="tabular-nums">{formatVnd(data.totals?.grandTotal)}</span>
            </div>
            <p className="text-caption text-text-tertiary">
              {PAYMENT_LABEL[data.paymentMethod ?? ''] ?? data.paymentMethod}
              {data.paymentStatus === 'PAID' ? t(' · đã thanh toán') : ''}
            </p>
          </div>
        </Card>
        <div className="flex flex-col gap-4">
          <Card title={t('Giao đến')}>
            <p className="text-ui">{data.delivery?.name}</p>
            <p className="text-caption text-text-tertiary">{data.delivery?.phone}</p>
            <p className="text-caption text-text-tertiary">{data.delivery?.address}</p>
            {data.delivery?.note ? <p className="text-caption text-text-tertiary">{t('Ghi chú: {v0}', { v0: data.delivery.note })}</p> : null}
          </Card>
          <Card title={t('Tiến trình')}>
            <ol className="flex flex-col gap-2">
              {(data.timeline ?? []).map((s, i, all) => (
                <li key={i} className="flex gap-2">
                  {i === all.length - 1 ? <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-ink" aria-hidden="true" /> : <CircleIcon className="mt-0.5 size-4 shrink-0 text-grey-300" aria-hidden="true" />}
                  <span className="min-w-0">
                    <span className={cn('block text-ui', i === all.length - 1 && 'font-medium')}>{STATUS_LABEL[s.to as OrderStatus] ?? s.to}</span>
                    <span className="block text-caption text-text-tertiary">
                      {ACTORS[s.by ?? ''] ?? s.by} · {formatDateTime(s.at)}
                    </span>
                    {s.reason ? <span className="block text-caption text-text-tertiary">{t('Lý do: {v0}', { v0: s.reason })}</span> : null}
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </div>
  )
}

/** Payment by MoMo still due: open MoMo's page again, or ask for a fresh attempt when the last one ran out. */
function MomoCard({ order }: { order: OrderDetail }) {
  const retry = useRetryPayment(order.id!)
  const expired = order.payment?.attemptStatus && order.payment.attemptStatus !== 'PENDING'
  return (
    <Card title={t('Chờ thanh toán MoMo')}>
      <p className="text-body-sm text-muted-foreground">
        {order.payment?.expiresAt ? t('Thanh toán trước {v0}; quá hạn thì đơn tự huỷ.', { v0: formatDateTime(order.payment.expiresAt) }) : t('Hoàn tất thanh toán để quán nhận đơn.')}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {!expired && order.payment?.payUrl ? (
          <Button onClick={() => openMomo(order.payment)}>
            <ExternalLinkIcon />
            {t('Mở trang thanh toán MoMo')}
          </Button>
        ) : null}
        <Button variant="outline" disabled={retry.isPending} onClick={() => retry.mutate(undefined, { onSuccess: (o) => openMomo(o.payment) })}>
          {t('Tạo lại mã thanh toán')}
        </Button>
      </div>
    </Card>
  )
}

/** A bank transfer order: the shop's account, the amount, the message, and the VietQR code to scan with a banking app. */
function BankTransferCard({ orderId }: { orderId: string }) {
  const transfer = useBankTransfer(orderId, true)
  const [qr, setQr] = useState<string | null>(null)
  const payload = transfer.data?.qrPayload
  useEffect(() => {
    if (!payload) return
    let alive = true
    void QRCode.toDataURL(payload, { width: 360, margin: 1 }).then((url) => alive && setQr(url))
    return () => {
      alive = false
    }
  }, [payload])
  const d = transfer.data
  if (!d) return null
  return (
    <Card title={d.received ? t('Quán đã nhận được tiền') : t('Chuyển khoản cho quán')}>
      {d.received ? (
        <p className="text-body-sm text-success-fg">{t('Quán đã xác nhận nhận được tiền chuyển khoản.')}</p>
      ) : (
        <div className="flex flex-wrap items-start gap-5">
          {qr ? <img src={qr} alt={t('Mã VietQR để chuyển khoản')} className="size-44 rounded-md border border-grey-200" /> : <Skeleton className="size-44" />}
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-ui">
            <dt className="text-muted-foreground">{t('Ngân hàng')}</dt>
            <dd>{d.bankName}</dd>
            <dt className="text-muted-foreground">{t('Số tài khoản')}</dt>
            <dd className="flex items-center gap-1 tabular-nums">
              {d.accountNumber}
              <CopyButton iconOnly value={d.accountNumber ?? ''} label={t('Sao chép số tài khoản')} />
            </dd>
            <dt className="text-muted-foreground">{t('Chủ tài khoản')}</dt>
            <dd>{d.accountName}</dd>
            <dt className="text-muted-foreground">{t('Số tiền')}</dt>
            <dd className="font-semibold tabular-nums">{formatVnd(d.amount)}</dd>
            <dt className="text-muted-foreground">{t('Nội dung')}</dt>
            <dd className="flex items-center gap-1">
              <code>{d.message}</code>
              <CopyButton iconOnly value={d.message ?? ''} label={t('Sao chép nội dung chuyển khoản')} />
            </dd>
          </dl>
        </div>
      )}
    </Card>
  )
}

/** The lines of a past order that the shop still sells, at today's prices, with the names of the dishes it no longer sells. */
async function reorderLines(order: OrderDetail) {
  const shopId = order.shop?.id
  if (!shopId) return null
  const { data } = await api.GET('/api/vendors/{id}/menu', { params: { path: { id: shopId } } })
  if (!data?.shop) return null
  const items = new Map((data.sections ?? []).flatMap((s) => s.items ?? []).map((i) => [i.id!, i]))
  const dropped: string[] = []
  const lines = (order.items ?? []).flatMap((l) => {
    const item = items.get(l.menuItemId ?? '')
    if (!item || item.soldOut) {
      dropped.push(l.name ?? '')
      return []
    }
    // the order keeps each option by its group and name; today's menu is matched on those
    const picked = new Set((l.options ?? []).map((o) => `${o.group}|${o.name}`))
    const options = (item.optionGroups ?? []).flatMap((g) =>
      (g.options ?? []).filter((o) => picked.has(`${g.name}|${o.name}`) && o.available).map((o) => ({ id: o.id!, group: g.name ?? '', name: o.name ?? '', priceDelta: o.priceDelta ?? 0 })),
    )
    return [{ menuItemId: item.id!, name: item.name ?? '', basePrice: item.price ?? 0, options, quantity: l.quantity ?? 1, note: l.note }]
  })
  const s = data.shop
  return { shop: { id: s.id!, name: s.name ?? '', deliveryFee: s.deliveryFee ?? 0, freeDeliveryThreshold: s.freeDeliveryThreshold, minOrderValue: s.minOrderValue }, lines, dropped }
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-lg border border-grey-200 p-4">
      <h2 className="text-body font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}
