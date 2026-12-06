import { PlusIcon } from 'lucide-react'
import { useUnansweredQuestions } from '@/entities/report'
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { AUDIENCE_LABEL, useAdminHelpArticles, useDeleteHelpArticle, useSaveHelpArticle, type AdminHelpArticle, type HelpAudience, type HelpDraft, type HelpStatus, HELP_KEY } from '@/entities/help'
import { useSession } from '@/entities/session'
import { api, problemMessage } from '@/shared/api'
import { consolePath } from '@/shared/config/sites'
import { SubPage, SubPageActions } from '@/shared/ui/sub-page'
import { formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel } from '@/shared/ui/filter-panel'

const FILTERS: { id: HelpStatus | 'ALL_STATUSES'; label: string }[] = [
  { id: 'ALL_STATUSES', label: t('Tất cả') },
  { id: 'PUBLISHED', label: t('Đã đăng') },
  { id: 'DRAFT', label: t('Nháp') },
]

const EMPTY: HelpDraft = { title: '', body: '', audience: 'ALL', keywords: [], status: 'DRAFT' }

const LIST_FILTERS = ['audience', 'updatedFrom', 'updatedTo'] as const

/** The help centre's articles (manage-help-center-content.md): write, publish, unpublish, delete. */
export function AdminHelpArticlesPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('help-center:write')
  const [filter, setFilter] = useState<HelpStatus | 'ALL_STATUSES'>('ALL_STATUSES')
  const [q, setQ] = useState('')
  const paging = usePaging()
  const navigate = useNavigate()
  const f = useFilters(LIST_FILTERS, paging.reset)
  const v = f.values
  const [deleting, setDeleting] = useState<AdminHelpArticle | null>(null)
  const articles = useAdminHelpArticles(filter, q, paging.page, paging.size, { audience: text(v.audience), updatedFrom: text(v.updatedFrom), updatedTo: text(v.updatedTo) })
  const remove = useDeleteHelpArticle()
  const total = articles.data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền soạn bài trợ giúp.')}</p>

  const items = articles.data?.items ?? []
  return (
    <ListPage>
      <ListHeader
        title={t('Bài trợ giúp')}
        count={total}
        hint={t('Khách và người bán đọc các bài này không cần đăng nhập. Bài nháp chỉ quản trị viên thấy.')}
        actions={
          <Button asChild size="sm">
            <Link to={consolePath('/help-articles/new')}>
              <PlusIcon />
              {t('Bài mới')}
            </Link>
          </Button>
        }
      />
      <ListToolbar
        views={FILTERS}
        view={filter}
        onView={(id) => {
          setFilter(id as HelpStatus | 'ALL_STATUSES')
          paging.reset()
        }}
        search={
          <ListSearch
            value={q}
            onChange={(x) => {
              setQ(x)
              paging.reset()
            }}
            placeholder={t('Tìm bài')}
          />
        }
        filters={
          <FilterPanel active={f.active} onReset={f.reset}>
            <FilterChoice label={t('Dành cho')} options={[{ value: 'ALL', label: t('Mọi người') }, { value: 'CUSTOMER', label: t('Khách') }, { value: 'SELLER', label: t('Người bán') }]} value={v.audience} onChange={(x) => f.set('audience', x)} />
            <FilterDates label={t('Sửa lần cuối')} from={v.updatedFrom} to={v.updatedTo} onChange={(a, b) => f.setMany({ updatedFrom: a, updatedTo: b })} />
          </FilterPanel>
        }
      />
      {articles.isError ? <FormError message={problemMessage(articles.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-full">{t('Tiêu đề')}</TableHead>
              <TableHead>{t('Dành cho')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Từ khoá')}</TableHead>
              <TableHead className="text-right">{t('Sửa lần cuối')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={articles.isPending} empty={!!articles.data && items.length === 0} cols={6} emptyText={q || f.active ? t('Không có bài nào khớp.') : t('Chưa có bài nào.')} />
            {items.map((a) => {
              const to = consolePath(`/help-articles/${a.id}`)
              return (
                <TableRow key={a.id} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell className="max-w-0">
                    <Link to={to} className="block truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      {a.title}
                    </Link>
                    <span className="block truncate text-caption text-muted-foreground">{a.body}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{AUDIENCE_LABEL[a.audience ?? ''] ?? a.audience}</TableCell>
                  <TableCell>
                    <StatusPill className={a.status === 'PUBLISHED' ? 'bg-success-subtle text-success-fg' : 'bg-warning-subtle text-warning-fg'}>{a.status === 'PUBLISHED' ? t('Đã đăng') : t('Nháp')}</StatusPill>
                  </TableCell>
                  <TableCell className="max-w-48 truncate text-muted-foreground">{(a.keywords ?? []).join(', ') || '—'}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(a.updatedAt)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="xs"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleting(a)
                      }}
                    >
                      {t('Xoá')}
                    </Button>
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>

      <UnansweredQuestions />

      <Dialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Xoá bài này?')}</DialogTitle>
            <DialogDescription>&quot;{deleting?.title}{t('" sẽ bị xoá hẳn, không hoàn tác được. Muốn tạm ẩn thì chuyển bài về nháp.')}</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Giữ lại')}</Button>
            </DialogClose>
            <Button
              disabled={remove.isPending}
              onClick={() => deleting?.id && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
            >
              {t('Xoá bài')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}

const draftOf = (a: AdminHelpArticle): HelpDraft => ({
  title: a.title ?? '',
  body: a.body ?? '',
  audience: (a.audience as HelpAudience) ?? 'ALL',
  keywords: a.keywords ?? [],
  status: (a.status as HelpStatus) ?? 'DRAFT',
})

/** /help-articles/new and /help-articles/:id: writing one article on a page of its own. */
export function AdminHelpArticleEditPage() {
  const { id } = useParams()
  const { session } = useSession()
  const article = useQuery({
    queryKey: [...HELP_KEY, 'admin', 'one', id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/help-center/articles/{id}', { params: { path: { id: id! } } })
      if (error || !data) throw error
      return data
    },
  })
  if (!session?.permissions.has('help-center:write')) return <p className="text-muted-foreground">{t('Bạn không có quyền soạn bài trợ giúp.')}</p>
  if (id && article.isPending) return <Skeleton className="h-96 max-w-3xl" />
  if (id && !article.data) return <FormError message={article.isError ? problemMessage(article.error) : t('Không tìm thấy bài.')} />
  return <ArticleEditor key={id ?? 'new'} initial={{ id: id ?? null, draft: id && article.data ? draftOf(article.data) : EMPTY }} />
}

function ArticleEditor({ initial }: { initial: { id: string | null; draft: HelpDraft } }) {
  const navigate = useNavigate()
  const onClose = () => navigate(consolePath('/help-articles'))
  const save = useSaveHelpArticle()
  const [draft, setDraft] = useState(initial.draft)
  const [keywords, setKeywords] = useState(initial.draft.keywords.join(', '))
  const valid = draft.title.trim().length > 0 && draft.body.trim().length > 0

  const submit = (status: HelpStatus) => {
    const list = keywords.split(',').map((k) => k.trim()).filter(Boolean)
    save.mutate({ id: initial.id, draft: { ...draft, keywords: list, status } }, { onSuccess: onClose })
  }

  return (
    <SubPage
      back={{ to: consolePath('/help-articles'), label: t('Bài trợ giúp') }}
      title={initial.id ? t('Sửa bài') : t('Bài mới')}
      description={t('Viết như đang trả lời một người đang cần giúp. Từ khoá giúp tìm bài; không cần dấu hay chữ hoa.')}
    >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="help-title">{t('Tiêu đề hoặc câu hỏi')}</Label>
            <Input id="help-title" value={draft.title} maxLength={200} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="help-body">{t('Nội dung trả lời')}</Label>
            <Textarea id="help-body" rows={14} value={draft.body} maxLength={10000} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>{t('Dành cho')}</Label>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('Dành cho')}>
              {(['ALL', 'CUSTOMER', 'SELLER'] as const).map((a) => (
                <Button key={a} type="button" role="radio" aria-checked={draft.audience === a} size="sm" variant={draft.audience === a ? 'default' : 'outline'} onClick={() => setDraft({ ...draft, audience: a })}>
                  {AUDIENCE_LABEL[a]}
                </Button>
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="help-keywords">{t('Từ khoá, cách nhau bằng dấu phẩy, tối đa 20')}</Label>
            <Input id="help-keywords" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder={t('hoàn tiền, khiếu nại')} />
          </div>
          {save.isError ? <FormError message={problemMessage(save.error)} /> : null}
        </div>
        <SubPageActions>
          <Button disabled={!valid || save.isPending} onClick={() => submit('PUBLISHED')}>
            {t('Đăng bài')}
          </Button>
          <Button variant="outline" disabled={!valid || save.isPending} onClick={() => submit('DRAFT')}>
            {t('Lưu nháp')}
          </Button>
          <Button variant="ghost" onClick={onClose}>
            {t('Huỷ')}
          </Button>
        </SubPageActions>
    </SubPage>
  )
}

/** What people asked the help-center chatbot in the last 30 days that no article answered: the articles or keywords to write next. */
function UnansweredQuestions() {
  const questions = useUnansweredQuestions(true)
  const items = questions.data ?? []
  return (
    <section className="flex flex-col gap-3" aria-labelledby="unanswered">
      <div>
        <h2 id="unanswered" className="text-title-3">{t('Câu hỏi chưa có câu trả lời')}</h2>
        <p className="text-body-sm text-muted-foreground">
          {t('Câu hỏi gửi trợ lý tự động trong 30 ngày qua mà không khớp bài nào. Viết thêm bài hoặc thêm từ khoá vào bài sẵn có để trả lời được.')}
        </p>
      </div>
      {questions.isPending ? <Skeleton className="h-20" /> : null}
      {questions.data && items.length === 0 ? <p className="text-body-sm text-muted-foreground">{t('Chưa có câu hỏi nào bị bỏ lỡ.')}</p> : null}
      <ul className="flex flex-col divide-y rounded-md border">
        {items.map((q) => (
          <li key={q.question} className="flex items-center justify-between gap-3 px-3 py-2 text-body-sm">
            <span className="min-w-0 flex-1 truncate">{q.question}</span>
            <span className="shrink-0 text-muted-foreground">
              {t('{v0} lần · {v1}', { v0: q.times ?? 1, v1: q.audience === 'SELLER' ? t('người bán') : t('khách') })}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
