import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFeedback } from '@/shared/ui/feedback'
import { api, type components } from '@/shared/api'
import type { ListFilters } from '@/shared/api'
import { t } from '@/shared/i18n'

export type Review = components['schemas']['Review']
export type ReviewPage = components['schemas']['ReviewPage']

export const REVIEWS_KEY = ['reviews'] as const

/** The shop's own reviews, newest first; {@code unreplied} keeps the ones still waiting for an answer. */
export function useSellerReviews(unreplied: boolean, page: number, size = 25, enabled = true) {
  return useQuery({
    queryKey: [...REVIEWS_KEY, 'seller', unreplied, page, size],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/reviews', { params: { query: { unreplied, page, size } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Write, rewrite or remove the shop's reply (rewrite and remove only within 24 hours of posting). */
export function useReplyActions() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: [...REVIEWS_KEY, 'seller'] })
  const onError = (error: unknown) => {
    feedback.error(error)
    // The window may have closed or a moderator hidden it meanwhile: show what it really is now.
    void refresh()
  }
  const save = useMutation({
    mutationFn: async ({ reviewId, text, existing }: { reviewId: string; text: string; existing: boolean }) => {
      const path = { params: { path: { id: reviewId } }, body: { text: text.trim() } }
      const result = existing ? await api.PUT('/api/merchant/reviews/{id}/response', path) : await api.POST('/api/merchant/reviews/{id}/response', path)
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: (_data, vars) => {
      feedback.success(vars.existing ? t('Đã cập nhật phản hồi. Khách thấy câu trả lời mới dưới đánh giá của họ.') : t('Đã gửi phản hồi. Câu trả lời hiện dưới đánh giá, và khách nhận thông báo.'))
      void refresh()
    },
    onError,
  })
  const remove = useMutation({
    mutationFn: async (reviewId: string) => {
      const { error } = await api.DELETE('/api/merchant/reviews/{id}/response', { params: { path: { id: reviewId } } })
      if (error) throw error
    },
    onSuccess: () => {
      feedback.success(t('Đã xoá phản hồi. Khách chỉ còn thấy đánh giá của mình, không còn câu trả lời của quán.'))
      void refresh()
    },
    onError,
  })
  return { save, remove }
}

export type ModerationFilter = { vendorId?: string; hidden?: boolean; maxRating?: number; page: number; size?: number }

/** Every review, hidden ones included, for the moderator. */
/** The optional filters of the list (see the endpoint's documentation). */
export type AdminReviewFilters = ListFilters<'/api/reviews', 'vendorId' | 'hidden' | 'maxRating'>

export function useAdminReviews(filter: ModerationFilter, enabled: boolean, filters: AdminReviewFilters = {}) {
  return useQuery({
    queryKey: [...REVIEWS_KEY, 'admin', filter, filters],
    enabled,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reviews', {
        params: {
          query: {
            page: filter.page,
            size: filter.size ?? 25,
            ...(filter.vendorId ? { vendorId: filter.vendorId } : {}),
            ...(filter.hidden !== undefined ? { hidden: filter.hidden } : {}),
            ...(filter.maxRating ? { maxRating: filter.maxRating } : {}),
            ...filters,
          },
        },
      })
      if (error || !data) throw error
      return data
    },
  })
}

export type ModerationTarget = { kind: 'review' | 'reply'; id: string }

/** Hide (with a reason) or restore a review or a shop's reply; nothing is deleted. */
export function useModerationActions() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: [...REVIEWS_KEY, 'admin'] })
  const hide = useMutation({
    mutationFn: async ({ target, reason }: { target: ModerationTarget; reason: string }) => {
      const body = { reason: reason.trim() }
      const result =
        target.kind === 'review'
          ? await api.POST('/api/reviews/{id}/hide', { params: { path: { id: target.id } }, body })
          : await api.POST('/api/review-responses/{id}/hide', { params: { path: { id: target.id } }, body })
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: () => {
      feedback.success(t('Đã ẩn đánh giá. Khách khác không còn thấy đánh giá này; bạn khôi phục được bất cứ lúc nào.'))
      void refresh()
    },
    onError: (error) => {
      feedback.error(error)
      void refresh()
    },
  })
  const unhide = useMutation({
    mutationFn: async (target: ModerationTarget) => {
      const result =
        target.kind === 'review'
          ? await api.POST('/api/reviews/{id}/unhide', { params: { path: { id: target.id } } })
          : await api.POST('/api/review-responses/{id}/unhide', { params: { path: { id: target.id } } })
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: () => {
      feedback.success(t('Đã khôi phục đánh giá. Đánh giá hiện lại trên trang quán.'))
      void refresh()
    },
    onError: (error) => {
      feedback.error(error)
      void refresh()
    },
  })
  return { hide, unhide }
}

/** A shop's public reviews (newest first, with the shop's reply), for customers; no sign-in needed. */
export function useShopReviews(vendorId: string | undefined, page = 0, size = 10) {
  return useQuery({
    queryKey: [...REVIEWS_KEY, 'shop', vendorId, page, size],
    enabled: !!vendorId,
    placeholderData: keepPreviousData,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/vendors/{id}/reviews', { params: { path: { id: vendorId! }, query: { page, size } } })
      if (error || !data) throw error
      return data
    },
  })
}
