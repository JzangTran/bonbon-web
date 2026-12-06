import { useState } from 'react'
import { Stars, useReplyActions, useSellerReviews, type Review } from '@/entities/review'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { useNow } from '@/shared/lib/use-now'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { ReportDialog, type ReportTarget } from '@/features/report-content'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

const TABS = [
  { unreplied: false, label: t('Tất cả') },
  { unreplied: true, label: t('Chưa phản hồi') },
] as const

/** Customers' reviews of the shop and the one reply each (respond-to-review.md); a reply can change for 24 hours. */
export function SellerReviewsPage() {
  const [unreplied, setUnreplied] = useState(false)
  const paging = usePaging()
  const reviews = useSellerReviews(unreplied, paging.page, paging.size)
  const { save, remove } = useReplyActions()
  const now = useNow(60_000)
  const [target, setTarget] = useState<Review | null>(null)
  const [reporting, setReporting] = useState<ReportTarget | null>(null)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState<Review | null>(null)
  const data = reviews.data
  const items = data?.items ?? []
  const total = data?.total ?? 0
  const editing = !!target?.reply

  const openReply = (review: Review) => {
    setTarget(review)
    setText(review.reply?.text ?? '')
  }

  const submit = () => {
    if (!target?.id) return
    save.mutate({ reviewId: target.id, text, existing: editing }, { onSuccess: () => setTarget(null) })
  }

  return (
    <ListPage>
      <ListHeader title={t('Đánh giá của khách')} count={total} hint={t('Phản hồi hiển thị công khai dưới đánh giá. Sửa hoặc xoá được trong 24 giờ kể từ lúc đăng.')} />
      <ListToolbar
        views={TABS.map((x) => ({ id: String(x.unreplied), label: x.label, count: x.unreplied === unreplied ? total : undefined }))}
        view={String(unreplied)}
        onView={(id) => {
          setUnreplied(id === 'true')
          paging.reset()
        }}
      />
      {reviews.isError ? <FormError message={problemMessage(reviews.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Sao')}</TableHead>
              <TableHead className="w-full">{t('Nhận xét và phản hồi')}</TableHead>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Khách')}</TableHead>
              <TableHead className="text-right">{t('Lúc')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={reviews.isPending} empty={!!data && items.length === 0} cols={6} emptyText={unreplied ? t('Bạn đã phản hồi hết các đánh giá.') : t('Quán chưa có đánh giá nào.')} />
            {items.map((review) => {
              const reply = review.reply
              const open = !!reply?.editableUntil && new Date(reply.editableUntil).getTime() > now
              return (
                <TableRow key={review.id}>
                  <TableCell>
                    <Stars value={review.rating ?? 0} />
                  </TableCell>
                  <TableCell className="min-w-80 whitespace-normal">
                    <p className={cn(!review.comment && 'text-muted-foreground')}>{review.comment || t('Không có nhận xét.')}</p>
                    {reply ? (
                      <p className="mt-1 border-l-2 border-grey-200 pl-3 text-muted-foreground">
                        <span className="text-caption font-medium">{t('Quán: ')}</span>
                        {reply.text}
                        {reply.hidden ? (
                          <span className="block text-caption text-warning-fg">
                            {t('Phản hồi bị ẩn vì vi phạm quy định')}
                            {reply.hiddenReason ? `: ${reply.hiddenReason}` : ''}
                          </span>
                        ) : null}
                      </p>
                    ) : null}
                  </TableCell>
                  <TableCell className="tabular-nums">#{review.orderNumber}</TableCell>
                  <TableCell className="max-w-40 truncate text-muted-foreground">{review.reviewerName}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(review.createdAt)}</TableCell>
                  <TableCell className="text-right">
                    <span className="flex justify-end gap-1">
                      {!reply ? (
                        <Button size="xs" onClick={() => openReply(review)}>
                          {t('Phản hồi')}
                        </Button>
                      ) : null}
                      {reply && !reply.hidden && open ? (
                        <>
                          <Button size="xs" variant="outline" title={t('Sửa hoặc xoá được đến {v0}', { v0: formatDateTime(reply.editableUntil) })} onClick={() => openReply(review)}>
                            {t('Sửa')}
                          </Button>
                          <Button size="xs" variant="ghost" onClick={() => setDeleting(review)}>
                            {t('Xoá')}
                          </Button>
                        </>
                      ) : null}
                      <Button size="xs" variant="ghost" className="text-muted-foreground" onClick={() => setReporting({ type: 'REVIEW', id: review.id ?? '' })}>
                        {t('Báo cáo')}
                      </Button>
                    </span>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>

      <Dialog open={target !== null} onOpenChange={(o) => (o ? undefined : setTarget(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? t('Sửa phản hồi') : t('Phản hồi của quán')}</DialogTitle>
            <DialogDescription>{target?.comment || t('Khách chỉ chấm sao, không có nhận xét.')}</DialogDescription>
          </DialogHeader>
          <form
            id="reply-form"
            className="flex flex-col gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              submit()
            }}
          >
            <Label htmlFor="reply-text">{t('Nội dung phản hồi')}</Label>
            <Textarea id="reply-text" autoFocus rows={4} maxLength={1000} value={text} placeholder={t('Hãy lịch sự và cụ thể. Phản hồi hiển thị công khai.')} onChange={(e) => setText(e.target.value)} />
            {save.isError ? <FormError message={problemMessage(save.error)} /> : null}
          </form>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button type="submit" form="reply-form" disabled={text.trim().length === 0 || save.isPending}>
              {editing ? t('Lưu thay đổi') : t('Gửi phản hồi')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ReportDialog target={reporting} open={!!reporting} onOpenChange={(o) => !o && setReporting(null)} />

      <Dialog open={deleting !== null} onOpenChange={(open) => (open ? undefined : setDeleting(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Xoá phản hồi này?')}</DialogTitle>
            <DialogDescription>{t('Bạn có thể phản hồi lại sau đó.')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={remove.isPending}
              onClick={() => {
                if (deleting?.id) remove.mutate(deleting.id)
                setDeleting(null)
              }}
            >
              {t('Xoá')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}
