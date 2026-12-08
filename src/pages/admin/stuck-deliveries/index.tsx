import { useState } from 'react'
import { Link } from 'react-router'
import { useAdminOrder } from '@/entities/lookup'
import { useSession } from '@/entities/session'
import { useCancelStuckDelivery, useStuckDeliveries, type StuckDelivery } from '@/entities/stuck-delivery'
import { problemMessage } from '@/shared/api'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatDateTime, formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Label } from '@/shared/ui/label'
import { DenseTable, ListHeader, ListPage, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { cn } from '@/shared/lib/utils'
import { DetailPane, useOpenRecord } from '@/shared/ui/workspace-slots'
import { AdminOrderDetail } from '@/widgets/admin-order'

const REASONS: Record<string, string> = {
  VEHICLE: t('Xe hỏng'),
  ACCIDENT: t('Tai nạn'),
  TRAFFIC: t('Kẹt đường'),
  WEATHER: t('Thời tiết xấu'),
  LOST: t('Không tìm thấy địa chỉ'),
  OTHER: t('Lý do khác'),
}

const clock = new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit' })
const at = (iso?: string) => (iso ? clock.format(new Date(iso)) : '—')

/**
 * Orders on their way long past their expected time with nothing done about them (backend#211): call the shop first; when it cannot
 * deliver or does not answer, cancel for the customer, who is refunded in full while the shop carries the failure.
 */
export function AdminStuckDeliveriesPage() {
  const { session } = useSession()
  const canRead = !!session?.permissions.has('admin-order:read')
  const canCancel = !!session?.permissions.has('admin-order:write')
  const list = useStuckDeliveries(canRead)
  const cancel = useCancelStuckDelivery()
  const pane = useOpenRecord('order')
  const [cancelling, setCancelling] = useState<StuckDelivery | null>(null)
  const [reason, setReason] = useState('')
  const items = list.data ?? []

  if (!canRead) return <p className="text-muted-foreground">{t('Bạn không có quyền xem đơn hàng.')}</p>

  return (
    <ListPage>
      <ListHeader
        title={t('Đơn giao bị kẹt')}
        count={items.length}
        hint={t('Đơn đang giao trễ nhiều mà quán chưa giao xong, chưa báo giờ mới. Gọi quán trước; không giao được thì huỷ giúp khách.')}
      />
      {list.isError ? <FormError message={problemMessage(list.error)} /> : null}
      <DenseTable>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead>{t('Quán')}</TableHead>
              <TableHead>{t('Giao đi')}</TableHead>
              <TableHead>{t('Dự kiến tới')}</TableHead>
              <TableHead className="text-right">{t('Trễ')}</TableHead>
              <TableHead>{t('Quán báo')}</TableHead>
              <TableHead>{t('Vị trí người giao')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={list.isPending} empty={!!list.data && items.length === 0} cols={8} emptyText={t('Không có đơn nào bị kẹt.')} />
            {items.map((o) => (
              <TableRow key={o.orderId} className={cn('cursor-pointer', pane.id === o.orderId && 'bg-grey-100')} onClick={() => pane.open(o.orderId ?? '')}>
                <TableCell className="font-medium text-ink">
                  <Link to={pane.href(o.orderId ?? '')} className="hover:underline" onClick={(e) => e.stopPropagation()}>
                    #{o.orderNumber}
                  </Link>
                </TableCell>
                <TableCell className="max-w-48 truncate">
                  <Link to={consolePath(`/merchants?shop=${o.vendorId}`)} className="hover:underline" title={o.vendorName} onClick={(e) => e.stopPropagation()}>
                    {o.vendorName}
                  </Link>
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums" title={formatDateTime(o.outForDeliveryAt)}>
                  {at(o.outForDeliveryAt)}
                </TableCell>
                <TableCell className="tabular-nums">{at(o.expectedBy)}</TableCell>
                <TableCell className="text-right">
                  <StatusPill className="bg-danger-subtle text-danger-fg">{t('{v0} phút', { v0: o.minutesLate ?? 0 })}</StatusPill>
                </TableCell>
                <TableCell className="max-w-56 truncate" title={o.incident?.note ?? undefined}>
                  {o.incident ? (
                    <>
                      {REASONS[o.incident.reason ?? ''] ?? o.incident.reason}
                      {o.incident.note ? <span className="text-muted-foreground"> · {o.incident.note}</span> : null}
                    </>
                  ) : (
                    <span className="text-muted-foreground">{t('Chưa báo gì')}</span>
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground" title={formatDateTime(o.courierLastSeen)}>
                  {o.courierLastSeen ? formatRelative(o.courierLastSeen) : t('Không chia sẻ')}
                </TableCell>
                <TableCell className="text-right">
                  {canCancel ? (
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={(e) => {
                        e.stopPropagation()
                        setReason('')
                        setCancelling(o)
                      }}
                    >
                      {t('Huỷ giúp khách')}
                    </Button>
                  ) : null}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </DenseTable>

      {pane.id ? (
        <DetailPane title={<OrderTitle id={pane.id} />} mode={pane.mode} onModeChange={pane.setMode} onClose={pane.close} pageHref={consolePath(`/lookup/orders/${pane.id}`)}>
          <AdminOrderDetail id={pane.id} />
        </DetailPane>
      ) : null}

      <Dialog open={cancelling !== null} onOpenChange={(open) => (open ? undefined : setCancelling(null))}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Huỷ đơn #{v0} giúp khách?', { v0: cancelling?.orderNumber })}</DialogTitle>
            <DialogDescription>
              {t('Tiền khách trả trước được hoàn đủ, lần huỷ tính vào tỷ lệ đơn lỗi của quán. Khách và quán nhận thông báo; lý do ghi vào lịch sử đơn.')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="stuck-reason">{t('Lý do')}</Label>
            <Textarea id="stuck-reason" rows={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t('Ví dụ: không liên lạc được quán, quán xác nhận không giao được')} />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Quay lại')}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={reason.trim().length === 0 || cancel.isPending}
              onClick={() => {
                if (cancelling?.orderId) cancel.mutate({ id: cancelling.orderId, reason }, { onSuccess: () => setCancelling(null) })
              }}
            >
              {t('Huỷ đơn')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}

function OrderTitle({ id }: { id: string }) {
  const n = useAdminOrder(id).data?.number
  return (
    <>
      {t('Đơn giao bị kẹt')} <span className="px-1">/</span> <span className="text-ink">{n ? `#${n}` : '…'}</span>
    </>
  )
}
