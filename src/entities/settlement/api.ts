import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFeedback } from '@/shared/ui/feedback'
import { api, type components } from '@/shared/api'
import type { ListFilters } from '@/shared/api'
import { t } from '@/shared/i18n'

export type CommissionRates = components['schemas']['CommissionRates']
export type CategoryCommissionRate = components['schemas']['CategoryCommissionRate']
export type SettlementOverview = components['schemas']['SettlementOverview']
export type SettlementShopRow = components['schemas']['SettlementShopRow']
export type SettlementStatement = components['schemas']['SettlementStatement']
export type LedgerEntry = components['schemas']['LedgerEntry']

export const COMMISSION_KEY = ['admin', 'commission'] as const
export const SETTLEMENT_KEY = ['admin', 'settlement'] as const

export function useCommissionRates(enabled: boolean) {
  return useQuery({
    queryKey: [...COMMISSION_KEY, 'rates'],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/commission-rates')
      if (error || !data) throw error
      return data
    },
  })
}

export function useCommissionHistory(page: number, enabled: boolean, size = 25) {
  return useQuery({
    queryKey: [...COMMISSION_KEY, 'history', page, size],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/commission-rates/history', { params: { query: { page, size } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Set the global default, or a category's own rate; {@code null} for a category lets it inherit again. */
export function useSetCommissionRate() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ categoryId, rate }: { categoryId: string | null; rate: number | null }) => {
      const result =
        categoryId === null
          ? await api.PUT('/api/admin/settings/commission-rate', { body: { ratePercent: rate ?? 0 } })
          : rate === null
            ? await api.DELETE('/api/admin/categories/{id}/commission-rate', { params: { path: { id: categoryId } } })
            : await api.PUT('/api/admin/categories/{id}/commission-rate', { params: { path: { id: categoryId } }, body: { ratePercent: rate } })
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: () => {
      feedback.success(t('Đã lưu tỷ lệ hoa hồng. Đơn đặt từ bây giờ dùng tỷ lệ mới; đơn cũ giữ tỷ lệ lúc đặt.'))
      void queryClient.invalidateQueries({ queryKey: COMMISSION_KEY })
    },
    onError: (error) => feedback.error(error),
  })
}

export type ShopFilter = 'ALL' | 'OWED_TO_SHOP' | 'OWED_BY_SHOP'

/** The optional filters of the list (see the endpoint's documentation). */
export type SettlementFilters = ListFilters<'/api/admin/settlement/overview', 'status'>

export function useSettlementOverview(filter: ShopFilter, page: number, enabled: boolean, size = 25, filters: SettlementFilters = {}) {
  return useQuery({
    queryKey: [...SETTLEMENT_KEY, 'overview', filter, page, size, filters],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/settlement/overview', {
        params: { query: { page, size, ...filters, ...(filter === 'ALL' ? {} : { status: filter }) } },
      })
      if (error || !data) throw error
      return data
    },
  })
}

export function useSettlementVendor(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...SETTLEMENT_KEY, 'vendor', id],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/settlement/vendors/{id}', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useVendorLedger(id: string, type: string | null, page: number, enabled: boolean, size = 25) {
  return useQuery({
    queryKey: [...SETTLEMENT_KEY, 'ledger', id, type, page, size],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/settlement/vendors/{id}/ledger', {
        params: { path: { id }, query: { page, size, ...(type ? { type } : {}) } },
      })
      if (error || !data) throw error
      return data
    },
  })
}

export type Granularity = 'day' | 'week' | 'month'

export function useVendorStatement(id: string, granularity: Granularity, enabled: boolean) {
  return useQuery({
    queryKey: [...SETTLEMENT_KEY, 'statement', id, granularity],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/settlement/vendors/{id}/statement', { params: { path: { id }, query: { granularity } } })
      if (error || !data) throw error
      return data
    },
  })
}

export type RecordInput = { type: 'PAYOUT' | 'COLLECTION' | 'ADJUSTMENT'; amount: number; reference?: string; note?: string }

/** Records money moved outside the system. The key is made once per dialog, so a double click is the same request. */
export function useRecordEntry(vendorId: string) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ input, key }: { input: RecordInput; key: string }) => {
      const { data, error } = await api.POST('/api/admin/settlement/vendors/{id}/entries', {
        params: { path: { id: vendorId }, header: { 'Idempotency-Key': key } },
        body: input,
      })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã ghi vào sổ. Số dư của quán cập nhật ngay; dòng mới nằm đầu lịch sử.'))
      void queryClient.invalidateQueries({ queryKey: SETTLEMENT_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: SETTLEMENT_KEY })
    },
  })
}
