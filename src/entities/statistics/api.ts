import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'

export type RevenueReport = components['schemas']['RevenueReport']
export type RevenueBucket = components['schemas']['RevenueBucket']
export type BestSellingDish = components['schemas']['BestSellingDish']
export type StatsGranularity = 'day' | 'week' | 'month'

export const STATS_KEY = ['merchant', 'stats'] as const

/** Both ends are Vietnam-time days and inclusive; the server fills every period of the range, empty ones as zero. */
export function useRevenueStats(range: { from: string; to: string }, granularity: StatsGranularity, enabled = true) {
  return useQuery({
    queryKey: [...STATS_KEY, 'revenue', range, granularity],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/stats/revenue', { params: { query: { ...range, granularity } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useBestSellingDishes(range: { from: string; to: string }) {
  return useQuery({
    queryKey: [...STATS_KEY, 'best-selling-dishes', range],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/stats/best-selling-dishes', { params: { query: { ...range, limit: 10 } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Portions sold of each dish week by week (oldest first), keyed by dish id; a dish that sold nothing in the window is absent. */
export function useDishTrends(enabled = true) {
  return useQuery({
    queryKey: [...STATS_KEY, 'dish-trends'],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/stats/dish-trends')
      if (error || !data) throw error
      return { weeks: data.weeks ?? 8, byDish: new Map((data.items ?? []).map((d) => [d.menuItemId!, d.weeklyQuantity ?? []])) }
    },
  })
}
