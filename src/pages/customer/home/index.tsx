import { useState } from 'react'
import { MapPinIcon } from 'lucide-react'
import { useDeliveryPoint } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { NO_FILTERS, useDisplayCategories, useHomeFeed, type FeedFilters } from '@/entities/storefront'
import { ChoosePlaceDialog } from '@/features/delivery-place'
import { problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { ShopCard } from '@/widgets/shop-card'

const TOGGLES: { key: 'highlyRated' | 'promotions' | 'nearby'; label: string }[] = [
  { key: 'nearby', label: t('Gần tôi') },
  { key: 'highlyRated', label: t('Đánh giá cao') },
  { key: 'promotions', label: t('Đang giảm giá') },
]

/**
 * The customer's start page on the web: where the food goes, a strip of cuisines, a few filters, then the shops that deliver there
 * (nearest first), each with its dishes on sale now; ten more at a time.
 */
export function CustomerHomePage() {
  const { session } = useSession()
  const point = useDeliveryPoint(session?.role === 'CUSTOMER')
  const [filters, setFilters] = useState<FeedFilters>(NO_FILTERS)
  const [choosing, setChoosing] = useState(false)
  const categories = useDisplayCategories()
  const feed = useHomeFeed(point.position, filters)
  const cards = feed.data?.pages.flatMap((p) => p.items) ?? []
  const first = feed.data?.pages[0]

  return (
    <div className="flex flex-col gap-5">
      {!point.position && !point.loading ? (
        <section className="flex flex-col items-start gap-3 rounded-lg border border-grey-200 bg-grey-50 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-title-3 font-semibold">{t('Bạn muốn giao món tới đâu?')}</h1>
            <p className="text-body-sm text-muted-foreground">{t('Chọn địa chỉ để xem các quán giao được tới bạn và phí giao.')}</p>
          </div>
          <Button onClick={() => setChoosing(true)}>
            <MapPinIcon />
            {t('Chọn địa chỉ giao')}
          </Button>
        </section>
      ) : null}

      {categories.data?.length ? (
        <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-1 sm:-mx-6 sm:px-6 [scrollbar-width:none]">
          {categories.data.map((c) => {
            const on = filters.cuisine === c.id
            return (
              <button
                key={c.id}
                type="button"
                aria-pressed={on}
                onClick={() => setFilters((f) => ({ ...f, cuisine: on ? null : c.id }))}
                className="flex w-20 shrink-0 flex-col items-center gap-1.5 outline-none"
              >
                <span className={cn('size-16 overflow-hidden rounded-full bg-grey-100 ring-offset-2 transition', on && 'ring-2 ring-ink')}>
                  {c.imageUrl ? <img src={c.imageUrl} alt="" className="size-full object-cover" loading="lazy" /> : null}
                </span>
                <span className={cn('line-clamp-2 text-center text-caption', on ? 'font-medium text-ink' : 'text-text-secondary')}>{c.name}</span>
              </button>
            )
          })}
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        {TOGGLES.filter((x) => x.key !== 'nearby' || point.position).map((x) => (
          <FilterChip key={x.key} on={filters[x.key]} onClick={() => setFilters((f) => ({ ...f, [x.key]: !f[x.key] }))}>
            {x.label}
          </FilterChip>
        ))}
        <FilterChip on={filters.sort === 'RATING'} onClick={() => setFilters((f) => ({ ...f, sort: f.sort === 'RATING' ? 'RECOMMENDED' : 'RATING' }))}>
          {t('Xếp theo đánh giá')}
        </FilterChip>
        {first ? <span className="ml-auto text-caption text-text-tertiary">{t('{v0} quán', { v0: first.total })}</span> : null}
      </div>

      {first?.outOfArea ? (
        <p className="rounded-md bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg">
          {t('Chưa có quán nào giao tới địa chỉ này. Dưới đây là các quán gần nhất; bạn vẫn xem được thực đơn.')}
        </p>
      ) : null}
      {feed.isError ? <p className="text-body-sm text-destructive">{problemMessage(feed.error)}</p> : null}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {feed.isPending
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-52 rounded-lg" />)
          : cards.map((card) => <ShopCard key={card.shop.id} card={card} />)}
      </div>
      {feed.isSuccess && cards.length === 0 ? (
        <p className="py-10 text-center text-body text-muted-foreground">{t('Không có quán nào khớp với bộ lọc. Thử bỏ bớt bộ lọc.')}</p>
      ) : null}
      {feed.hasNextPage ? (
        <Button variant="outline" className="self-center" disabled={feed.isFetchingNextPage} onClick={() => void feed.fetchNextPage()}>
          {feed.isFetchingNextPage ? t('Đang tải…') : t('Xem thêm quán')}
        </Button>
      ) : null}
      <ChoosePlaceDialog open={choosing} onOpenChange={setChoosing} />
    </div>
  )
}

function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cn(
        'h-8 rounded-full border px-3 text-ui outline-none focus-visible:ring-2 focus-visible:ring-ring',
        on ? 'border-ink bg-ink text-white' : 'border-grey-200 bg-card text-ink hover:bg-grey-50',
      )}
    >
      {children}
    </button>
  )
}
