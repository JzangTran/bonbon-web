import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFeedback } from '@/shared/ui/feedback'
import { api, type components } from '@/shared/api'
import type { ListFilters } from '@/shared/api'
import { t } from '@/shared/i18n'

export type RefundRow = components['schemas']['RefundRow']
export type RefundPage = components['schemas']['RefundPage']

export const REFUNDS_KEY = ['admin', 'refunds'] as const

/** The refund queue: the open bank transfers by default, {@code COMPLETED} or {@code ALL} for the month-end sheet. */
/** The optional filters of the list (see the endpoint's documentation). */
export type RefundFilters = ListFilters<'/api/admin/refunds', 'status'>

export function useRefunds(status: 'OPEN' | 'COMPLETED' | 'ALL', page: number, enabled: boolean, size = 25, filters: RefundFilters = {}) {
  return useQuery({
    queryKey: [...REFUNDS_KEY, status, page, size, filters],
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/refunds', {
        params: { query: { page, size, ...filters, ...(status === 'OPEN' ? {} : { status }) } },
      })
      if (error || !data) throw error
      return data
    },
  })
}

/** The admin has transferred the money and enters the bank reference. */
export function useCompleteRefund() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, bankReference }: { id: string; bankReference: string }) => {
      const { data, error } = await api.POST('/api/admin/refunds/{id}/complete', { params: { path: { id } }, body: { bankReference: bankReference.trim() } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã ghi nhận chuyển khoản hoàn tiền. Khách nhận thông báo đã hoàn tiền; yêu cầu chuyển sang Đã xong.'))
      void queryClient.invalidateQueries({ queryKey: REFUNDS_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: REFUNDS_KEY })
    },
  })
}

/** The transfer bounced: the customer is asked for another account. */
export function useFailRefund() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { data, error } = await api.POST('/api/admin/refunds/{id}/fail', { params: { path: { id } }, body: { reason: reason.trim() } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã ghi nhận chuyển khoản thất bại. Khách được báo để nhập tài khoản khác; yêu cầu quay lại hàng chờ khi có tài khoản mới.'))
      void queryClient.invalidateQueries({ queryKey: REFUNDS_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: REFUNDS_KEY })
    },
  })
}
