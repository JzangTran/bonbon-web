import { Link } from 'react-router'
import { useDeliveryPoint } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { useFavoriteShops } from '@/entities/storefront'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { buttonClass } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { ShopCard } from '@/widgets/shop-card'

/** The shops the customer hearted, nearest first when a delivery place is chosen. */
export function CustomerFavoritesPage() {
  const { session } = useSession()
  const point = useDeliveryPoint(session?.role === 'CUSTOMER')
  const favorites = useFavoriteShops(point.position, true)
  const cards = favorites.data ?? []
  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-title-2 font-semibold">{t('Quán yêu thích')}</h1>
      {favorites.isError ? <p className="text-body-sm text-destructive">{problemMessage(favorites.error)}</p> : null}
      {favorites.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl" />)}
        </div>
      ) : null}
      {favorites.isSuccess && cards.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-body text-muted-foreground">{t('Bạn chưa thích quán nào. Bấm hình trái tim ở trang quán để lưu lại.')}</p>
          <Link to={appPath()} className={buttonClass({ variant: 'outline' })}>
            {t('Xem các quán')}
          </Link>
        </div>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => <ShopCard key={card.shop.id} card={card} />)}
      </div>
    </div>
  )
}
