import { confirmDialog } from '@/shared/ui/confirm'
import { useState } from 'react'
import { HeartIcon, MessageCircleIcon, MinusIcon, PlusIcon, ShoppingBagIcon, SparklesIcon, StarIcon, StoreIcon, TicketPercentIcon } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router'
import { toast } from 'sonner'
import { lineTotal, useCart, type CartLine, type CartShop } from '@/entities/cart'
import { useDeliveryPoint } from '@/entities/delivery'
import { ShopReply, Stars, useShopReviews } from '@/entities/review'
import { useSession } from '@/entities/session'
import { deliveryText, formatDistance, useFavoriteShops, useFavoriteToggle, useShopMenu, useShopVouchers, voucherCondition, voucherTitle, type ShopDish } from '@/entities/storefront'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatRelative, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button, buttonClass } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { AssistantSheet } from './assistant-sheet'
import { DishDialog } from './dish-dialog'

/**
 * A shop's page: its cover and facts (rating, distance, fee, open or closed), its vouchers, then its dishes by section with a section
 * list beside them; the cart of this shop stays in view on the right (at the bottom on a phone).
 */
export function CustomerShopPage() {
  const { id = '' } = useParams()
  const { session } = useSession()
  const customer = session?.role === 'CUSTOMER'
  const navigate = useNavigate()
  const point = useDeliveryPoint(customer)
  const menu = useShopMenu(id, point.position)
  const vouchers = useShopVouchers(id)
  const favorites = useFavoriteShops(null, customer)
  const toggleFavorite = useFavoriteToggle()
  const cart = useCart()
  const [dish, setDish] = useState<ShopDish | null>(null)
  const [asking, setAsking] = useState(false)
  const shop = menu.data?.shop
  const sections = (menu.data?.sections ?? []).filter((s) => (s.items ?? []).length)
  // a shop seen from outside its delivery radius can be looked at, not ordered from
  const outOfRange = shop?.distanceKm != null && shop.deliveryRadiusKm != null && shop.distanceKm > Number(shop.deliveryRadiusKm)
  const orderable = Boolean(shop?.open) && !outOfRange
  const why = !shop?.open ? t('Quán đang đóng cửa nên chưa đặt được.') : outOfRange ? t('Quán không giao tới địa chỉ bạn đang chọn.') : undefined
  const favorite = (favorites.data ?? []).some((c) => c.shop.id === id)
  const cartShop: CartShop | null = shop
    ? { id: shop.id!, name: shop.name ?? '', deliveryFee: shop.deliveryFee ?? 0, freeDeliveryThreshold: shop.freeDeliveryThreshold, minOrderValue: shop.minOrderValue }
    : null

  const addToCart = async (line: Omit<CartLine, 'key'>) => {
    if (!cartShop) return
    if (cart.add(cartShop, line) === 'other-shop') {
      // one shop per cart: starting a new one throws the old one away, so the customer has to agree
      if (!await confirmDialog(t('Giỏ hàng đang có món của “{v0}”. Thêm món từ quán này sẽ xoá giỏ cũ. Tiếp tục?', { v0: cart.shop?.name }))) return
      cart.replaceWith(cartShop, line)
    }
    toast.success(t('Đã thêm {v0} vào giỏ.', { v0: line.name }))
    setDish(null)
  }
  // a dish without choices goes straight in; one with choices opens them first
  const quickAdd = (item: ShopDish) => {
    if ((item.optionGroups ?? []).length > 0) return setDish(item)
    addToCart({ menuItemId: item.id!, name: item.name ?? '', basePrice: item.price ?? 0, options: [], quantity: 1 })
  }
  // the assistant answers signed-in customers only, for their delivery point
  const onAsk = () => {
    if (!customer) return navigate(appPath('/login'), { state: { from: appPath(`/shops/${id}`) } })
    setAsking(true)
  }
  const onHeart = () => {
    if (!customer) return navigate(appPath('/login'), { state: { from: appPath(`/shops/${id}`) } })
    toggleFavorite.mutate(
      { shopId: id, favorite: !favorite },
      { onSuccess: () => toast.success(favorite ? t('Đã bỏ quán khỏi mục yêu thích.') : t('Đã thêm quán vào mục yêu thích.')), onError: (e) => toast.error(problemMessage(e)) },
    )
  }

  if (menu.isError) return <p className="py-16 text-center text-body text-muted-foreground">{problemMessage(menu.error, t('Không tìm thấy quán này.'))}</p>
  if (menu.isPending || !shop)
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-48 rounded-lg" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    )

  const mine = cart.shop?.id === shop.id && cart.lines.length > 0
  return (
    <div className="flex flex-col gap-5">
      <section className="overflow-hidden rounded-lg border border-grey-200">
        <div className={cn('relative bg-grey-100', shop.coverUrl ? 'h-40 sm:h-52' : 'h-20 sm:h-24')}>{shop.coverUrl ? <img src={shop.coverUrl} alt="" className="size-full object-cover" /> : null}</div>
        <div className="flex flex-wrap items-start gap-4 p-4 sm:p-5">
          <span className="relative z-10 -mt-12 flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-lg border-4 border-background bg-grey-100">
            {shop.logoUrl ? <img src={shop.logoUrl} alt="" className="size-full object-cover" /> : <StoreIcon className="size-8 text-text-tertiary" aria-hidden="true" />}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-title-2 font-semibold">{shop.name}</h1>
            <p className="flex flex-wrap items-center gap-x-2 text-body-sm text-muted-foreground">
              {shop.ratingAverage ? (
                <span className="inline-flex items-center gap-1 text-ink">
                  <StarIcon className="size-3.5 fill-current text-warning-fg" aria-hidden="true" />
                  {shop.ratingAverage.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                  <span className="text-text-tertiary">{t('({v0} đánh giá)', { v0: shop.ratingCount })}</span>
                </span>
              ) : (
                <span>{t('Chưa có đánh giá')}</span>
              )}
              {formatDistance(shop.distanceKm) ? <span>· {formatDistance(shop.distanceKm)}</span> : null}
              <span>· {deliveryText(shop)}</span>
              {shop.minOrderValue ? <span>· {t('Đơn tối thiểu {v0}', { v0: formatVnd(shop.minOrderValue) })}</span> : null}
            </p>
            {shop.address ? <p className="mt-0.5 truncate text-caption text-text-tertiary">{shop.address}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            <span className={cn('rounded-md px-2 py-1 text-caption', shop.open ? 'bg-success-subtle text-success-fg' : 'bg-grey-100 text-text-secondary')}>
              {shop.open ? t('Đang mở cửa') : t('Đang đóng cửa')}
            </span>
            <Button variant="outline" onClick={onAsk}>
              <SparklesIcon className="text-primary" />
              {t('Hỏi AI')}
            </Button>
            <Link to={`${appPath('/messages')}?shop=${shop.id}&name=${encodeURIComponent(shop.name ?? '')}`} className={buttonClass({ variant: 'outline' })}>
              <MessageCircleIcon />
              {t('Nhắn quán')}
            </Link>
            <Button variant="outline" size="icon" aria-label={favorite ? t('Bỏ khỏi mục yêu thích') : t('Thêm vào mục yêu thích')} aria-pressed={favorite} onClick={onHeart}>
              <HeartIcon className={cn(favorite && 'fill-current text-danger-fg')} />
            </Button>
          </div>
        </div>
        {why ? <p className="border-t border-grey-200 bg-warning-subtle px-5 py-2 text-body-sm text-warning-fg">{why}</p> : null}
      </section>

      {vouchers.data?.length ? (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {vouchers.data.map((v) => (
            <div key={v.id} className="flex min-w-56 shrink-0 items-center gap-3 rounded-lg border border-dashed border-grey-300 px-3 py-2">
              <TicketPercentIcon className="size-5 shrink-0 text-danger-fg" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-ui font-medium">{voucherTitle(v)}</p>
                <p className="truncate text-caption text-text-tertiary">{voucherCondition(v)}</p>
              </div>
              <code className="ml-auto rounded-sm bg-grey-100 px-1.5 text-caption">{v.code}</code>
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[11rem_1fr_20rem]">
        <nav aria-label={t('Mục thực đơn')} className="hidden lg:block">
          <ul className="sticky top-20 flex flex-col gap-0.5">
            {sections.map((s) => (
              <li key={s.id}>
                <a href={`#section-${s.id}`} className="block truncate rounded-md px-2 py-1.5 text-ui text-text-secondary hover:bg-grey-100 hover:text-ink">
                  {s.name}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-6">
          {sections.length === 0 ? <p className="text-body text-muted-foreground">{t('Quán chưa có món nào đang bán.')}</p> : null}
          {sections.map((s) => (
            <section key={s.id} id={`section-${s.id}`} className="scroll-mt-20">
              <h2 className="mb-2 text-title-3 font-semibold">{s.name}</h2>
              <ul className="grid gap-3 sm:grid-cols-2">
                {(s.items ?? []).map((item) => (
                  <li key={item.id}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setDish(item)}
                      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), setDish(item))}
                      className={cn('flex h-full cursor-pointer gap-3 rounded-lg border border-grey-200 p-3 outline-none hover:bg-grey-50 focus-visible:ring-2 focus-visible:ring-ring', item.soldOut && 'opacity-60')}
                    >
                      <div className="flex min-w-0 flex-1 flex-col">
                        <span className="text-ui font-medium">{item.name}</span>
                        {item.description ? <span className="mt-0.5 line-clamp-2 text-caption text-text-tertiary">{item.description}</span> : null}
                        <span className="mt-auto pt-2 text-ui tabular-nums">
                          {formatVnd(item.price)}
                          {item.originalPrice && item.originalPrice > (item.price ?? 0) ? <span className="ml-1.5 text-caption text-text-tertiary line-through">{formatVnd(item.originalPrice)}</span> : null}
                          {item.soldOut ? <span className="ml-2 text-caption text-text-tertiary">{t('Hết món')}</span> : null}
                        </span>
                      </div>
                      <div className="relative size-24 shrink-0 overflow-hidden rounded-md bg-grey-100">
                        {item.photoUrl ? <img src={item.photoUrl} alt="" className="size-full object-cover" loading="lazy" /> : null}
                        {orderable && !item.soldOut ? (
                          <button
                            type="button"
                            aria-label={t('Thêm {v0} vào giỏ', { v0: item.name })}
                            onClick={(e) => {
                              e.stopPropagation()
                              quickAdd(item)
                            }}
                            className="absolute right-1.5 bottom-1.5 flex size-8 items-center justify-center rounded-full bg-ink text-white shadow-float outline-none hover:bg-ink/90 focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            <PlusIcon className="size-4" />
                          </button>
                        ) : null}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <aside className="hidden lg:block">
          <div className="sticky top-20">
            <CartPanel />
          </div>
        </aside>
      </div>

      <ShopReviews vendorId={shop.id} />

      {mine ? (
        <Link to={appPath('/cart')} className={cn(buttonClass({ size: 'lg' }), 'fixed inset-x-4 bottom-4 z-20 justify-between shadow-float lg:hidden')}>
          <span className="flex items-center gap-2">
            <ShoppingBagIcon />
            {t('Xem giỏ · {v0} món', { v0: cart.totals.count })}
          </span>
          <span className="tabular-nums">{formatVnd(cart.totals.itemsTotal)}</span>
        </Link>
      ) : null}
      <DishDialog dish={dish} canOrder={orderable} why={why} onAdd={addToCart} onClose={() => setDish(null)} />
      {customer ? <AssistantSheet open={asking} onOpenChange={setAsking} point={point.position} place={point.text} /> : null}
    </div>
  )
}

/** What customers wrote about the shop, newest first, each with the shop's reply; ten at a time. */
function ShopReviews({ vendorId }: { vendorId: string | undefined }) {
  const [page, setPage] = useState(0)
  const reviews = useShopReviews(vendorId, page)
  const items = reviews.data?.items ?? []
  if (!reviews.data || (reviews.data.total ?? 0) === 0) return null
  const total = reviews.data.total ?? 0
  return (
    <section aria-labelledby="shop-reviews" className="max-w-3xl">
      <h2 id="shop-reviews" className="mb-3 text-title-3 font-semibold">
        {t('Đánh giá')} <span className="text-body-sm font-normal text-text-tertiary">({total})</span>
      </h2>
      <ul className="flex flex-col divide-y divide-grey-100 rounded-lg border border-grey-200">
        {items.map((r, i) => (
          <li key={r.id ?? i} className="px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <Stars value={r.rating ?? 0} />
              <span className="text-ui font-medium">{r.reviewerName}</span>
              <span className="text-caption text-text-tertiary">{formatRelative(r.createdAt)}</span>
            </div>
            {r.comment ? <p className="mt-1 text-body-sm whitespace-pre-line">{r.comment}</p> : null}
            <ShopReply reply={r.reply} />
          </li>
        ))}
      </ul>
      {total > items.length || page > 0 ? (
        <div className="mt-3 flex items-center justify-between">
          <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            {t('Trước')}
          </Button>
          <Button variant="outline" size="sm" disabled={!reviews.data.total || (page + 1) * 10 >= total} onClick={() => setPage((p) => p + 1)}>
            {t('Sau')}
          </Button>
        </div>
      ) : null}
    </section>
  )
}

/** The cart beside the menu: its lines with + and −, the subtotal, and the way to checkout. */
function CartPanel() {
  const cart = useCart()
  if (!cart.lines.length)
    return (
      <div className="flex flex-col items-center gap-2 rounded-lg border border-grey-200 p-6 text-center">
        <ShoppingBagIcon className="size-6 text-text-tertiary" aria-hidden="true" />
        <p className="text-body-sm text-muted-foreground">{t('Giỏ hàng trống. Bấm + để thêm món.')}</p>
      </div>
    )
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
      <p className="text-ui font-semibold">{t('Giỏ hàng · {v0}', { v0: cart.shop?.name })}</p>
      <ul className="flex flex-col divide-y divide-grey-100">
        {cart.lines.map((l) => (
          <li key={l.key} className="flex items-start gap-2 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-ui">{l.name}</p>
              {l.options.length ? <p className="text-caption text-text-tertiary">{l.options.map((o) => o.name).join(', ')}</p> : null}
              <p className="text-caption tabular-nums">{formatVnd(lineTotal(l))}</p>
            </div>
            <div className="flex items-center">
              <Button variant="ghost" size="icon-xs" aria-label={t('Bớt một {v0}', { v0: l.name })} onClick={() => cart.setQuantity(l.key, l.quantity - 1)}>
                <MinusIcon />
              </Button>
              <span className="w-5 text-center text-ui tabular-nums">{l.quantity}</span>
              <Button variant="ghost" size="icon-xs" aria-label={t('Thêm một {v0}', { v0: l.name })} onClick={() => cart.setQuantity(l.key, l.quantity + 1)}>
                <PlusIcon />
              </Button>
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between border-t border-grey-200 pt-3 text-ui">
        <span className="text-muted-foreground">{t('Tạm tính')}</span>
        <span className="font-semibold tabular-nums">{formatVnd(cart.totals.itemsTotal)}</span>
      </div>
      <Link to={appPath('/cart')} className={buttonClass({ size: 'lg' })}>
        {t('Xem giỏ và đặt món')}
      </Link>
    </div>
  )
}
