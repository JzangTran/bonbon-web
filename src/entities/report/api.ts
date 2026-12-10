import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useFeedback } from '@/shared/ui/feedback'
import { api, type components } from '@/shared/api'
import type { ListFilters } from '@/shared/api'
import { t } from '@/shared/i18n'

export type ReportRow = components['schemas']['ReportRow']
export type ReportDetail = components['schemas']['ReportDetail']
export type ModerationTerm = components['schemas']['ModerationTerm']
export type ReportStatus = 'OPEN' | 'ACTIONED' | 'DISMISSED'

export const REPORTS_KEY = ['admin', 'reports'] as const
const TERMS_KEY = ['admin', 'moderation-terms'] as const

export const TARGET_LABEL: Record<string, string> = {
  SHOP: t('Cửa hàng'),
  MESSAGE: t('Tin nhắn'),
  REVIEW: t('Đánh giá'),
  REVIEW_RESPONSE: t('Phản hồi của quán'),
}

export const REASON_LABEL: Record<string, string> = {
  SPAM: t('Tin rác, quảng cáo'),
  OFFENSIVE: t('Xúc phạm, quấy rối'),
  SCAM_OR_FRAUD: t('Lừa đảo'),
  INAPPROPRIATE_IMAGE: t('Hình ảnh không phù hợp'),
  FALSE_INFORMATION: t('Thông tin sai sự thật'),
  OTHER: t('Lý do khác'),
}

export const DECISION_LABEL: Record<string, string> = {
  NO_VIOLATION: t('Không vi phạm'),
  DUPLICATE: t('Trùng báo cáo'),
  CONTENT_HIDDEN: t('Đã gỡ hoặc ẩn nội dung'),
  MESSAGING_RESTRICTED: t('Đã hạn chế nhắn tin'),
  ESCALATED: t('Đã chuyển xử lý'),
}

export const ACTION_LABEL: Record<string, { label: string; hint: string }> = {
  DISMISS: { label: t('Không vi phạm'), hint: t('Giữ nguyên nội dung; người báo cáo được báo không có vi phạm.') },
  DUPLICATE: { label: t('Trùng báo cáo'), hint: t('Đã xử lý ở báo cáo khác.') },
  HIDE: { label: t('Gỡ hoặc ẩn nội dung'), hint: t('Tin nhắn hiện là đã bị gỡ; đánh giá hoặc phản hồi bị ẩn và điểm của quán được tính lại.') },
  RESTRICT: { label: t('Gỡ tin và hạn chế nhắn tin'), hint: t('Người gửi không nhắn được trong số ngày bạn chọn.') },
  ESCALATE: { label: t('Chuyển xử lý'), hint: t('Ghi nhận để xem xét điểm phạt hoặc đình chỉ; báo cáo không tự đình chỉ quán.') },
}

/** The moderation queue (review-reports.md): open reports first, contested ones on top, oldest first. */
/** The optional filters of the list (see the endpoint's documentation). */
export type ReportFilters = ListFilters<'/api/reports', 'status' | 'targetType'>

export function useReports(status: ReportStatus, targetType: string | undefined, page: number, enabled: boolean, size = 20, filters: ReportFilters = {}) {
  return useQuery({
    queryKey: [...REPORTS_KEY, status, targetType, page, size, filters],
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports', { params: { query: { status, targetType, page, size, ...filters } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useReport(id: string | undefined) {
  return useQuery({
    queryKey: [...REPORTS_KEY, 'detail', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/reports/{id}', { params: { path: { id: id ?? '' } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useDecideReport(id: string) {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (body: components['schemas']['ReportDecisionRequest']) => {
      const { data, error } = await api.POST('/api/reports/{id}/decide', { params: { path: { id } }, body })
      if (error || !data) throw error
      return data
    },
    onSuccess: async () => {
      feedback.success(t('Đã ghi quyết định. Người báo cáo và người bị xử lý nhận thông báo; báo cáo chuyển sang Đã xử lý.'))
      await queryClient.invalidateQueries({ queryKey: REPORTS_KEY })
    },
  })
}

/** Words masked as *** in what the other side of a chat reads. */
export function useModerationTerms(enabled: boolean) {
  return useQuery({
    queryKey: TERMS_KEY,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/moderation-terms')
      if (error || !data) throw error
      return data
    },
  })
}

export function useTermActions() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const done = () => void queryClient.invalidateQueries({ queryKey: TERMS_KEY })
  const onError = (error: unknown) => feedback.error(error)
  const add = useMutation({
    mutationFn: async (term: string) => {
      const { data, error } = await api.POST('/api/moderation-terms', { body: { term } })
      if (error || !data) throw error
      return data
    },
    onSuccess: done,
    onError,
  })
  const toggle = useMutation({
    mutationFn: async ({ id, active }: { id: string; active: boolean }) => {
      const { error } = await api.PATCH('/api/moderation-terms/{id}', { params: { path: { id } }, body: { active } })
      if (error) throw error
    },
    onSuccess: done,
    onError,
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.DELETE('/api/moderation-terms/{id}', { params: { path: { id } } })
      if (error) throw error
    },
    onSuccess: done,
    onError,
  })
  return { add, toggle, remove }
}

/** Questions the help-center chatbot could not answer, most asked first. */
export function useUnansweredQuestions(enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'help-chat', 'unanswered'],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/help-center/articles/unanswered-questions', { params: { query: { days: 30, limit: 50 } } })
      if (error || !data) throw error
      return data
    },
  })
}

export type ReportReason = components['schemas']['ReportReason']
const REASONS_KEY = ['admin', 'report-reasons'] as const

/** The reasons people pick when reporting, kept by the admins; "Khác" is always offered last and is not in this list. */
export function useReportReasons(enabled: boolean) {
  return useQuery({
    queryKey: REASONS_KEY,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/report-reasons')
      if (error || !data) throw error
      return data
    },
  })
}

export function useReasonActions() {
  const feedback = useFeedback()
  const queryClient = useQueryClient()
  const done = () => void queryClient.invalidateQueries({ queryKey: REASONS_KEY })
  const onError = (error: unknown) => feedback.error(error)
  const create = useMutation({
    mutationFn: async (body: components['schemas']['ReportReasonCreateRequest']) => {
      const { data, error } = await api.POST('/api/report-reasons', { body })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      feedback.success(t('Đã thêm lý do. Người dùng thấy lý do này ngay khi báo cáo.'))
      done()
    },
    onError,
  })
  const update = useMutation({
    mutationFn: async ({ code, ...body }: components['schemas']['ReportReasonUpdateRequest'] & { code: string }) => {
      const { data, error } = await api.PUT('/api/report-reasons/{code}', { params: { path: { code } }, body })
      if (error || !data) throw error
      return data
    },
    onSuccess: done,
    onError,
  })
  return { create, update }
}
