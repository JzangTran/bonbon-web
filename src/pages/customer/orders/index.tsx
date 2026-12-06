import { useState } from 'react'
import { ChevronRightIcon } from 'lucide-react'
import { Link } from 'react-router'
import { ACTIVE_STATUSES, PAST_STATUSES, STATUS_LABEL, STATUS_TONE, useMyOrders, type OrderStatus } from '@/entities/customer-order'
import { problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { buttonClass } from '@/shared/ui/button'
import { Pagination } from '@/shared/ui/pagination'
import { Skeleton } from '@/shared/ui/skeleton'
import { usePaging } from '@/shared/lib/use-paging'

/** The customer's orders: the ones still on their way, and the past ones, newest first. */
export function CustomerOrdersPage() {
  const [tab, setTab] = useState<'active' | 'past'>('active')
  const paging = usePaging(25)
  const orders = useMyOrders(tab === 'active' ? ACTIVE_STATUSES : PAST_STATUSES, paging.page, paging.size)
  const items = orders.data?.items ?? []

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <h1 className="text-title-2 font-semibold">{t('Đơn hàng')}</h1>
      <div role="tablist" className="flex gap-1 border-b border-grey-200">
        {(['active', 'past'] as const).map((id) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => {
              setTab(id)
              paging.setPage(0)
            }}
            className={cn('-mb-px border-b-2 px-3 py-2 text-ui outline-none', tab === id ? 'border-ink font-medium text-ink' : 'border-transparent text-muted-foreground hover:text-ink')}
          >
            {id === 'active' ? t('Đang đến') : t('Đã qua')}
          </button>
        ))}
      </div>
      {orders.isError ? <p className="text-body-sm text-destructive">{problemMessage(orders.error)}</p> : null}
      {orders.isPending ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 rounded-lg" />) : null}
      {orders.isSuccess && items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <p className="text-body text-muted-foreground">{tab === 'active' ? t('Bạn không có đơn nào đang đến.') : t('Bạn chưa có đơn nào.')}</p>
          <Link to={appPath()} className={buttonClass({ variant: 'outline' })}>
            {t('Xem các quán')}
          </Link>
        </div>
      ) : null}
      <ul className="flex flex-col gap-2">
        {items.map((o) => (
          <li key={o.id}>
            <Link to={appPath(`/orders/${o.id}`)} className="flex items-center gap-3 rounded-lg border border-grey-200 p-3 outline-none hover:bg-grey-50 focus-visible:ring-2 focus-visible:ring-ring">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-ui font-semibold">{o.shopName}</span>
                  <span className={cn('rounded-md px-1.5 py-0.5 text-caption', STATUS_TONE[o.status as OrderStatus])}>{STATUS_LABEL[o.status as OrderStatus]}</span>
                </div>
                <p className="truncate text-caption text-text-tertiary">{o.itemsPreview}</p>
                <p className="text-caption text-text-tertiary">
                  {t('#{v0} · {v1}', { v0: o.number, v1: formatDateTime(o.placedAt) })}
                </p>
              </div>
              <span className="text-ui font-medium tabular-nums">{formatVnd(o.grandTotal)}</span>
              <ChevronRightIcon className="size-4 text-text-tertiary" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      {(orders.data?.total ?? 0) > paging.size ? <Pagination paging={paging} total={orders.data?.total ?? 0} /> : null}
    </div>
  )
}
