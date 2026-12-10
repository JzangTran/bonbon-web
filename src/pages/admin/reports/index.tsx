import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useSession } from '@/entities/session'
import { ReasonsPanel } from './reasons-panel'
import {
  DECISION_LABEL,
  REASON_LABEL,
  TARGET_LABEL,
  useModerationTerms,
  useReportReasons,
  useReports,
  useTermActions,
  type ReportStatus,
} from '@/entities/report'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'
import { Pagination } from '@/shared/ui/pagination'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { bool, text, useFilters } from '@/shared/lib/use-filters'
import { FilterCheck, FilterChoice, FilterDates, FilterPanel, FilterYesNo } from '@/shared/ui/filter-panel'

type Tab = ReportStatus | 'TERMS' | 'REASONS'
const TABS: { id: Tab; label: string }[] = [
  { id: 'OPEN', label: t('Cần xử lý') },
  { id: 'ACTIONED', label: t('Đã xử lý') },
  { id: 'DISMISSED', label: t('Không vi phạm') },
  { id: 'REASONS', label: t('Lý do báo cáo') },
  { id: 'TERMS', label: t('Từ bị che') },
]
const TYPES = ['MESSAGE', 'REVIEW', 'REVIEW_RESPONSE', 'SHOP']

const FILTERS = ['type', 'reasonCode', 'reporterSide', 'overdue', 'contested', 'createdFrom', 'createdTo'] as const

/** Reports of messages, reviews, replies and shops waiting for a decision (review-reports.md), and the chat word list. */
export function AdminReportsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('report:read')
  const [tab, setTab] = useState<Tab>('OPEN')
  const paging = usePaging()
  const navigate = useNavigate()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const listing = tab !== 'TERMS' && tab !== 'REASONS'
  const reports = useReports(listing ? tab : 'OPEN', text(v.type), paging.page, allowed && listing, paging.size, {
    reasonCode: text(v.reasonCode),
    reporterSide: text(v.reporterSide),
    overdue: bool(v.overdue),
    contested: bool(v.contested),
    createdFrom: text(v.createdFrom),
    createdTo: text(v.createdTo),
  })
  const items = reports.data?.items ?? []
  // the reasons now live in the database; the fixed labels cover codes switched off or removed since
  const kept = useReportReasons(allowed && !!session?.permissions.has('report:decide'))
  const reasonOptions = [
    ...(kept.data ?? Object.entries(REASON_LABEL).filter(([c]) => c !== 'OTHER').map(([code, label]) => ({ code, label }))).map((r) => ({ value: r.code, label: r.label })),
    { value: 'OTHER', label: t('Khác') },
  ]
  const total = reports.data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem báo cáo vi phạm.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Báo cáo vi phạm')} count={listing ? total : undefined} hint={t('Báo cáo không tự ẩn hay phạt ai; bạn quyết định kèm lý do. Mục tiêu: xử lý trong 24 giờ.')} />
      <ListToolbar
        views={TABS.map((x) => ({ id: x.id, label: x.label, count: x.id === tab && listing ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as Tab)
          paging.reset()
        }}
        filters={
          !listing ? null : (
            <FilterPanel active={f.active} onReset={f.reset}>
              <FilterChoice label={t('Loại nội dung')} options={TYPES.map((x) => ({ value: x, label: TARGET_LABEL[x] ?? x }))} value={v.type} onChange={(x) => f.set('type', x)} />
              <FilterChoice label={t('Lý do')} options={reasonOptions} value={v.reasonCode} onChange={(x) => f.set('reasonCode', x)} />
              <FilterChoice label={t('Người báo cáo')} options={[{ value: 'CUSTOMER', label: t('Khách') }, { value: 'SELLER', label: t('Quán') }]} value={v.reporterSide} onChange={(x) => f.set('reporterSide', x)} />
              <FilterCheck label={t('Chỉ báo cáo quá 24 giờ chưa xử lý')} value={v.overdue} onChange={(x) => f.set('overdue', x)} />
              <FilterYesNo label={t('Khiếu nại lại quyết định')} yes={t('Có')} no={t('Không')} value={v.contested} onChange={(x) => f.set('contested', x)} />
              <FilterDates label={t('Ngày gửi')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
            </FilterPanel>
          )
        }
      />
      {tab === 'TERMS' ? (
        <TermsPanel canEdit={!!session?.permissions.has('moderation:write')} />
      ) : tab === 'REASONS' ? (
        <ReasonsPanel canEdit={!!session?.permissions.has('report:decide')} />
      ) : (
        <>
          {reports.isError ? <FormError message={problemMessage(reports.error)} /> : null}
          <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('Loại')}</TableHead>
                  <TableHead className="w-full">{t('Nội dung bị báo cáo')}</TableHead>
                  <TableHead>{t('Lý do')}</TableHead>
                  <TableHead>{t('Cần chú ý')}</TableHead>
                  <TableHead>{t('Quyết định')}</TableHead>
                  <TableHead className="text-right">{t('Gửi lúc')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <RowsState pending={reports.isPending} empty={!!reports.data && items.length === 0} cols={6} emptyText={f.active ? t('Không có báo cáo nào khớp bộ lọc.') : t('Không có báo cáo nào ở mục này.')} />
                {items.map((r) => {
                  const to = consolePath(`/reports/${r.id}`)
                  return (
                    <TableRow key={r.id} className="cursor-pointer" onClick={() => navigate(to)}>
                      <TableCell className="text-muted-foreground">{TARGET_LABEL[r.targetType ?? ''] ?? r.targetType}</TableCell>
                      <TableCell className="max-w-0">
                        <Link to={to} className="block truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                          {r.targetLabel}
                        </Link>
                      </TableCell>
                      <TableCell>{r.reasonLabel ?? REASON_LABEL[r.reasonCode ?? ''] ?? r.reasonCode}</TableCell>
                      <TableCell>
                        <span className="flex gap-1">
                          {r.overdue ? <StatusPill className="bg-danger-subtle text-danger-fg">{t('Quá 24 giờ')}</StatusPill> : null}
                          {r.contested ? <StatusPill className="bg-warning-subtle text-warning-fg">{t('Bị khiếu nại lại')}</StatusPill> : null}
                        </span>
                      </TableCell>
                      <TableCell className="text-muted-foreground">{r.decisionCode ? (DECISION_LABEL[r.decisionCode] ?? r.decisionCode) : '—'}</TableCell>
                      <TableCell className="text-right text-muted-foreground tabular-nums">{r.status === 'OPEN' ? formatRelative(r.createdAt) : formatDateTime(r.createdAt)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </DenseTable>
        </>
      )}
    </ListPage>
  )
}

/** The word list: matched on letters without accents too, masked only in what the reader sees. */
function TermsPanel({ canEdit }: { canEdit: boolean }) {
  const terms = useModerationTerms(canEdit)
  const { add, toggle, remove } = useTermActions()
  const [term, setTerm] = useState('')
  if (!canEdit) return <p className="text-muted-foreground">{t('Cần quyền moderation:write để quản lý danh sách từ.')}</p>
  const valid = term.trim().length >= 2 && term.trim().length <= 50
  return (
    <div className="flex flex-col gap-4">
      <p className="text-body-sm text-muted-foreground">
        {t('Từ hoặc cụm từ trong danh sách bị thay bằng *** trong tin nhắn người nhận đọc, kể cả khi gõ không dấu. Tin gốc vẫn được lưu. Đây là bộ lọc tối thiểu, không thay cho báo cáo.')}
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (valid) add.mutate(term.trim(), { onSuccess: () => setTerm('') })
        }}
      >
        <Input value={term} maxLength={50} placeholder={t('Thêm từ, 2–50 ký tự')} aria-label={t('Từ cần che')} onChange={(e) => setTerm(e.target.value)} />
        <Button type="submit" disabled={!valid || add.isPending}>
          {t('Thêm')}
        </Button>
      </form>
      {terms.isPending ? <Skeleton className="h-20" /> : null}
      {terms.data && terms.data.length === 0 ? <p className="text-body-sm text-muted-foreground">{t('Danh sách đang trống.')}</p> : null}
      <ul className="flex flex-col divide-y rounded-md border">
        {(terms.data ?? []).map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-3 px-3 py-2">
            <span className={x.active ? '' : 'text-muted-foreground line-through'}>{x.term}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={toggle.isPending} onClick={() => toggle.mutate({ id: x.id ?? '', active: !x.active })}>
                {x.active ? t('Tắt') : t('Bật')}
              </Button>
              <Button size="sm" variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate(x.id ?? '')}>
                {t('Xoá')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
