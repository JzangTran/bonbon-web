import { PlusIcon } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ImagePicker, TICKET_STATUS, useMyTickets, useOpenTicket } from '@/entities/support-ticket'
import { problemMessage } from '@/shared/api'
import { formatRelative } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { SubPage, SubPageActions } from '@/shared/ui/sub-page'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'
import { merchantPath } from '@/shared/config/sites'
import { Pagination } from '@/shared/ui/pagination'
import { usePaging } from '@/shared/lib/use-paging'
import { t } from '@/shared/i18n'
import { DenseTable, ListHeader, ListPage, RowsState, StatusPill } from '@/shared/ui/list-page'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'

/** The shop's tickets to the Bonbon team (support-tickets.md). Problems with a delivered order go through the order's own report. */
export function SellerSupportTicketsPage() {
  const paging = usePaging()
  const navigate = useNavigate()
  const tickets = useMyTickets(paging.page, paging.size)
  const items = tickets.data?.items ?? []
  const total = tickets.data?.total ?? 0

  return (
    <ListPage>
      <ListHeader
        title={t('Yêu cầu hỗ trợ của tôi')}
        count={total}
        hint={t('Gửi phiếu khi trợ giúp chưa trả lời được. Tối đa 3 phiếu chưa xong cùng lúc.')}
        actions={
          <Button asChild size="sm">
            <Link to={merchantPath('/support-tickets/new')}>
              <PlusIcon />
              {t('Gửi phiếu mới')}
            </Link>
          </Button>
        }
      />
      {tickets.isError ? <FormError message={problemMessage(tickets.error)} /> : null}
      <DenseTable start={paging.page * paging.size} footer={<Pagination paging={paging} total={total} />}>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-full">{t('Tiêu đề')}</TableHead>
              <TableHead>{t('Trạng thái')}</TableHead>
              <TableHead>{t('Đơn')}</TableHead>
              <TableHead className="text-right">{t('Cập nhật')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <RowsState pending={tickets.isPending} empty={!!tickets.data && items.length === 0} cols={4} emptyText={t('Bạn chưa gửi phiếu nào.')} />
            {items.map((x) => {
              const status = TICKET_STATUS[x.status ?? ''] ?? { label: x.status ?? '', className: '' }
              const to = merchantPath(`/support-tickets/${x.id}`)
              return (
                <TableRow key={x.id} className="cursor-pointer" onClick={() => navigate(to)}>
                  <TableCell className="max-w-0">
                    <Link to={to} className="block truncate font-medium text-ink hover:underline" onClick={(e) => e.stopPropagation()}>
                      {x.subject}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <StatusPill className={status.className}>{status.label}</StatusPill>
                  </TableCell>
                  <TableCell className="text-muted-foreground tabular-nums">{x.orderNumber ? `#${x.orderNumber}` : '—'}</TableCell>
                  <TableCell className="text-right text-muted-foreground tabular-nums">{formatRelative(x.updatedAt)}</TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </DenseTable>
    </ListPage>
  )
}

/** /support-tickets/new: writing a ticket on a page of its own. */
export function SellerNewTicketPage() {
  const navigate = useNavigate()
  const onClose = () => navigate(merchantPath('/support-tickets'))
  const open = useOpenTicket()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])

  return (
    <SubPage
      back={{ to: merchantPath('/support-tickets'), label: t('Yêu cầu hỗ trợ của tôi') }}
      title={t('Gửi phiếu hỗ trợ')}
      description={t('Mô tả vấn đề thật cụ thể. Có thể đính kèm tối đa 3 ảnh chụp màn hình.')}
    >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ticket-subject">{t('Tiêu đề')}</Label>
            <Input id="ticket-subject" value={subject} maxLength={150} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ticket-message">{t('Nội dung')}</Label>
            <Textarea id="ticket-message" rows={8} value={message} maxLength={2000} onChange={(e) => setMessage(e.target.value)} />
          </div>
          <ImagePicker files={images} onChange={setImages} />
          {open.isError ? <FormError message={problemMessage(open.error)} /> : null}
        </div>
        <SubPageActions>
          <Button disabled={open.isPending || !subject.trim() || !message.trim()} onClick={() => open.mutate({ subject, message, images }, { onSuccess: onClose })}>
            {t('Gửi phiếu')}
          </Button>
          <Button variant="outline" onClick={onClose}>
            {t('Huỷ')}
          </Button>
        </SubPageActions>
    </SubPage>
  )
}
