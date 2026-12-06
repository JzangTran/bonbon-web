import { CopyButton } from '@/shared/ui/copy-button'
import { useState } from 'react'
import { useCompleteRefund, useFailRefund, useRefunds, type RefundRow } from '@/entities/refund'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { formatDateTime, formatRelative, formatVnd } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, ListSearch, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { num, text, useFilters } from '@/shared/lib/use-filters'
import { FilterChoice, FilterDates, FilterPanel, FilterRange } from '@/shared/ui/filter-panel'

const TABS = [
  { id: 'OPEN', label: t('Cần xử lý') },
  { id: 'COMPLETED', label: t('Đã xong') },
  { id: 'ALL', label: t('Tất cả, để đối soát') },
] as const
type Tab = (typeof TABS)[number]['id']

const STATUS: Record<string, { label: string; className: string }> = {
  REQUESTED: { label: t('Chờ chuyển khoản'), className: 'bg-warning-subtle text-warning-fg' },
  NEEDS_DESTINATION: { label: t('Chờ khách nhập tài khoản'), className: 'bg-info-subtle text-info-fg' },
  PROCESSING: { label: t('Đang hoàn qua MoMo'), className: 'bg-info-subtle text-info-fg' },
  COMPLETED: { label: t('Đã hoàn'), className: 'bg-success-subtle text-success-fg' },
  FAILED: { label: t('Thất bại'), className: 'bg-danger-subtle text-danger-fg' },
}
const REASON: Record<string, string> = {
  ORDER_CLOSED: t('Đơn đã thanh toán bị huỷ hoặc từ chối'),
  LATE_PAYMENT: t('Tiền đến sau khi đơn đã đóng'),
  CASE_UPHELD: t('Khiếu nại được chấp nhận'),
}

const FILTERS = ['q', 'mode', 'reason', 'minAmount', 'maxAmount', 'createdFrom', 'createdTo'] as const
const EMPTY = Object.fromEntries(FILTERS.map((k) => [k, '']))
const MODE_OPTIONS = [
  { value: 'MANUAL', label: t('Chuyển khoản tay') },
  { value: 'GATEWAY', label: t('Qua cổng thanh toán') },
]
const REASON_OPTIONS = [
  { value: 'ORDER_CLOSED', label: t('Đơn không thành') },
  { value: 'LATE_PAYMENT', label: t('Tiền đến sau khi đơn đóng') },
  { value: 'CASE_UPHELD', label: t('Khiếu nại được chấp nhận') },
]

/** Refunds MoMo could not send back, waiting for a bank transfer (process-refund.md); also the month-end sheet. */
export function AdminRefundsPage() {
  const { session } = useSession()
  const allowed = !!session?.permissions.has('refund:process')
  const [tab, setTab] = useState<Tab>('OPEN')
  const paging = usePaging()
  const f = useFilters(FILTERS, paging.reset)
  const v = f.values
  const refunds = useRefunds(tab, paging.page, allowed, paging.size, {
    q: text(v.q),
    mode: text(v.mode),
    reason: text(v.reason),
    minAmount: num(v.minAmount),
    maxAmount: num(v.maxAmount),
    createdFrom: text(v.createdFrom),
    createdTo: text(v.createdTo),
  })
  const complete = useCompleteRefund()
  const fail = useFailRefund()
  const [paying, setPaying] = useState<RefundRow | null>(null)
  const [reference, setReference] = useState('')
  const [bouncing, setBouncing] = useState<RefundRow | null>(null)
  const [reason, setReason] = useState('')
  const data = refunds.data
  const items = data?.items ?? []
  const total = data?.total ?? 0

  if (!allowed) return <p className="text-muted-foreground">{t('Bạn không có quyền xử lý hoàn tiền.')}</p>

  return (
    <ListPage>
      <ListHeader title={t('Hoàn tiền')} count={total} hint={t('Chuyển đúng số tiền tới tài khoản khách nhập, rồi ghi mã giao dịch của ngân hàng.')} />
      <ListToolbar
        views={TABS.map((x) => ({ id: x.id, label: x.label, count: x.id === tab ? total : undefined }))}
        view={tab}
        onView={(id) => {
          setTab(id as Tab)
          paging.reset()
        }}
        search={<ListSearch value={v.q} onChange={(x) => f.set('q', x)} placeholder={t('Số đơn, chủ tài khoản')} />}
        filters={
          <FilterPanel active={f.active - (v.q ? 1 : 0)} onReset={() => f.setMany({ ...EMPTY, q: v.q })}>
            <FilterChoice label={t('Cách hoàn')} options={MODE_OPTIONS} value={v.mode} onChange={(x) => f.set('mode', x)} />
            <FilterChoice label={t('Lý do')} options={REASON_OPTIONS} value={v.reason} onChange={(x) => f.set('reason', x)} />
            <FilterRange label={t('Số tiền')} unit="đ" step={1000} min={v.minAmount} max={v.maxAmount} onChange={(a, b) => f.setMany({ minAmount: a, maxAmount: b })} />
            <FilterDates label={t('Ngày tạo')} from={v.createdFrom} to={v.createdTo} onChange={(a, b) => f.setMany({ createdFrom: a, createdTo: b })} />
          </FilterPanel>
        }
      />
      {refunds.isError ? <FormError message={problemMessage(refunds.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead className="text-right">{t('Số tiền')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Cách hoàn')}</TableHead>
              <TableHead>{t('Lý do')}</TableHead>
              <TableHead>{t('Tài khoản nhận')}</TableHead>
              <TableHead>{t('Mã giao dịch')}</TableHead>
              <TableHead className="text-right">{t('Tạo lúc')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={refunds.isPending} empty={!!data && items.length === 0} cols={9} emptyText={f.active ? t('Không có khoản hoàn nào khớp bộ lọc.') : t('Không có khoản hoàn nào ở mục này.')} />
            {items.map((refund) => {
              const status = STATUS[refund.status ?? ''] ?? { label: refund.status ?? '', className: '' }
              const d = refund.destination
              return (
                <TableRow key={refund.id}>
                  <TableCell className="font-medium text-ink">#{refund.orderNumber}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatVnd(refund.amount)}</TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                    {refund.failureReason ? (
                      <span className="ml-1.5 text-caption text-warning-fg" title={refund.failureReason}>
                        {t('lần trước lỗi')}
                      </span>
                    ) : null}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {refund.mode === 'GATEWAY' ? 'MoMo' : t('Chuyển khoản')}
                    {refund.gatewayResultCode ? <span className="text-caption"> · {refund.gatewayResultCode}</span> : null}
                  </TableCell>
                  <TableCell className="max-w-56 truncate" title={REASON[refund.reason ?? ''] ?? refund.reason}>
                    {REASON[refund.reason ?? ''] ?? refund.reason}
                  </TableCell>
                  <TableCell>
                    {d ? (
                      <span className="flex items-center gap-1">
                        <span className="max-w-56 truncate" title={`${d.accountName} · ${d.bankName}`}>
                          <span className="font-medium tabular-nums">{d.accountNumber}</span>
                          <span className="text-muted-foreground"> · {d.accountName} · {d.bankName}</span>
                        </span>
                        <CopyButton value={d.accountNumber ?? ''} label={t('Sao chép số tài khoản')} iconOnly variant="ghost" />
                      </span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{refund.bankReference ?? '—'}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums" title={formatDateTime(refund.createdAt)}>
                    {formatRelative(refund.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {refund.mode === 'MANUAL' && refund.status === 'REQUESTED' ? (
                      <span className="flex justify-end gap-1.5">
                        <Button
                          size="xs"
                          onClick={() => {
                            setReference('')
                            setPaying(refund)
                          }}
                        >
                          {t('Đã chuyển')}
                        </Button>
                        <Button
                          size="xs"
                          variant="outline"
                          onClick={() => {
                            setReason('')
                            setBouncing(refund)
                          }}
                        >
                          {t('Không được')}
                        </Button>
                      </span>
                    ) : null}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>

      <Dialog open={paying !== null} onOpenChange={(open) => (open ? undefined : setPaying(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Xác nhận đã chuyển ')}{formatVnd(paying?.amount)}</DialogTitle>
            <DialogDescription>
              {t('Tới ')}{paying?.destination?.accountName} · {paying?.destination?.bankName} · {paying?.destination?.accountNumber}{t('. Tên chủ tài khoản trên kết quả chuyển phải khớp.')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="bank-reference">{t('Mã giao dịch của ngân hàng')}</Label>
            <Input id="bank-reference" value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} />
            <p className="text-caption text-muted-foreground">{t('Mỗi mã chỉ dùng cho một khoản hoàn; mã đã dùng sẽ bị từ chối.')}</p>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={reference.trim().length < 3 || complete.isPending}
              onClick={() => {
                if (paying?.id) complete.mutate({ id: paying.id, bankReference: reference }, { onSuccess: () => setPaying(null) })
              }}
            >
              {t('Xác nhận')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={bouncing !== null} onOpenChange={(open) => (open ? undefined : setBouncing(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Chuyển khoản không được?')}</DialogTitle>
            <DialogDescription>{t('Tài khoản đã nhập sẽ bị xoá và khách được yêu cầu nhập tài khoản khác. Lý do hiện cho khách.')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="fail-reason">{t('Lý do')}</Label>
            <Textarea id="fail-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Ví dụ: tài khoản đã đóng, sai số tài khoản')} />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={reason.trim().length === 0 || fail.isPending}
              onClick={() => {
                if (bouncing?.id) fail.mutate({ id: bouncing.id, reason }, { onSuccess: () => setBouncing(null) })
              }}
            >
              {t('Báo thất bại')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}
