import { useState } from 'react'
import { Stars, useAdminReviews, useModerationActions, type ModerationTarget, type Review } from '@/entities/review'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { bool, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel, FilterYesNo } from '@/shared/ui/filter-panel'

const TABS = [
  { hidden: undefined, label: t('Tất cả') },
  { hidden: false, label: t('Đang hiển thị') },
  { hidden: true, label: t('Đã ẩn') },
] as const
const QUICK_REASONS = [t('Ngôn từ xúc phạm hoặc tục tĩu.'), t('Chứa thông tin cá nhân.'), t('Nội dung quảng cáo hoặc spam.'), t('Không liên quan đến đơn hàng.')]

const FILTERS = ['stars', 'replied', 'withComment', 'q', 'createdFrom', 'createdTo'] as const
const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))
const STAR_OPTIONS = [
  { value: 'low', label: t('1–2★') },
  { value: '3', label: t('3★') },
  { value: '4', label: t('4★') },
  { value: '5', label: t('5★') },
]

/** Every review, hidden ones included (moderate-review.md): hide with a reason, restore, and the same for a shop's reply. */
export function AdminReviewsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('review:moderate')
  const [hidden, setHidden] = useState<boolean | undefined>(undefined)
  const paging = usePaging()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const stars = v.stars === 'low' ? [1, 2] : v.stars ? [Number(v.stars), Number(v.stars)] : undefined
  const reviews = useAdminReviews({ hidden, maxRating: stars?.[1], page: paging.page, size: paging.size }, allowed, {
    minRating: stars?.[0],
    replied: bool(v.replied),
    withComment: bool(v.withComment),
    q: text(v.q),
    createdFrom: text(v.createdFrom),
    createdTo: text(v.createdTo),
  })
  const { hide, unhide } = useModerationActions()
  const [target, setTarget] = useState<ModerationTarget | null>(null)
  const [reason, setReason] = useState('')
  const data = reviews.data
  const items = data?.items ?? []
  const total = data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền kiểm duyệt đánh giá.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Kiểm duyệt đánh giá')} count={total} hint={t('Ẩn không xoá hẳn và luôn có lý do. Đánh giá bị ẩn không tính vào điểm của quán.')} />
      <ListToolbar
        views={TABS.map((x) => ({ id: String(x.hidden), label: x.label, count: x.hidden === hidden ? total : undefined }))}
        view={String(hidden)}
        onView={(id) => {
          setHidden(TABS.find((x) => String(x.hidden) === id)?.hidden)
          paging.reset()
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Nhận xét, người viết')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Số sao')} options={STAR_OPTIONS} value={v.stars} onChange={(x) => f.set('stars', x)} />
            <FilterYesNo label={t('Quán phản hồi')} yes={t('Đã phản hồi')} no={t('Chưa phản hồi')} value={v.replied} onChange={(x) => f.set('replied', x)} />
            <FilterYesNo label={t('Lời nhận xét')} yes={t('Có')} no={t('Chỉ số sao')} value={v.withComment} onChange={(x) => f.set('withComment', x)} />
            <FilterDates label={t('Ngày viết')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
          </FilterPanel>
        }
      />
      {reviews.isError ? <FormError message={problemMessage(reviews.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Sao')}</TableHead>
              <TableHead className="w-full">{t('Nhận xét và phản hồi của quán')}</TableHead>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Người viết')}</TableHead>
              <TableHead className="text-right">{t('Ngày viết')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={reviews.isPending} empty={!!data && items.length === 0} cols={6} emptyText={f.active ? t('Không có đánh giá nào khớp bộ lọc.') : t('Không có đánh giá nào.')} />
            {items.map((review) => (
              <ReviewRow
                key={review.id}
                review={review}
                busy={unhide.isPending}
                onHide={(next) => {
                  setReason('')
                  setTarget(next)
                }}
                onUnhide={(next) => unhide.mutate(next)}
              />
            ))}
          </TableBody>
        </Table>
      </DenseTable>

      <Dialog open={target !== null} onOpenChange={(open) => (open ? undefined : setTarget(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{target?.kind === 'reply' ? t('Ẩn phản hồi của quán?') : t('Ẩn đánh giá này?')}</DialogTitle>
            <DialogDescription>{t('Lý do được ghi vào nhật ký kiểm duyệt và hiện cho người viết.')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="hide-reason">{t('Lý do')}</Label>
            <Textarea id="hide-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} />
            <div className="flex flex-wrap gap-2">
              {QUICK_REASONS.map((quick) => (
                <Button key={quick} type="button" size="sm" variant="outline" onClick={() => setReason(quick)}>
                  {quick}
                </Button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={reason.trim().length === 0 || hide.isPending}
              onClick={() => {
                if (target) hide.mutate({ target, reason }, { onSuccess: () => setTarget(null) })
              }}
            >
              {t('Ẩn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}

function ReviewRow({ review, busy, onHide, onUnhide }: {
  review: Review
  busy: boolean
  onHide: (target: ModerationTarget) => void
  onUnhide: (target: ModerationTarget) => void
}) {
  const reply = review.reply
  return (
    <TableRow className={cn(review.hidden && 'bg-warning-subtle/30')}>
      <TableCell>
        <Stars value={review.rating ?? 0} />
      </TableCell>
      <TableCell className="min-w-80 whitespace-normal">
        <div className="flex flex-col gap-1">
          <p className={cn(!review.comment && 'text-muted-foreground')}>
            {review.hidden ? <StatusPill className="mr-1.5 bg-warning-subtle text-warning-fg">{t('Đã ẩn')}</StatusPill> : null}
            {review.comment || t('Không có nhận xét.')}
          </p>
          {review.hidden && review.hiddenReason ? <p className="text-caption text-warning-fg">{t('Lý do ẩn: ')}{review.hiddenReason}</p> : null}
          {reply ? (
            <div className="mt-1 flex items-start justify-between gap-3 border-l-2 border-grey-200 pl-3 text-muted-foreground">
              <p>
                <span className="text-caption font-medium">{t('Quán: ')}</span>
                {reply.hidden ? <StatusPill className="mr-1.5 bg-warning-subtle text-warning-fg">{t('Đã ẩn')}</StatusPill> : null}
                {reply.text}
                {reply.hidden && reply.hiddenReason ? <span className="block text-caption text-warning-fg">{t('Lý do ẩn: ')}{reply.hiddenReason}</span> : null}
              </p>
              {reply.hidden ? (
                <Button size="xs" variant="ghost" disabled={busy} onClick={() => onUnhide({ kind: 'reply', id: reply.id! })}>
                  {t('Khôi phục')}
                </Button>
              ) : (
                <Button size="xs" variant="ghost" onClick={() => onHide({ kind: 'reply', id: reply.id! })}>
                  {t('Ẩn phản hồi')}
                </Button>
              )}
            </div>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="tabular-nums">#{review.orderNumber}</TableCell>
      <TableCell className="max-w-40 truncate text-muted-foreground">{review.reviewerName}</TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">{formatDateTime(review.createdAt)}</TableCell>
      <TableCell className="text-right">
        {review.hidden ? (
          <Button size="xs" variant="outline" disabled={busy} onClick={() => onUnhide({ kind: 'review', id: review.id! })}>
            {t('Khôi phục')}
          </Button>
        ) : (
          <Button size="xs" variant="outline" onClick={() => onHide({ kind: 'review', id: review.id! })}>
            {t('Ẩn')}
          </Button>
        )}
      </TableCell>
    </TableRow>
  )
}
