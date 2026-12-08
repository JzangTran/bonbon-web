import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api, type components } from '@/shared/api'

export type AssistantTurn = components['schemas']['AssistantTurn']
export type AssistantReply = components['schemas']['AssistantChatReply']
export type AssistantSuggestion = components['schemas']['AssistantSuggestion']
export type AssistantLink = components['schemas']['AssistantLink']
export type AssistantUsage = components['schemas']['AssistantUsage']
export type AssistantSavedAnswer = components['schemas']['AssistantSavedAnswer']

/** The server keeps no conversation: every question sends the last 12 lines again, with the delivery point. */
export const ASSISTANT_MAX_TURNS = 12

export function useAskAssistant() {
  return useMutation({
    mutationFn: async (body: { messages: AssistantTurn[]; lat: number; lng: number }) => {
      const { data, error } = await api.POST('/api/assistant/chat', { body })
      if (error || !data) throw error
      return data
    },
  })
}

const ASSISTANT_ADMIN_KEY = ['assistant-admin'] as const

/** What customers asked over the last {@code days} days (administrators with platform-stats:read). */
export function useAssistantUsage(days: number, enabled: boolean) {
  return useQuery({
    queryKey: [...ASSISTANT_ADMIN_KEY, 'usage', days],
    enabled,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/assistant/usage', { params: { query: { days } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useSavedAnswers(enabled: boolean) {
  return useQuery({
    queryKey: [...ASSISTANT_ADMIN_KEY, 'saved'],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/assistant/saved-answers')
      if (error || !data) throw error
      return data
    },
  })
}

export function useSaveAnswer() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (body: { question: string; answer: string }) => {
      const { data, error } = await api.PUT('/api/assistant/saved-answers', { body })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ASSISTANT_ADMIN_KEY }),
  })
}

export function useDeleteSavedAnswer() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.DELETE('/api/assistant/saved-answers/{id}', { params: { path: { id } } })
      if (error) throw error
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ASSISTANT_ADMIN_KEY }),
  })
}
