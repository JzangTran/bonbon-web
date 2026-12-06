import { confirmDialog } from '@/shared/ui/confirm'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { StarIcon } from 'lucide-react'
import { toast } from 'sonner'
import { MY_ORDERS_KEY, type OrderDetail } from '@/entities/customer-order'
import { ShopReply } from '@/entities/review'
import { api, problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

/** After delivery: rate the order (editable, deletable) or say the food never arrived. */
export function OrderFeedback({ order }: { order: OrderDetail }) {
  const id = order.id!
  const queryClient = useQueryClient()
  const key = [...MY_ORDERS_KEY, 'review', id]
  const review = useQuery({
    queryKey: key,
    enabled: !!order.review,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/orders/{orderId}/review', { params: { path: { orderId: id } } })
      if (error || !data) throw error
      return data
    },
  })
  const [editing, setEditing] = useState(false)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [notReceived, setNotReceived] = useState(false)
  const [note, setNote] = useState('')

  const refresh = () => queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY })
  const save = useMutation({
    mutationFn: async () => {
      const body = { rating, comment: comment.trim() || undefined }
      const params = { params: { path: { orderId: id } }, body }
      const { error } = order.review ? await api.PUT('/api/orders/{orderId}/review', params) : await api.POST('/api/orders/{orderId}/review', params)
      if (error) throw error
    },
    onSuccess: () => {
      toast.success(t('Đã gửi đánh giá'))
      setEditing(false)
      return refresh()
    },
    onError: (e) => toast.error(problemMessage(e)),
  })
  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await api.DELETE('/api/orders/{orderId}/review', { params: { path: { orderId: id } } })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success(t('Đã xoá đánh giá'))
      return refresh()
    },
    onError: (e) => toast.error(problemMessage(e)),
  })
  const report = useMutation({
    mutationFn: async () => {
      const { error } = await api.POST('/api/orders/{id}/report-not-received', { params: { path: { id } }, body: { note: note.trim() || undefined } })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success(t('Đã báo cho bonbon. Chúng tôi sẽ liên hệ quán và phản hồi bạn.'))
      setNotReceived(false)
      return refresh()
    },
    onError: (e) => toast.error(problemMessage(e)),
  })

  const startEdit = () => {
    setRating(review.data?.rating ?? order.review?.rating ?? 0)
    setComment(review.data?.comment ?? '')
    setEditing(true)
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
      <h2 className="text-ui font-semibold">{t('Đánh giá')}</h2>
      {order.review && !editing ? (
        <div className="flex flex-col gap-2">
          <Stars value={order.review.rating ?? 0} />
          {review.data?.comment ? <p className="text-body-sm">{review.data.comment}</p> : null}
          <ShopReply reply={review.data?.reply} />
          {order.review.hidden ? <p className="text-caption text-text-tertiary">{t('Đánh giá này đang bị ẩn.')}</p> : null}
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={startEdit}>
              {t('Sửa')}
            </Button>
            <Button variant="ghost" size="sm" disabled={remove.isPending} onClick={async () => await confirmDialog(t('Xoá đánh giá này?')) && remove.mutate()}>
              {t('Xoá')}
            </Button>
          </div>
        </div>
      ) : editing || !order.review ? (
        <div className="flex flex-col gap-3">
          <Stars value={rating} onChange={setRating} />
          <Textarea value={comment} maxLength={1000} rows={3} placeholder={t('Món ăn và việc giao hàng thế nào? (không bắt buộc)')} onChange={(e) => setComment(e.target.value)} />
          <div className="flex gap-2">
            <Button size="sm" disabled={rating < 1 || save.isPending} onClick={() => save.mutate()}>
              {t('Gửi đánh giá')}
            </Button>
            {editing ? (
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                {t('Huỷ')}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className="border-t border-grey-100 pt-3">
        {notReceived ? (
          <div className="flex flex-col gap-2">
            <Textarea value={note} maxLength={1000} rows={2} placeholder={t('Chuyện gì đã xảy ra? (không bắt buộc)')} onChange={(e) => setNote(e.target.value)} />
            <div className="flex gap-2">
              <Button variant="destructive" size="sm" disabled={report.isPending} onClick={() => report.mutate()}>
                {t('Báo chưa nhận được')}
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setNotReceived(false)}>
                {t('Huỷ')}
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setNotReceived(true)}>
            {t('Tôi chưa nhận được đơn này')}
          </Button>
        )}
      </div>
    </section>
  )
}

function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <div role={onChange ? 'radiogroup' : 'img'} aria-label={t('{v0} trên 5 sao', { v0: value })} className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => {
        const icon = <StarIcon className={cn('size-5', n <= value ? 'fill-amber-400 text-amber-400' : 'text-grey-300')} aria-hidden="true" />
        return onChange ? (
          <button key={n} type="button" role="radio" aria-checked={n === value} aria-label={t('{v0} sao', { v0: n })} onClick={() => onChange(n)} className="rounded outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {icon}
          </button>
        ) : (
          <span key={n}>{icon}</span>
        )
      })}
    </div>
  )
}
