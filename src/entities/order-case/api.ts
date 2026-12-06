import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFeedback } from '@/shared/ui/feedback'
import { api, type components } from '@/shared/api'
import type { ListFilters } from '@/shared/api'
import { t } from '@/shared/i18n'

export type OrderCase = components['schemas']['OrderCase']
export type OrderCaseLine = components['schemas']['OrderCaseLine']
export type ShopCaseSummary = components['schemas']['OrderCaseSummary']
export type AdminCaseSummary = components['schemas']['AdminOrderCaseSummary']
export type AdminCaseDetail = components['schemas']['AdminOrderCase']
export type CaseHistory = components['schemas']['OrderCaseHistory']
export type CaseStatus = 'AWAITING_SHOP' | 'AWAITING_CUSTOMER' | 'OPEN' | 'UPHELD' | 'DISMISSED'

export const CASES_KEY = ['order-cases'] as const

// --- the administrators' queue

/** The optional filters of the list (see the endpoint's documentation). */
export type AdminCaseFilters = ListFilters<'/api/admin/order-cases', 'status'>

export function useAdminCases(status: CaseStatus, page: number, enabled: boolean, size = 25, filters: AdminCaseFilters = {}) {
  return useQuery({
    queryKey: [...CASES_KEY, 'admin', status, page, size, filters],
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/order-cases', { params: { query: { status, page, size, ...filters } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useAdminCase(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...CASES_KEY, 'admin', 'detail', id],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/order-cases/{id}', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Upheld (all of it, or only the listed lines) or dismissed, with a reason both sides see. */
export function useDecideCase() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { id: string; outcome: 'UPHELD' | 'DISMISSED'; reason: string; lines?: { orderItemId: string; quantity: number }[]; noShowOutcome?: 'CUSTOMER_AT_FAULT' | 'CUSTOMER_RECEIVED' | 'SHOP_NEVER_CAME' }) => {
      const { data, error } = await api.POST('/api/admin/order-cases/{id}/decide', {
        params: { path: { id: input.id } },
        body: {
          outcome: input.outcome,
          reason: input.reason.trim(),
          ...(input.lines && input.lines.length > 0 ? { lines: input.lines } : {}),
          ...(input.noShowOutcome ? { noShowOutcome: input.noShowOutcome } : {}),
        },
      })
      if (error || !data) throw error
      return data
    },
    onSuccess: (_, input) => {
      feedback.success(input.outcome === 'UPHELD' ? t('Đã chấp nhận khiếu nại. Khách sẽ được hoàn tiền và nhận thông báo.') : t('Đã bác bỏ khiếu nại. Khách và quán nhận thông báo kèm lý do.'))
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
  })
}

export function useReopenCase() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data, error } = await api.POST('/api/admin/order-cases/{id}/reopen', { params: { path: { id } }, body: { reason: reason.trim() } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã mở lại khiếu nại. Khiếu nại quay về danh sách chờ quyết định.'))
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
    onError: (error) => feedback.error(error),
  })
}

// --- the shop's side

export function useShopCases(status: CaseStatus | null, page: number, size = 25, enabled = true) {
  return useQuery({
    queryKey: [...CASES_KEY, 'shop', status, page, size],
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/order-cases', { params: { query: { page, size, ...(status ? { status } : {}) } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useShopCase(id: string) {
  return useQuery({
    queryKey: [...CASES_KEY, 'shop', 'detail', id],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/order-cases/{id}', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useAcceptCase() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await api.POST('/api/merchant/order-cases/{id}/accept', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã chấp nhận khiếu nại. Khách được hoàn tiền và nhận thông báo; số tiền được trừ vào số dư của quán.'))
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
  })
}

export function useDisputeCase() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note: string }) => {
      const { data, error } = await api.POST('/api/merchant/order-cases/{id}/dispute', { params: { path: { id } }, body: { note: note.trim() } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã chuyển khiếu nại cho quản trị viên. Bạn nhận thông báo khi có quyết định; không cần làm gì thêm lúc này.'))
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: CASES_KEY })
    },
  })
}
