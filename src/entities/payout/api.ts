import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'
import { t } from '@/shared/i18n'
import { EARNINGS_KEY } from '@/entities/earnings'
import { useFeedback } from '@/shared/ui/feedback'

export type PayoutSettings = components['schemas']['PayoutSettings']
export type PayoutRequest = components['schemas']['PayoutRequest']
export type PayoutQueueRow = components['schemas']['PayoutQueueRow']
export type PayoutMode = 'ON_REQUEST' | 'DAILY' | 'WEEKLY'

export const PAYOUTS_KEY = ['merchant', 'payouts'] as const
export const PAYOUT_QUEUE_KEY = ['admin', 'payout-queue'] as const

/** How the shop gets its money: on request, or bonbon asks for it every day or week. */
export function usePayoutSettings() {
  return useQuery({
    queryKey: [...PAYOUTS_KEY, 'settings'],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/earnings/payout-settings')
      if (error || !data) throw error
      return data
    },
  })
}

export function useSetPayoutMode() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (mode: PayoutMode) => {
      const { data, error } = await api.PUT('/api/merchant/earnings/payout-settings', { body: { mode } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã đổi cách nhận tiền.'))
      void queryClient.invalidateQueries({ queryKey: PAYOUTS_KEY })
    },
    onError: (error) => feedback.error(error),
  })
}

export function useMyPayouts() {
  return useQuery({
    queryKey: [...PAYOUTS_KEY, 'list'],
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/earnings/payout-requests', { params: { query: { page: 0, size: 10 } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Asks bonbon to transfer {@code amount} (everything payable when omitted). */
export function useRequestPayout() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (amount?: number) => {
      const { data, error } = await api.POST('/api/merchant/earnings/payout-requests', { body: amount ? { amount } : {} })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã gửi yêu cầu rút tiền. bonbon sẽ chuyển khoản vào tài khoản của quán.'))
      void queryClient.invalidateQueries({ queryKey: PAYOUTS_KEY })
      void queryClient.invalidateQueries({ queryKey: EARNINGS_KEY })
    },
    onError: (error) => feedback.error(error),
  })
}

export function useCancelPayout() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.DELETE('/api/merchant/earnings/payout-requests/{id}', { params: { path: { id } } })
      if (error) throw error
    },
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: PAYOUTS_KEY }),
    onError: (error) => feedback.error(error),
  })
}

/** Admin: the requests waiting for a transfer (REQUESTED), or PAID / CANCELLED / ALL. */
export function usePayoutQueue(status: 'REQUESTED' | 'PAID' | 'CANCELLED' | 'ALL', page: number, size: number, enabled: boolean) {
  return useQuery({
    queryKey: [...PAYOUT_QUEUE_KEY, status, page, size],
    enabled,
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/settlement/payout-requests', { params: { query: { status, page, size } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** The admin sent the transfer and enters the bank reference. */
export function usePayPayout() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, bankReference }: { id: string; bankReference: string }) => {
      const { data, error } = await api.POST('/api/settlement/payout-requests/{id}/pay', { params: { path: { id } }, body: { bankReference: bankReference.trim() } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã ghi nhận chuyển khoản. Sổ cái của quán đã ghi khoản chi trả.'))
      void queryClient.invalidateQueries({ queryKey: PAYOUT_QUEUE_KEY })
    },
    onError: (error) => {
      feedback.error(error)
      void queryClient.invalidateQueries({ queryKey: PAYOUT_QUEUE_KEY })
    },
  })
}
