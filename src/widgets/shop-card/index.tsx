import { StarIcon, StoreIcon } from 'lucide-react'
import { Link } from 'react-router'
import { formatDistance, type FeedCard } from '@/entities/storefront'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'

/**
 * A shop in a list (home, search, favourites): logo, name, rating, distance and fee on one line, then a strip of its dishes on sale
 * now with their prices. A closed shop is shown greyed with "Đang đóng cửa".
 */
export function ShopCard({ card }: { card: FeedCard }) {
  const { shop, dishes } = card
  const closed = shop.open === false
  const facts = [
    shop.ratingAverage ? null : t('Chưa có đánh giá'),
    formatDistance(shop.distanceKm),
    shop.deliveryFee ? t('Phí giao {v0}', { v0: formatVnd(shop.deliveryFee) }) : t('Miễn phí giao'),
  ].filter(Boolean)
  return (
    <Link
      to={appPath(`/shops/${shop.id}`)}
      className="group flex flex-col gap-3 rounded-lg border border-grey-200 bg-card p-3 outline-none transition-shadow hover:shadow-float focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex items-center gap-3">
        <span className={cn('flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-md bg-grey-100', closed && 'opacity-60')}>
          {shop.logoUrl ? <img src={shop.logoUrl} alt="" className="size-full object-cover" loading="lazy" /> : <StoreIcon className="size-5 text-text-tertiary" aria-hidden="true" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-semibold text-ink group-hover:underline">{shop.name}</span>
          <span className="flex flex-wrap items-center gap-x-1.5 text-caption text-text-tertiary">
            {shop.ratingAverage ? (
              <span className="inline-flex items-center gap-0.5 text-ink">
                <StarIcon className="size-3 fill-current text-warning-fg" aria-hidden="true" />
                {shop.ratingAverage.toLocaleString('vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
                <span className="text-text-tertiary">({shop.ratingCount})</span>
              </span>
            ) : null}
            {facts.map((f, i) => (
              <span key={i}>
                {i > 0 || shop.ratingAverage ? '· ' : ''}
                {f}
              </span>
            ))}
          </span>
        </span>
        {closed ? <span className="shrink-0 rounded-md bg-grey-100 px-1.5 py-0.5 text-caption text-text-secondary">{t('Đang đóng cửa')}</span> : null}
      </div>
      {dishes.length ? (
        <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none]">
          {dishes.slice(0, 6).map((d) => (
            <span key={d.id} className="flex w-28 shrink-0 flex-col gap-1">
              <span className="relative aspect-[4/3] overflow-hidden rounded-md bg-grey-100">
                {d.photoUrl ? <img src={d.photoUrl} alt="" className="size-full object-cover" loading="lazy" /> : null}
                {d.discountPercent ? (
                  <span className="absolute top-1 left-1 rounded-sm bg-danger-subtle px-1 text-[11px] font-medium text-danger-fg">−{d.discountPercent}%</span>
                ) : null}
              </span>
              <span className="truncate text-caption text-ink">{d.name}</span>
              <span className="text-caption tabular-nums">
                {formatVnd(d.price)}
                {d.originalPrice && d.originalPrice > d.price ? <span className="ml-1 text-text-tertiary line-through">{formatVnd(d.originalPrice)}</span> : null}
              </span>
            </span>
          ))}
        </div>
      ) : null}
    </Link>
  )
}
