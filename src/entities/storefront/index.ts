import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'
import { formatVnd } from '@/shared/lib/format'
import { t } from '@/shared/i18n'

/** What customers see of the shops: the home feed, a shop's menu and vouchers, favourites. */
export type Shop = components['schemas']['Shop']
export type ShopMenu = components['schemas']['ShopMenu']
export type ShopDish = components['schemas']['Item']
export type ShopVoucher = components['schemas']['Offer']
export type Point = { lat: number; lng: number }

/** A shop card of the home page: the shop and up to 10 dishes on sale now, discounted first. */
export type FeedDish = { id: string; name: string; photoUrl?: string | null; price: number; originalPrice?: number | null; discountPercent: number }
export type FeedShop = {
  id: string
  name: string
  logoUrl?: string | null
  open?: boolean
  distanceKm?: number | null
  ratingAverage?: number | null
  ratingCount?: number
  deliveryFee?: number
  deliveryRadiusKm?: number | null
}
export type FeedCard = { shop: FeedShop; dishes: FeedDish[] }
export type FeedPage = { items: FeedCard[]; page: number; hasMore: boolean; total: number; dealMaxPercent: number; outOfArea?: boolean }
export type DisplayCategory = { id: string; name: string; imageUrl?: string | null }

/** What the customer narrowed the home page to; nothing chosen is the plain list the server recommends. */
export type FeedFilters = { sort: 'RECOMMENDED' | 'RATING'; highlyRated: boolean; promotions: boolean; nearby: boolean; cuisine: string | null }
export const NO_FILTERS: FeedFilters = { sort: 'RECOMMENDED', highlyRated: false, promotions: false, nearby: false, cuisine: null }

export const FEED_KEY = ['home-feed'] as const

/** The home page's shops, 10 at a time. With a delivery point: shops that deliver there, nearest first; without: every shop. */
export function useHomeFeed(position: Point | null, filters: FeedFilters = NO_FILTERS) {
  return useInfiniteQuery({
    queryKey: [...FEED_KEY, position?.lat ?? null, position?.lng ?? null, filters],
    initialPageParam: 0,
    staleTime: 60_000,
    queryFn: async ({ pageParam }) => {
      const { data, error } = await api.GET('/api/feed', {
        params: {
          query: {
            ...(position ? { lat: position.lat, lng: position.lng } : {}),
            ...(filters.cuisine ? { displayCategoryId: [filters.cuisine] } : {}),
            ...(filters.sort !== 'RECOMMENDED' ? { sort: filters.sort } : {}),
            ...(filters.highlyRated ? { highlyRated: true } : {}),
            ...(filters.promotions ? { promotions: true } : {}),
            ...(filters.nearby ? { nearby: true } : {}),
            page: pageParam,
          },
        },
      })
      if (error || !data) throw error
      return data as unknown as FeedPage
    },
    getNextPageParam: (last) => (last.hasMore ? last.page + 1 : undefined),
  })
}

/** The picture strip of the home page, in the administrator's order. */
export function useDisplayCategories() {
  return useQuery({
    queryKey: ['display-categories'],
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/display-categories')
      if (error || !data) throw error
      return data as unknown as DisplayCategory[]
    },
  })
}

/** One shop with its sections and dishes; the position adds the distance. */
export function useShopMenu(id: string, position: Point | null) {
  return useQuery({
    queryKey: ['vendors', id, 'menu', position?.lat, position?.lng],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/vendors/{id}/menu', { params: { path: { id }, query: position ? { lat: position.lat, lng: position.lng } : {} } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Shops matching a text (name or dish), near the point when there is one. */
export function useShopSearch(position: Point | null, q: string) {
  return useQuery({
    queryKey: ['vendors', 'search', position?.lat, position?.lng, q],
    // the server searches the shops that deliver to a place, so there is nothing to ask without one
    enabled: !!position && q.trim().length >= 2,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/vendors', { params: { query: { lat: position!.lat, lng: position!.lng, q: q.trim(), size: 30 } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** The shop's vouchers a customer can use now, soonest ending first. */
export function useShopVouchers(id: string) {
  return useQuery({
    queryKey: ['vendors', id, 'vouchers'],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/vendors/{id}/vouchers', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
  })
}

export const FAVORITES_KEY = ['favorite-shops'] as const

/** The customer's favourite shops, newest first, each with its dishes like on the home page. */
export function useFavoriteShops(position: Point | null, enabled: boolean) {
  return useQuery({
    queryKey: [...FAVORITES_KEY, position?.lat ?? null, position?.lng ?? null],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/account/favorite-shops', { params: { query: position ? { lat: position.lat, lng: position.lng } : {} } })
      if (error || !data) throw error
      return data as unknown as FeedCard[]
    },
  })
}

export function useFavoriteToggle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ shopId, favorite }: { shopId: string; favorite: boolean }) => {
      const path = { params: { path: { vendorId: shopId } } }
      const { error } = favorite ? await api.PUT('/api/account/favorite-shops/{vendorId}', path) : await api.DELETE('/api/account/favorite-shops/{vendorId}', path)
      if (error) throw error
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: FAVORITES_KEY }),
  })
}

/** "0,5 km" */
export function formatDistance(km: number | null | undefined): string | null {
  return km === undefined || km === null ? null : `${km.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} km`
}

/** The delivery fee line: free, or the fee, with the free-delivery threshold when the shop has one. */
export function deliveryText(shop: Pick<Shop, 'deliveryFee' | 'freeDeliveryThreshold'>): string {
  const fee = shop.deliveryFee ? t('Phí giao {v0}', { v0: formatVnd(shop.deliveryFee) }) : t('Miễn phí giao')
  return shop.deliveryFee && shop.freeDeliveryThreshold ? t('{v0} · miễn phí từ {v1}', { v0: fee, v1: formatVnd(shop.freeDeliveryThreshold) }) : fee
}

/** "Giảm 20%" or "Giảm 15.000 ₫". */
export function voucherTitle(v: ShopVoucher): string {
  return v.discountType === 'PERCENT' ? t('Giảm {v0}%', { v0: v.discountValue }) : t('Giảm {v0}', { v0: formatVnd(v.discountValue ?? 0) })
}

/** "Đơn từ 50.000 ₫, giảm tối đa 20.000 ₫". */
export function voucherCondition(v: ShopVoucher): string {
  const parts = [v.minOrderValue ? t('Đơn từ {v0}', { v0: formatVnd(v.minOrderValue) }) : t('Mọi đơn hàng')]
  if (v.maxDiscount) parts.push(t('giảm tối đa {v0}', { v0: formatVnd(v.maxDiscount) }))
  return parts.join(', ')
}
