import { SendIcon, SparklesIcon, StoreIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { ASSISTANT_MAX_TURNS, useAskAssistant, type AssistantSuggestion } from '@/entities/assistant'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/shared/ui/sheet'
import { Textarea } from '@/shared/ui/textarea'

type Line = { id: number; fromCustomer: boolean; text: string; dishes?: AssistantSuggestion[]; failed?: boolean }
type Point = { lat: number; lng: number }

const MAX_CHARS = 500
const WELCOME = t('Chào bạn! Bạn đang thèm gì, ăn mấy người, tầm bao nhiêu tiền? Mình chọn giúp vài món từ các quán giao tới chỗ bạn.')
const STARTERS = [t('Trưa nay ăn gì dưới 50k?'), t('Một món nước nóng hổi'), t('Đồ ăn vặt cho 3 người'), t('Món healthy ít dầu mỡ')]

/**
 * "Hỏi AI" on the web (the app has it as a tab): a chat with the dish assistant, opened from the floating bubble. Answers may carry a few
 * dishes, each from a shop that delivers to the delivery point; a dish opens its shop. The conversation lives in this sheet only.
 */
export function AssistantSheet({ open, onOpenChange, point, place }: { open: boolean; onOpenChange: (open: boolean) => void; point: Point | null; place?: string }) {
  const ask = useAskAssistant()
  const [lines, setLines] = useState<Line[]>([])
  const [text, setText] = useState('')
  const [nextId, setNextId] = useState(1)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [lines, ask.isPending])

  const send = (question: string) => {
    const asked = question.trim()
    if (!point || !asked || ask.isPending) return
    const mine: Line = { id: nextId, fromCustomer: true, text: asked }
    // a question that failed before is asked again rather than kept twice
    const before = lines.filter((l) => !l.failed)
    const history = [...before, mine].slice(-ASSISTANT_MAX_TURNS)
    setLines([...before, mine])
    setNextId(nextId + 2)
    setText('')
    const replyId = nextId + 1
    ask.mutate(
      { lat: point.lat, lng: point.lng, messages: history.map((l) => ({ role: l.fromCustomer ? 'USER' : 'ASSISTANT', text: l.text })) },
      {
        onSuccess: (reply) => setLines((now) => [...now, { id: replyId, fromCustomer: false, text: reply.reply ?? '', dishes: reply.dishes ?? [] }]),
        onError: (error) =>
          setLines((now) => [...now, { id: replyId, fromCustomer: false, failed: true, text: problemMessage(error, t('Trợ lý chưa trả lời được, bạn thử lại nhé.')) }]),
      },
    )
  }

  const retry = () => {
    const last = [...lines].reverse().find((l) => l.fromCustomer)
    if (!last) return
    setLines((now) => now.filter((l) => !l.failed && l.id !== last.id))
    send(last.text)
  }

  const canSend = !!point && !!text.trim() && !ask.isPending
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 p-0 sm:max-w-md">
        <SheetHeader className="border-b border-grey-200 px-5 py-4">
          <SheetTitle className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary" aria-hidden="true" />
            {t('Hỏi AI')}
          </SheetTitle>
          <SheetDescription className="truncate">{place ? t('Giao tới: {v0}', { v0: place }) : t('Gợi ý món từ các quán giao tới chỗ bạn.')}</SheetDescription>
        </SheetHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-5 py-4" aria-live="polite">
          {!point ? (
            <p className="rounded-md bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg">
              {t('Chọn địa chỉ giao hàng trước: trợ lý chỉ gợi ý món từ các quán giao tới địa chỉ của bạn.')}
            </p>
          ) : null}
          <Bubble text={WELCOME} />
          {lines.length === 0 && point ? (
            <div className="flex flex-wrap gap-2">
              {STARTERS.map((s) => (
                <button key={s} type="button" onClick={() => send(s)} className="rounded-full border border-grey-300 px-3 py-1 text-body-sm hover:bg-grey-100">
                  {s}
                </button>
              ))}
            </div>
          ) : null}
          {lines.map((l) =>
            l.fromCustomer ? (
              <p key={l.id} className="max-w-[85%] self-end rounded-lg bg-ink px-3 py-2 text-body-sm whitespace-pre-wrap text-white">
                {l.text}
              </p>
            ) : (
              <div key={l.id} className="flex flex-col gap-2">
                <Bubble text={l.text} failed={l.failed} />
                {l.failed ? (
                  <Button variant="outline" size="sm" className="self-start" onClick={retry}>
                    {t('Thử lại')}
                  </Button>
                ) : null}
                {l.dishes?.length ? (
                  <div className="grid grid-cols-2 gap-2">
                    {l.dishes.map((s) => (
                      <DishCard key={s.dish?.id} suggestion={s} onOpen={() => onOpenChange(false)} />
                    ))}
                  </div>
                ) : null}
              </div>
            ),
          )}
          {ask.isPending ? <Bubble text={t('Đang chọn món…')} pending /> : null}
          <div ref={end} />
        </div>

        <form
          className="flex items-end gap-2 border-t border-grey-200 px-5 py-3"
          onSubmit={(e) => {
            e.preventDefault()
            send(text)
          }}
        >
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(text)
              }
            }}
            maxLength={MAX_CHARS}
            rows={1}
            disabled={!point}
            placeholder={t('Hỏi món gì cũng được…')}
            aria-label={t('Câu hỏi cho trợ lý')}
            className="max-h-32 min-h-10 resize-none"
          />
          <Button type="submit" size="icon" aria-label={t('Gửi')} disabled={!canSend}>
            <SendIcon />
          </Button>
        </form>
      </SheetContent>
    </Sheet>
  )
}

function Bubble({ text, failed, pending }: { text: string; failed?: boolean; pending?: boolean }) {
  return (
    <p
      className={cn(
        'max-w-[85%] self-start rounded-lg px-3 py-2 text-body-sm whitespace-pre-wrap',
        failed ? 'bg-danger-subtle text-danger-fg' : 'bg-grey-100 text-ink',
        pending && 'animate-pulse text-muted-foreground',
      )}
    >
      {text}
    </p>
  )
}

function DishCard({ suggestion, onOpen }: { suggestion: AssistantSuggestion; onOpen: () => void }) {
  const { dish, shop } = suggestion
  if (!dish || !shop?.id) return null
  return (
    <Link to={appPath(`/shops/${shop.id}`)} onClick={onOpen} className="flex flex-col overflow-hidden rounded-lg border border-grey-200 hover:border-grey-300">
      <span className="flex aspect-[4/3] items-center justify-center bg-grey-100">
        {dish.photoUrl ? <img src={dish.photoUrl} alt="" className="size-full object-cover" /> : <StoreIcon className="size-6 text-text-tertiary" aria-hidden="true" />}
      </span>
      <span className="flex flex-col gap-0.5 p-2">
        <span className="line-clamp-2 text-body-sm font-medium text-ink">{dish.name}</span>
        <span className="text-caption tabular-nums text-ink">{formatVnd(dish.price)}</span>
        <span className="truncate text-caption text-text-tertiary">{shop.name}</span>
      </span>
    </Link>
  )
}
