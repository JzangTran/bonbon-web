import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { CONSEQUENCE } from '@/entities/performance'
import { usePenaltyAppeals, usePenaltyShops } from '@/entities/penalty'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { FormError } from '@/widgets/auth-shell'
import { consolePath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { bool, num, useFilters } from '@/shared/lib/use-filters'
import { FilterPanel, FilterRange, FilterYesNo } from '@/shared/ui/filter-panel'

type Tab = 'shops' | 'appeals'

const FILTERS = ['minPoints', 'maxPoints', 'appealPending'] as const

/** Shops with penalty points and the appeals waiting for a decision (manage-penalties.md). */
export function AdminPenaltiesPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('shop-penalty:read')
  const [tab, setTab] = useState<Tab>('shops')
  const paging = usePaging()
  const navigate = useNavigate()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const shops = usePenaltyShops(paging.page, allowed && tab === 'shops', paging.size, {
    minPoints: num(v.minPoints),
    maxPoints: num(v.maxPoints),
    appealPending: bool(v.appealPending),
  })
  const appeals = usePenaltyAppeals(paging.page, allowed && tab === 'appeals', paging.size)
  const current = tab === 'shops' ? shops : appeals
  const total = current.data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xem điểm phạt của các quán.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Điểm phạt các quán')} count={total} hint={t('Từ 6 điểm quán được đánh dấu để xem xét đình chỉ; hệ thống không bao giờ tự đình chỉ.')} />
      <ListToolbar
        views={[
          { id: 'shops', label: t('Quán có điểm'), count: tab === 'shops' ? total : undefined },
          { id: 'appeals', label: t('Kháng nghị chờ quyết'), count: tab === 'appeals' ? total : undefined },
        ]}
        view={tab}
        onView={(id) => {
          setTab(id as Tab)
          paging.reset()
        }}
        filters={
          tab === 'shops' ? (
            <FilterPanel active={f.active} onReset={f.reset}>
              <FilterRange label={t('Điểm phạt còn hiệu lực')} step={1} bounds={[0, 100]} min={v.minPoints} max={v.maxPoints} onChange={(a, b) => f.setMany({ minPoints: a, maxPoints: b })} />
              <FilterYesNo label={t('Kháng nghị')} yes={t('Đang chờ xét')} no={t('Không có')} value={v.appealPending} onChange={(x) => f.set('appealPending', x)} />
            </FilterPanel>
          ) : null
        }
      />
      {current.isError ? <FormError message={problemMessage(current.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        {tab === 'shops' ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Quán')}</TableHead>
                <TableHead className="text-right">{t('Điểm')}</TableHead>
                <TableHead>{t('Hệ quả')}</TableHead>
                <TableHead>{t('Cần chú ý')}</TableHead>
                <TableHead className="text-right">{t('Hạn chế từ')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <RowsState pending={shops.isPending} empty={!!shops.data && total === 0} cols={5} emptyText={f.active ? t('Không có quán nào khớp bộ lọc.') : t('Chưa có quán nào có điểm phạt.')} />
              {(shops.data?.items ?? []).map((shop) => {
                const consequence = CONSEQUENCE[shop.consequence ?? 'NONE'] ?? CONSEQUENCE.NONE
                const to = consolePath(`/penalties/${shop.vendorId}`)
                return (
                  <TableRow key={shop.vendorId} className="cursor-pointer" onClick={() => navigate(to)}>
                    <TableCell>
                      <Link to={to} className="font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                        {shop.name}
                      </Link>
                    </TableCell>
                    <TableCell className={cn('text-right font-medium tabular-nums', (shop.activePoints ?? 0) >= 6 ? 'text-danger-fg' : 'text-ink')}>{shop.activePoints}</TableCell>
                    <TableCell>
                      <StatusPill className={consequence.className}>{consequence.label}</StatusPill>
                    </TableCell>
                    <TableCell>
                      <span className="flex gap-1">
                        {shop.reviewFlagged ? <StatusPill className="bg-danger-subtle text-danger-fg">{t('Nên xem xét đình chỉ')}</StatusPill> : null}
                        {(shop.pendingAppeals ?? 0) > 0 ? <StatusPill className="bg-grey-100 text-ink">{t('{v0} kháng nghị chờ', { v0: shop.pendingAppeals })}</StatusPill> : null}
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{shop.restrictionStartsAt ? formatDateTime(shop.restrictionStartsAt) : '—'}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Quán')}</TableHead>
                <TableHead>{t('Lý do kháng nghị')}</TableHead>
                <TableHead className="text-right">{t('Điểm')}</TableHead>
                <TableHead className="text-right">{t('Đơn lỗi / tổng')}</TableHead>
                <TableHead className="text-right">{t('Chờ từ')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <RowsState pending={appeals.isPending} empty={!!appeals.data && total === 0} cols={5} emptyText={t('Không có kháng nghị nào đang chờ.')} />
              {(appeals.data?.items ?? []).map((a) => {
                const to = consolePath(`/penalties/${a.vendorId}`)
                return (
                  <TableRow key={a.penaltyId} className="cursor-pointer" onClick={() => navigate(to)}>
                    <TableCell>
                      <Link to={to} className="font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                        {a.vendorName}
                      </Link>
                    </TableCell>
                    <TableCell className="max-w-md truncate" title={a.appealReason}>
                      {a.appealReason}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{a.points}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {a.faultOrders ?? '–'} / {a.finishedOrders ?? '–'}
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(a.appealedAt)}</TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}
      </DenseTable>
    </ListPage>
  )
}
