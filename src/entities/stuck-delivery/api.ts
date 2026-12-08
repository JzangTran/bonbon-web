import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'
import { t } from '@/shared/i18n'
import { useFeedback } from '@/shared/ui/feedback'

export type StuckDelivery = components['schemas']['StuckDelivery']

export const STUCK_DELIVERIES_KEY = ['admin', 'stuck-deliveries'] as const

/** Orders on their way long past their expected time with nothing done about them, longest-waiting first. */
export function useStuckDeliveries(enabled: boolean) {
  return useQuery({
    queryKey: STUCK_DELIVERIES_KEY,
    enabled,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/stuck-deliveries')
      if (error || !data) throw error
      return data
    },
  })
}

/** The administrator cancels a stuck order for the customer: refunded in full, counted against the shop. */
export function useCancelStuckDelivery() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await api.POST('/api/stuck-deliveries/{id}/cancel', { params: { path: { id } }, body: { reason: reason.trim() } })
      if (error) throw error
    },
    onSuccess: () => feedback.success(t('Đã huỷ đơn. Khách và quán nhận thông báo; tiền trả trước được hoàn đủ.')),
    onError: (error) => feedback.error(error),
    onSettled: () => void queryClient.invalidateQueries({ queryKey: STUCK_DELIVERIES_KEY }),
  })
}
