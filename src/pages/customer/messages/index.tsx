import { ChevronLeftIcon, ImageIcon, SendIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { MessageList, useConversations, useMarkRead, useSendToShop, useShopConversation, useThread, type ChatMessage, type Conversation } from '@/entities/chat'
import { ReportDialog, type ReportTarget } from '@/features/report-content'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatRelative } from '@/shared/lib/format'
import { acceptUploads } from '@/shared/lib/upload'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/empty-state'
import { useFeedback } from '@/shared/ui/feedback'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

/**
 * The shops this customer has written to, and one conversation (view-conversation-list.md, send-message.md). {@code ?c=} opens a
 * conversation; {@code ?shop=&name=} comes from a shop or an order and opens the one with that shop, or a new one on the first message.
 */
export function CustomerMessagesPage() {
  const [params, setParams] = useSearchParams()
  const [page, setPage] = useState(0)
  const conversations = useConversations(page, false)
  const items = conversations.data?.items ?? []
  const total = conversations.data?.total ?? 0
  const shop = params.get('shop') ?? undefined
  const withShop = useShopConversation(params.get('c') ? undefined : shop)
  const selected = params.get('c') ?? withShop.data?.id ?? null
  const open = !!selected || !!shop
  const conversation = items.find((c) => c.id === selected) ?? withShop.data ?? undefined
  const title = conversation?.shopName ?? params.get('name') ?? t('Cuộc trò chuyện')

  return (
    <div className="flex flex-col gap-4">
      <h1 className="text-title-2 font-semibold">{t('Tin nhắn')}</h1>
      {conversations.isError ? <p className="text-body-sm text-danger-fg">{problemMessage(conversations.error)}</p> : null}
      <div className="grid gap-4 md:grid-cols-[300px_1fr]">
        <div className={cn('flex flex-col gap-2', open ? 'hidden md:flex' : '')}>
          {conversations.isPending ? <Skeleton className="h-24" /> : null}
          {conversations.data && items.length === 0 ? (
            <EmptyState mascot="empty-chat" title={t('Bạn chưa nhắn quán nào.')} className="px-3 py-6">
              {t('Mở trang một quán hoặc một đơn hàng rồi bấm "Nhắn quán".')}
            </EmptyState>
          ) : null}
          <ul className="flex flex-col gap-1">
            {items.map((c) => (
              <li key={c.id}>
                <Row conversation={c} active={c.id === selected} onOpen={() => setParams({ c: c.id ?? '' })} />
              </li>
            ))}
          </ul>
          {total > 30 ? (
            <div className="flex items-center justify-between text-body-sm">
              <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                {t('Trước')}
              </Button>
              <Button variant="outline" size="sm" disabled={(page + 1) * 30 >= total} onClick={() => setPage(page + 1)}>
                {t('Sau')}
              </Button>
            </div>
          ) : null}
        </div>
        <div className={cn(open ? '' : 'hidden md:block')}>
          {open && (selected || !withShop.isPending) ? (
            <Thread key={selected ?? shop} conversationId={selected} vendorId={conversation?.vendorId ?? shop} title={title} conversation={conversation} onBack={() => setParams({})} />
          ) : open ? (
            <Skeleton className="h-[60vh] rounded-lg" />
          ) : (
            <p className="hidden rounded-lg border border-grey-200 p-6 text-body-sm text-muted-foreground md:block">{t('Chọn một cuộc trò chuyện để xem.')}</p>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ conversation: c, active, onOpen }: { conversation: Conversation; active: boolean; onOpen: () => void }) {
  const last = c.lastMessage
  return (
    <button type="button" onClick={onOpen} className={cn('flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left hover:bg-grey-100', active && 'bg-grey-100')}>
      <span className="flex items-center justify-between gap-2">
        <span className={cn('truncate', c.unread && 'font-semibold')}>{c.shopName}</span>
        <span className="shrink-0 text-caption text-text-tertiary">{formatRelative(last?.sentAt)}</span>
      </span>
      <span className="flex items-center justify-between gap-2">
        <span className={cn('truncate text-body-sm', c.unread ? 'text-ink' : 'text-muted-foreground')}>
          {last?.sender === 'CUSTOMER' ? t('Bạn: ') : ''}
          {last?.text || (last?.hasImage ? t('Đã gửi một ảnh') : '')}
        </span>
        {c.unread ? <span aria-label={t('Chưa đọc')} className="size-2.5 shrink-0 rounded-full bg-info" /> : null}
      </span>
    </button>
  )
}

function Thread({ conversationId, vendorId, title, conversation, onBack }: { conversationId: string | null; vendorId?: string; title: string; conversation?: Conversation; onBack: () => void }) {
  const feedback = useFeedback()
  const thread = useThread(conversationId, false)
  const markRead = useMarkRead()
  const send = useSendToShop({ conversationId, vendorId })
  const [text, setText] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null)
  const [reporting, setReporting] = useState<ReportTarget | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const messages = thread.data?.pages.flatMap((p) => p.items ?? []) ?? []
  const newest = messages[0]?.id
  const closed = !!conversation?.blockedByMe || !!conversation?.blockedByOther

  useEffect(() => {
    if (conversationId && newest) markRead.mutate(conversationId)
    bottom.current?.scrollIntoView?.({ block: 'end' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [newest, conversationId])

  const submit = () => {
    if ((!text.trim() && !image) || send.isPending) return
    send.mutate({ text, image, replyToMessageId: replyTo?.id }, { onSuccess: () => { setText(''); setImage(null); setReplyTo(null) } })
  }

  return (
    <section className="flex h-[70vh] flex-col rounded-lg border border-grey-200">
      <div className="flex items-center gap-2 border-b border-grey-200 p-3">
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack} aria-label={t('Quay lại danh sách')}>
          <ChevronLeftIcon />
        </Button>
        {vendorId ? (
          <Link to={appPath(`/shops/${vendorId}`)} className="flex-1 truncate font-semibold hover:underline">{title}</Link>
        ) : (
          <span className="flex-1 truncate font-semibold">{title}</span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto p-3">
        {thread.isError ? <p className="text-body-sm text-danger-fg">{problemMessage(thread.error)}</p> : null}
        {conversationId && thread.isPending ? <Skeleton className="h-24" /> : null}
        {!conversationId ? <p className="py-8 text-center text-body-sm text-muted-foreground">{t('Hỏi quán về món, giờ giao hoặc địa chỉ. Quán sẽ trả lời ở đây.')}</p> : null}
        {thread.hasNextPage ? (
          <div className="mb-3 text-center">
            <Button variant="outline" size="sm" disabled={thread.isFetchingNextPage} onClick={() => void thread.fetchNextPage()}>
              {t('Tải tin cũ hơn')}
            </Button>
          </div>
        ) : null}
        <MessageList messages={messages} onReply={closed ? undefined : setReplyTo} onReport={(m) => setReporting({ type: 'MESSAGE', id: m.id ?? '' })} />
        <div ref={bottom} />
      </div>
      <ReportDialog target={reporting} open={!!reporting} onOpenChange={(o) => !o && setReporting(null)} />
      {closed ? (
        <p className="border-t border-grey-200 bg-grey-50 p-3 text-body-sm text-muted-foreground">
          {conversation?.blockedByMe ? t('Bạn đã chặn quán này.') : t('Quán đã đóng cuộc trò chuyện này. Đơn hàng của bạn không bị ảnh hưởng.')}
        </p>
      ) : (
        <div className="flex flex-col gap-2 border-t border-grey-200 p-3">
          {replyTo ? (
            <div className="flex items-center justify-between gap-2 rounded-sm bg-grey-100 px-2 py-1 text-caption">
              <span className="truncate">{t('Trả lời: ')}{replyTo.text || t('Ảnh')}</span>
              <button type="button" onClick={() => setReplyTo(null)} aria-label={t('Bỏ trả lời')}><XIcon className="size-4" /></button>
            </div>
          ) : null}
          {image ? (
            <div className="flex items-center justify-between gap-2 rounded-sm bg-grey-100 px-2 py-1 text-caption">
              <span className="truncate">{t('Ảnh: ')}{image.name}</span>
              <button type="button" onClick={() => setImage(null)} aria-label={t('Bỏ ảnh')}><XIcon className="size-4" /></button>
            </div>
          ) : null}
          <div className="flex items-end gap-2">
            <input
              ref={file}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={async (e) => {
                const picked = Array.from(e.target.files ?? []).slice(0, 1)
                e.target.value = ''
                const [ok] = await acceptUploads(picked, { maxMb: 5 }, (m) => feedback.error(m))
                if (ok) setImage(ok)
              }}
            />
            <Button type="button" variant="outline" size="icon" onClick={() => file.current?.click()} aria-label={t('Đính kèm ảnh')}>
              <ImageIcon />
            </Button>
            <Textarea
              value={text}
              maxLength={1000}
              rows={2}
              className="min-w-0 flex-1"
              placeholder={t('Nhập tin nhắn…')}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  submit()
                }
              }}
            />
            <Button type="button" size="icon" disabled={(!text.trim() && !image) || send.isPending} onClick={submit} aria-label={t('Gửi')}>
              <SendIcon />
            </Button>
          </div>
        </div>
      )}
    </section>
  )
}
