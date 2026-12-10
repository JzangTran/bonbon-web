import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'

export type PlatformOverview = components['schemas']['PlatformOverview']
export type PlatformOverviewBucket = components['schemas']['PlatformOverviewBucket']
export type MerchantRevenueRow = components['schemas']['MerchantRevenueRow']
export type UserGrowthReport = components['schemas']['UserGrowthReport']
export type Anomalies = components['schemas']['Anomalies']
export type Anomaly = components['schemas']['Anomaly']
export type DeliveryRunStats = components['schemas']['DeliveryRunStats']
export type StatsGranularity = 'day' | 'week' | 'month'
export type MerchantSort = 'revenue' | 'orders' | 'commission' | 'name'

export const PLATFORM_STATS_KEY = ['admin', 'platform-stats'] as const

type Range = { from: string; to: string }

/** Both ends are Vietnam-time days and inclusive; the server fills every period of the range, empty ones as zero. */
export function usePlatformOverview(range: Range, granularity: StatsGranularity, enabled: boolean) {
  return useQuery({
    queryKey: [...PLATFORM_STATS_KEY, 'overview', range, granularity],
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stats/overview', { params: { query: { ...range, granularity } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useRevenueByMerchant(range: Range, sort: MerchantSort, q: string, page: number, size: number, enabled: boolean) {
  return useQuery({
    queryKey: [...PLATFORM_STATS_KEY, 'by-merchant', range, sort, q, page, size],
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stats/revenue-by-merchant', {
        params: { query: { ...range, sort, q: q.trim() || undefined, page, size } },
      })
      if (error || !data) throw error
      return data
    },
  })
}

export function useUserGrowth(range: Range, granularity: StatsGranularity, enabled: boolean) {
  return useQuery({
    queryKey: [...PLATFORM_STATS_KEY, 'user-growth', range, granularity],
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stats/user-growth', { params: { query: { ...range, granularity } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** What left its usual range over the last full week (insight). Fails with ANOMALIES_UNAVAILABLE when the analysis service is off. */
export function useAnomalies(enabled: boolean) {
  return useQuery({
    queryKey: [...PLATFORM_STATS_KEY, 'anomalies'],
    enabled,
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stats/anomalies')
      if (error || !data) throw error
      return data
    },
  })
}

/** Run-delivered orders against lone ones across every shop over the range. */
export function usePlatformDeliveryRuns(range: Range, enabled: boolean) {
  return useQuery({
    queryKey: [...PLATFORM_STATS_KEY, 'delivery-runs', range],
    placeholderData: keepPreviousData,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stats/delivery-runs', { params: { query: range } })
      if (error || !data) throw error
      return data
    },
  })
}
