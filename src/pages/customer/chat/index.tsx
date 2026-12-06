import { useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { SendIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Link, useSearchParams } from 'react-router'
import { CHAT_KEY, MessageList, useConversations, useMarkRead, useThread } from '@/entities/chat'
import { api, problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatRelative } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

/** The customer's messages with shops: the conversations on the left, the open one on the right; `?shop=` opens (or starts) one with that shop. */
export function CustomerChatPage() {
  const [params, setParams] = useSearchParams()
  const shop = params.get('shop')
  const conversations = useConversations(0, false)
  const items = conversations.data?.items ?? []
  const withShop = useQuery({
    queryKey: [...CHAT_KEY, 'with-shop', shop],
    enabled: !!shop,
    retry: false,
    queryFn: async () => {
      const { data, response } = await api.GET('/api/shops/{vendorId}/conversation', { params: { path: { vendorId: shop! } } })
      return response.status === 404 ? null : (data ?? null)
    },
  })
  const selected = params.get('c') ?? (shop ? (withShop.data?.id ?? null) : null)
  const current = items.find((c) => c.id === selected)
  const starting = !!shop && !selected && withShop.isSuccess

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-title-2 font-semibold">{t('Tin nhắn')}</h1>
      <div className="grid min-h-[28rem] gap-4 md:grid-cols-[18rem_1fr]">
        <ul className="flex flex-col gap-1 md:max-h-[34rem] md:overflow-y-auto">
          {conversations.isPending ? <Skeleton className="h-16 rounded-lg" /> : null}
          {conversations.isSuccess && items.length === 0 ? <li className="py-4 text-body-sm text-muted-foreground">{t('Bạn chưa nhắn tin với quán nào. Mở một quán và bấm “Nhắn tin”.')}</li> : null}
          {items.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => setParams({ c: c.id! })}
                className={cn('flex w-full flex-col items-start gap-0.5 rounded-lg border p-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', c.id === selected ? 'border-ink' : 'border-grey-200 hover:bg-grey-50')}
              >
                <span className={cn('text-ui', c.unread ? 'font-semibold' : 'font-medium')}>{c.shopName}</span>
                <span className="w-full truncate text-caption text-text-tertiary">{c.lastMessage?.text || (c.lastMessage?.hasImage ? t('[Hình ảnh]') : '')}</span>
                {c.lastMessage?.sentAt ? <span className="text-caption text-text-tertiary">{formatRelative(c.lastMessage.sentAt)}</span> : null}
              </button>
            </li>
          ))}
        </ul>
        <section className="flex min-h-0 flex-col rounded-lg border border-grey-200">
          {selected ? (
            <Thread key={selected} id={selected} title={current?.shopName ?? withShop.data?.shopName} blocked={!!(current?.blockedByMe || current?.blockedByOther)} />
          ) : starting ? (
            <Thread key={`new-${shop}`} vendorId={shop!} onStarted={(id) => setParams({ c: id })} />
          ) : (
            <p className="m-auto p-6 text-body-sm text-muted-foreground">{t('Chọn một cuộc trò chuyện.')}</p>
          )}
        </section>
      </div>
    </div>
  )
}

function Thread({ id, vendorId, title, blocked = false, onStarted }: { id?: string; vendorId?: string; title?: string; blocked?: boolean; onStarted?: (id: string) => void }) {
  const queryClient = useQueryClient()
  const thread = useThread(id ?? null, false)
  const markRead = useMarkRead()
  const [text, setText] = useState('')
  const messages = thread.data?.pages.flatMap((p) => p.items ?? []) ?? []
  const newest = messages[0]?.id
  const { mutate: markAsRead } = markRead
  useEffect(() => {
    if (id && newest) markAsRead(id)
  }, [id, newest, markAsRead])

  const send = useMutation({
    mutationFn: async () => {
      const body = { text: text.trim() }
      const result = id
        ? await api.POST('/api/conversations/{id}/messages', { params: { path: { id } }, body })
        : await api.POST('/api/shops/{vendorId}/messages', { params: { path: { vendorId: vendorId! } }, body })
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: (message) => {
      setText('')
      void queryClient.invalidateQueries({ queryKey: CHAT_KEY })
      if (!id && message.conversationId) onStarted?.(message.conversationId)
    },
    onError: (e) => toast.error(problemMessage(e)),
  })

  return (
    <>
      <div className="flex items-center justify-between border-b border-grey-200 px-4 py-3">
        <h2 className="text-ui font-semibold">{title ?? t('Cuộc trò chuyện mới')}</h2>
        {vendorId || title ? (
          <Link to={appPath(`/shops/${vendorId ?? ''}`)} className={cn('text-caption text-link', !vendorId && 'hidden')}>
            {t('Xem quán')}
          </Link>
        ) : null}
      </div>
      <div className="flex-1 overflow-y-auto p-4 md:max-h-[26rem]">
        {thread.isPending && id ? <Skeleton className="h-16 rounded-lg" /> : null}
        {!id ? <p className="text-body-sm text-muted-foreground">{t('Gửi tin đầu tiên để bắt đầu trò chuyện với quán.')}</p> : null}
        {thread.hasNextPage ? (
          <Button variant="ghost" size="sm" className="mb-2" disabled={thread.isFetchingNextPage} onClick={() => void thread.fetchNextPage()}>
            {t('Xem tin cũ hơn')}
          </Button>
        ) : null}
        <MessageList messages={messages} />
      </div>
      {blocked ? (
        <p className="border-t border-grey-200 p-3 text-body-sm text-muted-foreground">{t('Cuộc trò chuyện này đã bị chặn, bạn không gửi thêm tin được.')}</p>
      ) : (
        <form
          className="flex items-end gap-2 border-t border-grey-200 p-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) send.mutate()
          }}
        >
          <Textarea value={text} maxLength={2000} rows={2} placeholder={t('Nhập tin nhắn')} aria-label={t('Nhập tin nhắn')} onChange={(e) => setText(e.target.value)} className="min-h-0 flex-1" />
          <Button type="submit" size="icon" aria-label={t('Gửi')} disabled={!text.trim() || send.isPending}>
            <SendIcon />
          </Button>
        </form>
      )}
    </>
  )
}
