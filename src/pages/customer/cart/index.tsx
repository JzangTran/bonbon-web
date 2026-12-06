import { useState } from 'react'
import { BanknoteIcon, CheckIcon, LandmarkIcon, MinusIcon, PlusIcon, Trash2Icon, WalletIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { lineTotal, unitPrice, useCart } from '@/entities/cart'
import { canPayOnline, newIdempotencyKey, openMomo, usePlaceOrder } from '@/entities/customer-order'
import { useAddresses, usePickedPlace } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { useShopVouchers, voucherCondition, voucherTitle } from '@/entities/storefront'
import { AddressFormDialog } from '@/features/delivery-place'
import { problemCode, problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button, buttonClass } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

type Method = 'COD' | 'ONLINE' | 'BANK_TRANSFER'
const PAY_KEY = 'bonbon.web.lastPaymentMethod'
const METHODS: { id: Method; label: string; hint: string; icon: typeof WalletIcon }[] = [
  { id: 'COD', label: t('Tiền mặt khi nhận'), hint: t('Trả tiền cho quán lúc nhận món'), icon: BanknoteIcon },
  { id: 'ONLINE', label: t('Ví MoMo'), hint: t('Quét mã QR bằng ứng dụng MoMo'), icon: WalletIcon },
  { id: 'BANK_TRANSFER', label: t('Chuyển khoản'), hint: t('Chuyển thẳng vào tài khoản của quán'), icon: LandmarkIcon },
]

/**
 * The cart and checkout: the lines, a voucher of the shop, the address, a note for the shop, how to pay, the totals, "Đặt món". Prices
 * here are a preview; the server prices the order. A guest fills the cart too; placing the order is where they sign in.
 */
export function CustomerCartPage() {
  const cart = useCart()
  const { session } = useSession()
  const customer = session?.role === 'CUSTOMER'
  const navigate = useNavigate()
  const addresses = useAddresses(customer)
  const picked = usePickedPlace()
  const vouchers = useShopVouchers(cart.shop?.id ?? '')
  const place = usePlaceOrder()
  const [note, setNote] = useState('')
  const [chosen, setChosen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [method, setMethodState] = useState<Method>(() => (localStorage.getItem(PAY_KEY) as Method | null) ?? 'COD')
  const [key, setKey] = useState(newIdempotencyKey)
  const setMethod = (m: Method) => {
    setMethodState(m)
    localStorage.setItem(PAY_KEY, m)
  }

  const list = addresses.data ?? []
  const address = list.find((a) => a.id === chosen) ?? list.find((a) => a.id === picked?.addressId) ?? list.find((a) => a.isDefault) ?? list[0]
  const { totals, shop } = cart
  // MoMo only takes 1.000 to 50.000.000 ₫; a total outside that is paid at the door
  const payMethod = method === 'ONLINE' && !canPayOnline(totals.grandTotal) ? 'COD' : method
  const canOrder = Boolean(address) && totals.count > 0 && !totals.belowMinimum

  if (cart.lines.length === 0)
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-3 py-16 text-center">
        <h1 className="text-title-2 font-semibold">{t('Giỏ hàng trống')}</h1>
        <p className="text-body text-muted-foreground">{t('Chọn quán và thêm món bạn muốn đặt.')}</p>
        <Link to={appPath()} className={buttonClass()}>
          {t('Xem các quán')}
        </Link>
      </div>
    )

  const submit = () => {
    if (!customer) return navigate(appPath('/login'), { state: { from: appPath('/cart') } })
    if (!shop || !address?.id) return
    place.mutate(
      {
        idempotencyKey: key,
        body: {
          vendorId: shop.id,
          addressId: address.id,
          paymentMethod: payMethod,
          ...(note.trim() ? { note: note.trim() } : {}),
          ...(totals.voucherCode ? { voucherCode: totals.voucherCode } : {}),
          items: cart.lines.map((l) => ({ menuItemId: l.menuItemId, quantity: l.quantity, optionIds: l.options.map((o) => o.id), ...(l.note ? { note: l.note } : {}) })),
        },
      },
      {
        onSuccess: (order) => {
          cart.clear()
          toast.success(
            payMethod === 'ONLINE'
              ? t('Đã tạo đơn #{v0}. Hoàn tất thanh toán MoMo để quán nhận đơn; quá hạn thì đơn tự huỷ.', { v0: order.number })
              : payMethod === 'BANK_TRANSFER'
                ? t('Đã gửi đơn #{v0} tới quán. Chuyển khoản theo mã QR ở trang đơn.', { v0: order.number })
                : t('Đã gửi đơn #{v0} tới quán. Quán xác nhận trong vài phút; bạn trả tiền mặt khi nhận món.', { v0: order.number }),
          )
          navigate(appPath(`/orders/${order.id}`), { replace: true })
          if (payMethod === 'ONLINE') openMomo(order.payment)
        },
        // the cart or the shop may change before the next try, and then it is a different order
        onError: (problem) => {
          setKey(newIdempotencyKey())
          toast.error(problemMessage(problem))
          if (problemCode(problem)?.startsWith('VOUCHER_')) cart.setVoucher(null)
          if (problemCode(problem) === 'BANK_TRANSFER_UNAVAILABLE') setMethod('COD')
        },
      },
    )
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <h1 className="text-title-2 font-semibold">{t('Giỏ hàng')}</h1>

        <Section title={shop?.name ?? ''} action={<Link to={appPath(`/shops/${shop?.id}`)} className="text-link text-ui">{t('Thêm món')}</Link>}>
          <ul className="flex flex-col divide-y divide-grey-100">
            {cart.lines.map((l) => (
              <li key={l.key} className="flex items-start gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-ui font-medium">{l.name}</p>
                  {l.options.length ? <p className="text-caption text-text-tertiary">{l.options.map((o) => o.name).join(', ')}</p> : null}
                  {l.note ? <p className="text-caption text-text-tertiary">{t('Ghi chú: {v0}', { v0: l.note })}</p> : null}
                  <p className="text-caption text-text-tertiary tabular-nums">{formatVnd(unitPrice(l))}</p>
                </div>
                <div className="flex items-center rounded-md border border-grey-200">
                  <Button variant="ghost" size="icon-sm" aria-label={l.quantity === 1 ? t('Bỏ {v0}', { v0: l.name }) : t('Bớt một {v0}', { v0: l.name })} onClick={() => cart.setQuantity(l.key, l.quantity - 1)}>
                    {l.quantity === 1 ? <Trash2Icon /> : <MinusIcon />}
                  </Button>
                  <span className="w-7 text-center text-ui tabular-nums">{l.quantity}</span>
                  <Button variant="ghost" size="icon-sm" aria-label={t('Thêm một {v0}', { v0: l.name })} onClick={() => cart.setQuantity(l.key, l.quantity + 1)}>
                    <PlusIcon />
                  </Button>
                </div>
                <span className="w-24 text-right text-ui font-medium tabular-nums">{formatVnd(lineTotal(l))}</span>
              </li>
            ))}
          </ul>
        </Section>

        {vouchers.data?.length ? (
          <Section title={t('Mã giảm giá của quán')}>
            <div className="flex flex-col gap-2">
              {vouchers.data.map((v) => {
                const on = cart.voucher?.code === v.code
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      cart.setVoucher(
                        on ? null : { vendorId: shop!.id, code: v.code!, discountType: v.discountType ?? 'AMOUNT', discountValue: v.discountValue ?? 0, maxDiscount: v.maxDiscount, minOrderValue: v.minOrderValue },
                      )
                    }
                    className={cn('flex items-center gap-3 rounded-md border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-ink' : 'border-grey-200 hover:bg-grey-50')}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-ui font-medium">{voucherTitle(v)}</span>
                      <span className="block text-caption text-text-tertiary">{voucherCondition(v)}</span>
                    </span>
                    {on ? <CheckIcon className="size-4" aria-hidden="true" /> : <span className="text-caption text-link">{t('Dùng')}</span>}
                  </button>
                )
              })}
              {totals.voucherMinimum ? <p className="text-caption text-warning-fg">{t('Mã này cần đơn từ {v0}.', { v0: formatVnd(totals.voucherMinimum) })}</p> : null}
            </div>
          </Section>
        ) : null}

        <Section title={t('Giao đến')} action={customer ? <button type="button" className="text-link text-ui" onClick={() => setAdding(true)}>{t('Thêm địa chỉ')}</button> : null}>
          {!customer ? (
            <p className="text-body-sm text-muted-foreground">{t('Đăng nhập để chọn địa chỉ giao và đặt món. Giỏ hàng vẫn được giữ.')}</p>
          ) : list.length === 0 && addresses.isSuccess ? (
            <Button variant="outline" onClick={() => setAdding(true)}>
              <PlusIcon />
              {t('Thêm địa chỉ giao hàng')}
            </Button>
          ) : (
            <div className="flex flex-col gap-2">
              {list.map((a) => {
                const on = a.id === address?.id
                return (
                  <label key={a.id} className={cn('flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2', on ? 'border-ink' : 'border-grey-200 hover:bg-grey-50')}>
                    <input type="radio" name="address" checked={on} onChange={() => setChosen(a.id!)} className="mt-1 size-4 accent-(--bb-text-primary)" />
                    <span className="min-w-0">
                      <span className="block text-ui font-medium">
                        {a.label} · {a.recipientName} · {a.recipientPhone}
                      </span>
                      <span className="block text-caption text-text-tertiary">{[a.detail, a.formattedAddress].filter(Boolean).join(', ')}</span>
                    </span>
                  </label>
                )
              })}
            </div>
          )}
        </Section>

        <Section title={t('Ghi chú cho quán')}>
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={2} placeholder={t('Ví dụ: không lấy đũa thìa nhựa')} />
        </Section>

        <Section title={t('Thanh toán')}>
          <div className="grid gap-2 sm:grid-cols-3">
            {METHODS.map((m) => {
              const disabled = m.id === 'ONLINE' && !canPayOnline(totals.grandTotal)
              const on = payMethod === m.id
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={on}
                  disabled={disabled}
                  onClick={() => setMethod(m.id)}
                  className={cn('flex flex-col items-start gap-1 rounded-md border px-3 py-2.5 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50', on ? 'border-ink' : 'border-grey-200 hover:bg-grey-50')}
                >
                  <m.icon className="size-5 text-text-tertiary" aria-hidden="true" />
                  <span className="text-ui font-medium">{m.label}</span>
                  <span className="text-caption text-text-tertiary">{m.hint}</span>
                </button>
              )
            })}
          </div>
        </Section>
      </div>

      <aside>
        <div className="sticky top-20 flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
          <p className="text-ui font-semibold">{t('Tóm tắt đơn')}</p>
          <Row label={t('Tiền món ({v0})', { v0: totals.count })} value={formatVnd(totals.itemsTotal)} />
          {totals.discount ? <Row label={t('Giảm giá ({v0})', { v0: totals.voucherCode })} value={`−${formatVnd(totals.discount)}`} /> : null}
          <Row label={t('Phí giao')} value={totals.deliveryFee ? formatVnd(totals.deliveryFee) : t('Miễn phí')} />
          <div className="flex items-baseline justify-between border-t border-grey-200 pt-3">
            <span className="text-ui font-semibold">{t('Tổng cộng')}</span>
            <span className="text-title-3 font-semibold tabular-nums">{formatVnd(totals.grandTotal)}</span>
          </div>
          {totals.belowMinimum ? <p className="text-caption text-warning-fg">{t('Quán nhận đơn từ {v0}. Thêm món để đặt.', { v0: formatVnd(shop?.minOrderValue) })}</p> : null}
          <Button size="lg" disabled={(customer && !canOrder) || place.isPending} onClick={submit}>
            {place.isPending ? t('Đang đặt…') : customer ? t('Đặt món') : t('Đăng nhập để đặt món')}
          </Button>
          <p className="text-caption text-text-tertiary">{t('Giá cuối cùng do quán tính khi nhận đơn; giá món có thể đã đổi từ lúc bạn thêm vào giỏ.')}</p>
        </div>
      </aside>
      {adding ? <AddressFormDialog open onOpenChange={setAdding} count={list.length} onSaved={(a) => setChosen(a.id ?? null)} /> : null}
    </div>
  )
}

function Section({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-body font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-ui">
      <span className="text-muted-foreground">{label}</span>
      <span className="tabular-nums">{value}</span>
    </div>
  )
}
