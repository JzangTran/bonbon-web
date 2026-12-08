import { ChevronLeftIcon } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { MerchantDetail } from '@/widgets/merchant-detail'

/** One shop on a page of its own (a shared link, a new tab); from the directory it opens in the pane beside the list. */
export function AdminMerchantDetailPage() {
  const { vendorId = '' } = useParams()
  return (
    <div className="flex flex-col gap-10">
      <Link to={consolePath('/merchants')} className="text-link inline-flex items-center gap-1 text-body-sm">
        <ChevronLeftIcon className="size-4" />{t(' Cửa hàng')}
      </Link>
      <MerchantDetail vendorId={vendorId} />
    </div>
  )
}
