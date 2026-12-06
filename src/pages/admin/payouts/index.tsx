import { useState } from 'react'
import { usePayPayout, usePayoutQueue, type PayoutQueueRow } from '@/entities/payout'
import { useSession } from '@/entities/session'
import { problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { formatDateTime, formatRelative, formatVnd } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { CopyButton } from '@/shared/ui/copy-button'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { DenseTable, ListHeader, ListPage, ListToolbar, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Pagination } from '@/shared/ui/pagination'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { usePaging } from '@/shared/lib/use-paging'
import { FormError } from '@/widgets/auth-shell'

const TABS = [
  { id: 'REQUESTED', label: t('Cần chuyển') },
  { id: 'PAID', label: t('Đã chuyển') },
  { id: 'ALL', label: t('Tất cả') },
] as const
type Tab = (typeof TABS)[number]['id']

const STATUS: Record<string, { label: string; className: string }> = {
  REQUESTED: { label: t('Chờ chuyển'), className: 'bg-warning-subtle text-warning-fg' },
  PAID: { label: t('Đã chuyển'), className: 'bg-success-subtle text-success-fg' },
  CANCELLED: { label: t('Quán đã huỷ'), className: 'bg-grey-100 text-text-secondary' },
}

/** The payout requests of the shops: bonbon sends each bank transfer by hand, then records its bank reference here. */
export function AdminPayoutsPage() {
  const { session } = useSession()
  const [tab, setTab] = useState<Tab>('REQUESTED')
  const paging = usePaging()
  const queue = usePayoutQueue(tab, paging.page, paging.size, session?.permissions.has('settlement:read') ?? false)
  const pay = usePayPayout()
  const [paying, setPaying] = useState<PayoutQueueRow | null>(null)
  const [reference, setReference] = useState('')
  const rows = queue.data?.items ?? []
  const canWrite = session?.permissions.has('settlement:write') ?? false

  return (
    <ListPage>
      <ListHeader title={t('Chi trả cho quán')} hint={t('Chuyển khoản theo từng yêu cầu rồi nhập mã giao dịch; sổ cái của quán tự ghi khoản chi trả.')} />
      {queue.isError ? <FormError message={problemMessage(queue.error)} /> : null}
      <ListToolbar
        views={TABS.map((x) => ({ id: x.id, label: x.label }))}
        view={tab}
        onView={(id) => {
          setTab(id as Tab)
          paging.reset()
        }}
      />
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={queue.data?.total ?? 0} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t('Quán')}</TableHead>
              <TableHead className="text-right">{t('Số tiền')}</TableHead>
              <TableHead>{t('Tài khoản nhận')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead className="text-right">{t('Yêu cầu')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('Thao tác')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={queue.isPending} empty={!!queue.data && rows.length === 0} cols={6} emptyText={t('Không có yêu cầu nào.')} />
            {rows.map((p) => {
              const status = STATUS[p.status ?? ''] ?? { label: p.status ?? '', className: '' }
              return (
                <TableRow key={p.id}>
                  <TableCell className="font-medium text-ink">{p.shopName}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatVnd(p.amount)}</TableCell>
                  <TableCell className="text-body-sm">
                    {p.account ? (
                      <span className="flex items-center gap-1">
                        {p.account.holderName} · {p.account.bankName} · <span className="tabular-nums">{p.account.accountNumber}</span>
                        <CopyButton iconOnly value={p.account.accountNumber ?? ''} label={t('Sao chép số tài khoản')} />
                      </span>
                    ) : (
                      <span className="text-muted-foreground">{t('Chưa có tài khoản')}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                    {p.source === 'SCHEDULE' ? <span className="ml-1.5 text-caption text-muted-foreground">{t('theo lịch')}</span> : null}
                  </TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums" title={formatDateTime(p.requestedAt)}>
                    {formatRelative(p.requestedAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {p.status === 'REQUESTED' && canWrite ? (
                      <Button
                        size="xs"
                        onClick={() => {
                          setReference('')
                          setPaying(p)
                        }}
                      >
                        {t('Đã chuyển')}
                      </Button>
                    ) : p.bankReference ? (
                      <span className="text-caption text-muted-foreground">{p.bankReference}</span>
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
              {t('Tới ')}{paying?.account?.holderName} · {paying?.account?.bankName} · {paying?.account?.accountNumber}
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="payout-reference">{t('Mã giao dịch của ngân hàng')}</Label>
            <Input id="payout-reference" value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t('Huỷ')}</Button>
            </DialogClose>
            <Button
              disabled={reference.trim().length < 3 || pay.isPending}
              onClick={() => {
                if (paying?.id) pay.mutate({ id: paying.id, bankReference: reference }, { onSuccess: () => setPaying(null) })
              }}
            >
              {t('Xác nhận')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ListPage>
  )
}
