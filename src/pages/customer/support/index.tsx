import { useState } from 'react'
import { PlusIcon } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { ImagePicker, TICKET_STATUS, useMyTickets, useOpenTicket } from '@/entities/support-ticket'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatRelative } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { Button, buttonClass } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'
import { FormError } from '@/widgets/auth-shell'

/** The customer's tickets to the bonbon team: the list, and a form to write a new one (optionally about an order). */
export function CustomerSupportPage() {
  const tickets = useMyTickets(0, 50)
  const items = tickets.data?.items ?? []
  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-title-2 font-semibold">{t('Yêu cầu hỗ trợ')}</h1>
        <Link to={appPath('/support/new')} className={buttonClass({ size: 'sm' })}>
          <PlusIcon />
          {t('Gửi phiếu mới')}
        </Link>
      </div>
      {tickets.isError ? <p className="text-body-sm text-destructive">{problemMessage(tickets.error)}</p> : null}
      {tickets.isPending ? <Skeleton className="h-16 rounded-lg" /> : null}
      {tickets.isSuccess && items.length === 0 ? <p className="py-8 text-center text-body text-muted-foreground">{t('Bạn chưa gửi phiếu hỗ trợ nào.')}</p> : null}
      <ul className="flex flex-col gap-2">
        {items.map((x) => {
          const status = TICKET_STATUS[x.status ?? ''] ?? { label: x.status ?? '', className: '' }
          return (
            <li key={x.id}>
              <Link to={appPath(`/support/${x.id}`)} className="flex items-center gap-3 rounded-lg border border-grey-200 p-3 outline-none hover:bg-grey-50 focus-visible:ring-2 focus-visible:ring-ring">
                <span className="min-w-0 flex-1 truncate text-ui font-medium">{x.subject}</span>
                <span className={cn('rounded-md px-1.5 py-0.5 text-caption', status.className)}>{status.label}</span>
                {x.updatedAt ? <span className="text-caption text-text-tertiary">{formatRelative(x.updatedAt)}</span> : null}
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function CustomerNewTicketPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const orderId = params.get('order') ?? undefined
  const open = useOpenTicket()
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [images, setImages] = useState<File[]>([])
  const back = () => navigate(appPath('/support'))
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <h1 className="text-title-2 font-semibold">{t('Gửi phiếu hỗ trợ')}</h1>
      <p className="text-body-sm text-muted-foreground">{t('Mô tả vấn đề thật cụ thể. Có thể đính kèm tối đa 3 ảnh chụp màn hình.')}</p>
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
      <div className="flex gap-2">
        <Button disabled={open.isPending || !subject.trim() || !message.trim()} onClick={() => open.mutate({ subject, message, images, orderId }, { onSuccess: back })}>
          {t('Gửi phiếu')}
        </Button>
        <Button variant="outline" onClick={back}>
          {t('Huỷ')}
        </Button>
      </div>
    </div>
  )
}
