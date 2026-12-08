import { ChevronLeftIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { AdminOrderCaseDetail } from '@/widgets/admin-order-case'

/** On a page of its own (a shared link, a new tab); from its list it opens in the pane beside the list. */
export function AdminOrderCaseDetailPage() {
  const { id = '' } = useParams()
  return (
    <div className="flex flex-col gap-6">
      <Link to={consolePath('/order-cases')} className="inline-flex items-center gap-1 text-body-sm text-muted-foreground hover:text-foreground">
        <ChevronLeftIcon className="size-4" />{t(' Danh sách khiếu nại')}
      </Link>
      <AdminOrderCaseDetail id={id} />
    </div>
  )
}
