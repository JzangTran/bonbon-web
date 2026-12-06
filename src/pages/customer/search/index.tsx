import { SearchIcon } from 'lucide-react'
import { useSearchParams } from 'react-router'
import { useDeliveryPoint } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { useShopSearch } from '@/entities/storefront'
import { problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { ShopCard } from '@/widgets/shop-card'

/** Shops that deliver to the chosen place whose name or dishes match what the customer typed. */
export function CustomerSearchPage() {
  const { session } = useSession()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const point = useDeliveryPoint(session?.role === 'CUSTOMER')
  const search = useShopSearch(point.position, q)
  const shops = search.data?.items ?? []

  return (
    <div className="flex flex-col gap-5">
      <form
        role="search"
        className="relative max-w-xl"
        onSubmit={(e) => {
          e.preventDefault()
          const value = new FormData(e.currentTarget).get('q')?.toString().trim() ?? ''
          setParams(value ? { q: value } : {}, { replace: true })
        }}
      >
        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-tertiary" aria-hidden="true" />
        <Input key={q} name="q" defaultValue={q} autoFocus placeholder={t('Tìm quán hoặc món')} aria-label={t('Tìm quán hoặc món')} className="h-11 pl-9" />
      </form>
      {point.missing ? <p className="text-body text-muted-foreground">{t('Chọn nơi giao ở thanh trên cùng để tìm các quán giao tới bạn.')}</p> : null}
      {q.trim().length > 0 && q.trim().length < 2 ? <p className="text-body-sm text-muted-foreground">{t('Gõ ít nhất 2 ký tự.')}</p> : null}
      {search.isError ? <p className="text-body-sm text-destructive">{problemMessage(search.error)}</p> : null}
      {search.isSuccess ? (
        <h1 className="text-title-3 font-semibold">
          {shops.length ? t('{v0} quán cho “{v1}”', { v0: search.data.total ?? shops.length, v1: q.trim() }) : t('Không có quán nào cho “{v0}” trong khu của bạn', { v0: q.trim() })}
        </h1>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {search.isFetching && !search.data
          ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)
          : shops.map((shop) => (
              <ShopCard
                key={shop.id}
                card={{
                  shop: {
                    id: shop.id!,
                    name: shop.name ?? '',
                    logoUrl: shop.logoUrl,
                    open: shop.open,
                    distanceKm: shop.distanceKm,
                    ratingAverage: shop.ratingAverage,
                    ratingCount: shop.ratingCount,
                    deliveryFee: shop.deliveryFee,
                    deliveryRadiusKm: shop.deliveryRadiusKm,
                  },
                  dishes: [],
                }}
              />
            ))}
      </div>
    </div>
  )
}
