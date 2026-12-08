import { useState } from 'react'
import { useAssistantUsage, useDeleteSavedAnswer, useSaveAnswer, useSavedAnswers, type AssistantSavedAnswer } from '@/entities/assistant'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { intlLocale, t } from '@/shared/i18n'
import { formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { DenseTable, ListHeader, ListPage, RowsState } from '@/shared/ui/list-page'
import { Segmented, StatRow, StatsPanel, StatTile } from '@/shared/ui/section'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Textarea } from '@/shared/ui/textarea'
import { AdminHomeTabs } from '@/widgets/admin-tabs'
import { FormError } from '@/widgets/auth-shell'

const INTENT: Record<string, string> = {
  GREETING: t('Chào hỏi'),
  THANKS: t('Cảm ơn'),
  GOODBYE: t('Tạm biệt'),
  ABOUT: t('Hỏi trợ lý làm được gì'),
  HISTORY: t('Hỏi lại câu trước'),
  MY_ORDER: t('Đơn của mình'),
  SHOP_INFO: t('Thông tin quán'),
  APP_HELP: t('Cách dùng app'),
  DISH: t('Chọn món'),
  DISH_SIZE: t('Kích thước, khẩu phần'),
  SENSITIVE: t('Nhạy cảm, đã từ chối'),
  OFF_TOPIC: t('Ngoài phạm vi'),
  OTHER: t('Khác'),
}
const SOURCE: Record<string, string> = {
  SAVED: t('Câu trả lời mẫu'),
  RULE: t('Luật, không cần mô hình'),
  CACHE: t('Dùng lại câu trả lời trước'),
  MODEL: t('Mô hình AI'),
  FALLBACK: t('Luật thay mô hình (mô hình chậm hoặc lỗi)'),
}
const RANGES = [
  { id: '1', label: t('Hôm nay') },
  { id: '7', label: t('7 ngày') },
  { id: '30', label: t('30 ngày') },
  { id: '90', label: t('90 ngày') },
] as const
type Range = (typeof RANGES)[number]['id']

const num = (n: number | undefined) => (n ?? 0).toLocaleString(intlLocale)
const pct = (part: number | undefined, total: number | undefined) => (total ? `${Math.round(((part ?? 0) / total) * 100)}%` : '—')
const seconds = (ms: number | undefined) => (ms == null ? '—' : ms < 1000 ? t('{v0} ms', { v0: ms }) : t('{v0} giây', { v0: (ms / 1000).toLocaleString(intlLocale, { maximumFractionDigits: 1 }) }))

/**
 * What customers ask "Hỏi AI": how many questions, about what, how they were answered and how fast, and the questions asked most.
 * An administrator who writes help articles can save the answer for a frequent question; it is then given as written, at once.
 * No customer is shown: questions are counted, not traced.
 */
export function AdminAssistantPage() {
  const { session } = useSession()
  const canRead = !!session?.permissions.has('platform-stats:read')
  const canWrite = !!session?.permissions.has('help-center:write')
  const [range, setRange] = useState<Range>('7')
  const usage = useAssistantUsage(Number(range), canRead)
  const saved = useSavedAnswers(canWrite)
  const [editing, setEditing] = useState<{ question: string; answer: string } | null>(null)
  const [deleting, setDeleting] = useState<AssistantSavedAnswer | null>(null)
  const remove = useDeleteSavedAnswer()

  if (!canRead) return <p className="text-muted-foreground">{t('Bạn không có quyền xem thống kê hệ thống.')}</p>
  const u = usage.data
  const total = u?.total ?? 0
  const instant = (u?.bySource ?? []).filter((s) => s.name !== 'MODEL' && s.name !== 'FALLBACK').reduce((sum, s) => sum + (s.count ?? 0), 0)

  return (
    <ListPage className="gap-5">
      <AdminHomeTabs />
      <ListHeader
        title={t('Hỏi AI')}
        hint={t('Khách hỏi trợ lý những gì và được trả lời ra sao. Không kèm thông tin khách nào.')}
        actions={<Segmented label={t('Khoảng thời gian')} options={[...RANGES]} value={range} onChange={setRange} />}
      />
      {usage.isError ? <FormError message={problemMessage(usage.error)} /> : null}

      <StatsPanel className={usage.isFetching ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
        <StatRow>
          <StatTile label={t('Câu hỏi')} value={num(total)} />
          <StatTile label={t('Trả lời không cần mô hình')} value={pct(instant, total)} hint={t('mẫu, luật hoặc dùng lại')} />
          <StatTile label={t('Thời gian trả lời trung bình')} value={seconds(u?.averageLatencyMs)} hint={t('9/10 câu dưới {v0}', { v0: seconds(u?.p90LatencyMs) })} />
        </StatRow>
      </StatsPanel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Breakdown title={t('Theo loại câu hỏi')} rows={u?.byIntent} labels={INTENT} total={total} pending={usage.isPending} />
        <Breakdown title={t('Theo cách trả lời')} rows={u?.bySource} labels={SOURCE} total={total} pending={usage.isPending} />
      </div>

      <section className="flex flex-col gap-2">
        <ListHeader level={2} title={t('Câu hỏi hay gặp')} hint={t('Gộp các câu giống nhau khi bỏ dấu, hoa thường và dấu câu.')} />
        <DenseTable numbered={false}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Câu hỏi')}</TableHead>
                <TableHead>{t('Loại')}</TableHead>
                <TableHead className="text-right">{t('Số lần')}</TableHead>
                <TableHead>{t('Lần cuối')}</TableHead>
                {canWrite ? <TableHead /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              <RowsState pending={usage.isPending} empty={!!u && (u.topQuestions ?? []).length === 0} cols={canWrite ? 5 : 4} emptyText={t('Chưa có ai hỏi trong khoảng này.')} />
              {(u?.topQuestions ?? []).map((q) => (
                <TableRow key={q.questionKey}>
                  <TableCell className="max-w-md text-ink">{q.question}</TableCell>
                  <TableCell className="text-muted-foreground">{INTENT[q.intent ?? ''] ?? q.intent}</TableCell>
                  <TableCell className="text-right tabular-nums text-ink">{num(q.times)}</TableCell>
                  <TableCell className="text-muted-foreground">{q.lastAskedAt ? formatRelative(q.lastAskedAt) : ''}</TableCell>
                  {canWrite ? (
                    <TableCell className="text-right">
                      {q.saved ? (
                        <span className="text-small text-muted-foreground">{t('Đã có câu trả lời mẫu')}</span>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => setEditing({ question: q.question ?? '', answer: '' })}>
                          {t('Viết câu trả lời mẫu')}
                        </Button>
                      )}
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DenseTable>
      </section>

      {canWrite ? (
        <section className="flex flex-col gap-2">
          <ListHeader
            level={2}
            title={t('Câu trả lời mẫu')}
            count={saved.data?.length}
            hint={t('Khách hỏi đúng câu này (không tính dấu, hoa thường, dấu câu) thì trợ lý trả lời nguyên văn, ngay lập tức.')}
            actions={
              <Button size="sm" onClick={() => setEditing({ question: '', answer: '' })}>
                {t('Thêm câu trả lời mẫu')}
              </Button>
            }
          />
          <DenseTable numbered={false}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Câu hỏi')}</TableHead>
                  <TableHead>{t('Câu trả lời')}</TableHead>
                  <TableHead>{t('Sửa lần cuối')}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                <RowsState pending={saved.isPending} empty={!!saved.data && saved.data.length === 0} cols={4} emptyText={t('Chưa có câu trả lời mẫu nào.')} />
                {(saved.data ?? []).map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="text-ink">{a.question}</TableCell>
                    <TableCell className="max-w-md whitespace-pre-wrap text-muted-foreground">{a.answer}</TableCell>
                    <TableCell className="text-muted-foreground">{a.updatedAt ? formatRelative(a.updatedAt) : ''}</TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ question: a.question ?? '', answer: a.answer ?? '' })}>
                        {t('Sửa')}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleting(a)}>
                        {t('Xoá')}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </DenseTable>
        </section>
      ) : null}

      {editing ? <SaveAnswerDialog initial={editing} onClose={() => setEditing(null)} /> : null}
      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Xoá câu trả lời mẫu?')}</DialogTitle>
            <DialogDescription>{t('Câu “{v0}” sẽ lại được trợ lý tự trả lời như mọi câu khác.', { v0: deleting?.question ?? '' })}</DialogDescription>
          </DialogHeader>
          {remove.isError ? <FormError message={problemMessage(remove.error)} /> : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Giữ lại')}</Button>
            </DialogClose>
            <Button disabled={remove.isPending} onClick={() => deleting?.id && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}>
              {t('Xoá')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}

function Breakdown({ title, rows, labels, total, pending }: {
  title: string
  rows: { name?: string; count?: number }[] | undefined
  labels: Record<string, string>
  total: number
  pending: boolean
}) {
  return (
    <section className="flex flex-col gap-2">
      <ListHeader level={2} title={title} />
      <DenseTable numbered={false}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Loại')}</TableHead>
              <TableHead className="text-right">{t('Số câu')}</TableHead>
              <TableHead className="text-right">{t('Tỷ lệ')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={pending} empty={!pending && (rows ?? []).length === 0} cols={3} emptyText={t('Chưa có câu hỏi nào.')} />
            {(rows ?? []).map((r) => (
              <TableRow key={r.name}>
                <TableCell className="text-ink">{labels[r.name ?? ''] ?? r.name}</TableCell>
                <TableCell className="text-right tabular-nums text-ink">{num(r.count)}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{pct(r.count, total)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DenseTable>
    </section>
  )
}

function SaveAnswerDialog({ initial, onClose }: { initial: { question: string; answer: string }; onClose: () => void }) {
  const [question, setQuestion] = useState(initial.question)
  const [answer, setAnswer] = useState(initial.answer)
  const save = useSaveAnswer()
  const ready = question.trim().length > 0 && answer.trim().length > 0
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('Câu trả lời mẫu')}</DialogTitle>
          <DialogDescription>{t('Trợ lý đưa nguyên văn câu trả lời này khi khách hỏi đúng câu hỏi, không qua mô hình.')}</DialogDescription>
        </DialogHeader>
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (ready) save.mutate({ question: question.trim(), answer: answer.trim() }, { onSuccess: onClose })
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="saved-question">{t('Câu hỏi')}</Label>
            <Input id="saved-question" value={question} maxLength={200} onChange={(e) => setQuestion(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="saved-answer">{t('Câu trả lời')}</Label>
            <Textarea id="saved-answer" value={answer} maxLength={1000} rows={4} onChange={(e) => setAnswer(e.target.value)} />
          </div>
          {save.isError ? <FormError message={problemMessage(save.error)} /> : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button type="submit" disabled={!ready || save.isPending}>
              {t('Lưu')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
