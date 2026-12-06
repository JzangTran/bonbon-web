import { PlusIcon } from 'lucide-react'
import { Fragment } from 'react'
import { Link, useNavigate } from 'react-router'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { LEGAL_STATUS, LEGAL_TYPES, useLegalVersions, type LegalVersion } from '@/entities/legal-document'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { intlLocale, t } from '@/shared/i18n'
import { useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterPanel, FilterYesNo } from '@/shared/ui/filter-panel'

const FILTERS = ['type', 'status', 'reaccept'] as const

/** Every version of each legal document with how many accounts accepted it (manage-legal-documents.md). */
export function AdminLegalDocumentsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('legal-document:write')
  const versions = useLegalVersions(allowed)
  const f = useFilters(FILTERS)
  const navigate = useNavigate()
  const v = f.values

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền quản lý văn bản pháp lý.')}</p>

  const all = versions.data?.items ?? []
  const shown = all.filter((x) => (!v.status || x.status === v.status) && (!v.reaccept || String(!!x.requiresReacceptance) === v.reaccept))
  return (
    <ListPage>
      <ListHeader title={t('Văn bản pháp lý')} count={all.length} hint={t('Phiên bản đã đăng không sửa được; muốn đổi thì đăng phiên bản mới. Thay đổi quan trọng cần báo trước và người dùng phải đồng ý lại.')} />
      <ListToolbar
        views={[{ id: '', label: t('Tất cả') }, ...LEGAL_TYPES.map((x) => ({ id: x.id, label: x.label }))]}
        view={v.type}
        onView={(id) => f.set('type', id)}
        filters={
          <FilterPanel active={f.active - (v.type ? 1 : 0)} onReset={() => f.setMany({ status: '', reaccept: '' })}>
            <FilterChoice label={t('Trạng thái')} options={Object.entries(LEGAL_STATUS).map(([value, x]) => ({ value, label: x.label }))} value={v.status} onChange={(x) => f.set('status', x)} />
            <FilterYesNo label={t('Phải đồng ý lại')} yes={t('Có')} no={t('Không')} value={v.reaccept} onChange={(x) => f.set('reaccept', x)} />
          </FilterPanel>
        }
      />
      {versions.isError ? <FormError message={problemMessage(versions.error)} /> : null}
      <DenseTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Phiên bản')}</TableHead>
              <TableHead className="w-full">{t('Tiêu đề')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="text-right">{t('Hiệu lực')}</TableHead>
              <TableHead className="text-right">{t('Đã đồng ý')}</TableHead>
              <TableHead className="text-right">{t('Chưa')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={versions.isPending} empty={false} cols={6} emptyText="" />
            {versions.data
              ? LEGAL_TYPES.filter((x) => !v.type || x.id === v.type).map((type) => {
                  const ofType = all.filter((x) => x.type === type.id)
                  const hasDraft = ofType.some((x) => x.status === 'DRAFT')
                  const rows = shown.filter((x) => x.type === type.id)
                  return (
                    <Fragment key={type.id}>
                      <TableRow className="bg-grey-50 hover:bg-grey-50">
                        <TableCell colSpan={6} className="py-1.5">
                          <span className="flex items-center justify-between gap-3">
                            <span>
                              <span className="font-semibold text-ink">{type.label}</span>
                              <span className="ml-2 text-caption text-muted-foreground">{t('Áp dụng cho: ')}{type.audience}</span>
                            </span>
                            {hasDraft ? (
                              <span className="text-caption text-muted-foreground">{t('Đang có một bản nháp')}</span>
                            ) : (
                              <Button asChild size="xs" variant="ghost">
                                <Link to={consolePath(`/legal-documents/new?type=${type.id}`)}>
                                  <PlusIcon />
                                  {t('Phiên bản mới')}
                                </Link>
                              </Button>
                            )}
                          </span>
                        </TableCell>
                      </TableRow>
                      {rows.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} className="text-muted-foreground">
                            {ofType.length ? t('Không có phiên bản nào khớp bộ lọc.') : t('Chưa có phiên bản nào.')}
                          </TableCell>
                        </TableRow>
                      ) : null}
                      {rows.map((x) => (
                        <VersionRow key={x.id} v={x} onOpen={() => navigate(consolePath(`/legal-documents/${x.id}`))} />
                      ))}
                    </Fragment>
                  )
                })
              : null}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}

function VersionRow({ v, onOpen }: { v: LegalVersion; onOpen: () => void }) {
  const status = LEGAL_STATUS[v.status ?? ''] ?? { label: v.status ?? '', className: '' }
  const counted = v.status !== 'DRAFT'
  return (
    <TableRow className="cursor-pointer" onClick={onOpen}>
      <TableCell className="tabular-nums">{v.version}</TableCell>
      <TableCell className="max-w-0">
        <Link to={consolePath(`/legal-documents/${v.id}`)} className="block truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
          {v.title}
        </Link>
        {v.cancelReason ? <span className="block truncate text-caption text-muted-foreground">{t('Lý do huỷ: ')}{v.cancelReason}</span> : null}
      </TableCell>
      <TableCell>
        <span className="flex gap-1">
          <StatusPill className={status.className}>{status.label}</StatusPill>
          {v.requiresReacceptance ? <StatusPill className="bg-accent-subtle text-primary-ink">{t('Phải đồng ý lại')}</StatusPill> : null}
        </span>
      </TableCell>
      <TableCell className="text-right text-muted-foreground tabular-nums">{v.effectiveAt ? formatDateTime(v.effectiveAt) : '—'}</TableCell>
      <TableCell className="text-right tabular-nums">{counted ? (v.accepted ?? 0).toLocaleString(intlLocale) : '—'}</TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">{counted ? (v.pending ?? 0).toLocaleString(intlLocale) : '—'}</TableCell>
    </TableRow>
  )
}
