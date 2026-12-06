import { useQuery } from '@tanstack/react-query'
import { useDeferredValue, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, StatusPill } from '@/shared/ui/list-page'
import { useSession } from '@/entities/session'
import { api, problemMessage } from '@/shared/api'
import { formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { bool, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel, FilterSelect, FilterSort, FilterYesNo } from '@/shared/ui/filter-panel'
import { useProvinces } from '@/entities/geo'

const TABS = [
  { status: 'PENDING', label: t('Chờ duyệt') },
  { status: 'REJECTED', label: t('Đã từ chối') },
  { status: 'APPROVED', label: t('Đã duyệt') },
  { status: 'ALL', label: t('Tất cả') },
] as const
type Status = (typeof TABS)[number]['status']

const BUSINESS_TYPE: Record<string, string> = { INDIVIDUAL: t('Cá nhân'), HOUSEHOLD: t('Hộ kinh doanh') }
const STATUS_LABEL: Record<string, string> = {
  PENDING: t('Chờ duyệt'),
  APPROVED: t('Đã duyệt'),
  REJECTED: t('Đã từ chối'),
  SUSPENDED: t('Đang bị khoá'),
}

const FILTERS = ['province', 'businessType', 'resubmitted', 'holderMatches', 'submittedFrom', 'submittedTo', 'sort'] as const

/** Submitted shop applications, oldest first (view-registration-requests.md); drafts never appear. */
export function ShopReviewQueuePage() {
  const { session } = useSession()
  const [status, setStatus] = useState<Status>('PENDING')
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const deferredQuery = useDeferredValue(query.trim())
  const f = useFilters(FILTERS)
  const v = f.values
  const provinces = useProvinces()
  const queue = useQuery({
    queryKey: ['admin', 'shop-review', status, deferredQuery, v],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/admin/merchant-approval/requests', {
        params: {
          query: {
            status,
            q: deferredQuery || undefined,
            province: text(v.province),
            businessType: text(v.businessType),
            resubmitted: bool(v.resubmitted),
            holderMatches: bool(v.holderMatches),
            submittedFrom: text(v.submittedFrom),
            submittedTo: text(v.submittedTo),
            sort: text(v.sort),
          },
        },
      })
      if (error || !data) throw error
      return data
    },
  })

  if (!session?.permissions.has('merchant-approval:read')) {
    return <p className="text-muted-foreground">{t('Bạn không có quyền duyệt cửa hàng.')}</p>
  }

  const items = queue.data ?? []
  return (
    <ListPage>
      <ListHeader title={t('Duyệt cửa hàng')} count={items.length} hint={t('Hồ sơ gửi sớm nhất ở trên cùng để không hồ sơ nào bị bỏ quên.')} />
      <ListToolbar
        views={TABS.map((x) => ({ id: x.status, label: x.label, count: x.status === status ? items.length : undefined }))}
        view={status}
        onView={(id) => setStatus(id as Status)}
        search={<ListSearch value={query} onChange={setQuery} placeholder={t('Tên quán, phường, tỉnh')} label={t('Tìm cửa hàng')} />}
        filters={
          <FilterPanel active={f.active} onReset={f.reset}>
            <FilterSelect label={t('Tỉnh, thành phố')} options={(provinces.data ?? []).map((p) => ({ value: p.name, label: p.name }))} value={v.province} onChange={(x) => f.set('province', x)} />
            <FilterChoice label={t('Loại hình')} options={[{ value: 'INDIVIDUAL', label: t('Cá nhân') }, { value: 'HOUSEHOLD', label: t('Hộ kinh doanh') }]} value={v.businessType} onChange={(x) => f.set('businessType', x)} />
            <FilterYesNo label={t('Lần gửi')} yes={t('Gửi lại sau từ chối')} no={t('Lần đầu')} value={v.resubmitted} onChange={(x) => f.set('resubmitted', x)} />
            <FilterYesNo label={t('Chủ tài khoản nhận tiền')} yes={t('Khớp giấy tờ')} no={t('Không khớp')} value={v.holderMatches} onChange={(x) => f.set('holderMatches', x)} />
            <FilterDates label={t('Ngày gửi')} from={v.submittedFrom} to={v.submittedTo} onChange={(a, b) => f.setMany({ submittedFrom: a, submittedTo: b })} />
            <FilterSort options={[{ value: 'oldest', label: t('Chờ lâu nhất trước') }, { value: 'newest', label: t('Mới gửi trước') }]} value={v.sort} onChange={(x) => f.set('sort', x)} />
          </FilterPanel>
        }
      />
      {queue.isError ? <FormError message={problemMessage(queue.error)} /> : null}
      <DenseTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Cửa hàng')}</TableHead>
              <TableHead>{t('Phường / Tỉnh')}</TableHead>
              <TableHead>{t('Loại hình')}</TableHead>
              <TableHead>{t('Gửi lúc')}</TableHead>
              <TableHead>{t('Lưu ý')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {queue.isPending
              ? Array.from({ length: 4 }, (_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={6}>
                      <Skeleton className="h-6" />
                    </TableCell>
                  </TableRow>
                ))
              : null}
            {queue.data?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  {status === 'PENDING' ? t('Không có hồ sơ nào đang chờ duyệt.') : t('Không có hồ sơ phù hợp.')}
                </TableCell>
              </TableRow>
            ) : null}
            {queue.data?.map(({ shop, resubmitted }) => (
              <TableRow key={shop?.vendorId} className="cursor-pointer" onClick={() => navigate(consolePath(`/shop-review/${shop?.vendorId}`))}>
                <TableCell className="font-semibold text-ink">{shop?.name ?? t('Chưa đặt tên')}</TableCell>
                <TableCell>{[shop?.ward, shop?.province].filter(Boolean).join(', ') || '—'}</TableCell>
                <TableCell>{shop?.businessType ? BUSINESS_TYPE[shop.businessType] : '—'}</TableCell>
                <TableCell title={shop?.submittedAt}>{formatRelative(shop?.submittedAt)}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1">
                    {resubmitted && shop?.status === 'PENDING' ? <StatusPill className="bg-info-subtle text-info-fg">{t('Gửi lại sau từ chối')}</StatusPill> : null}
                    {shop?.payoutHolderMatchesIdentity === false ? (
                      <StatusPill className="bg-warning-subtle text-warning-fg">{t('Tên chủ TK ≠ CCCD')}</StatusPill>
                    ) : null}
                    {status === 'ALL' && shop?.status ? (
                      <StatusPill className="bg-grey-100 text-ink">{STATUS_LABEL[shop.status] ?? shop.status}</StatusPill>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <Button asChild variant="link" size="sm">
                    <Link to={consolePath(`/shop-review/${shop?.vendorId}`)}>{t('Xem hồ sơ')}</Link>
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}
