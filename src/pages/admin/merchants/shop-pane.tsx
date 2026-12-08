import { useMerchantDetail } from '@/entities/merchant-directory'
import { consolePath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { DetailPane } from '@/shared/ui/workspace-slots'
import { MerchantDetail } from '@/widgets/merchant-detail'
import { useShopPane } from './use-shop-pane'

export function ShopPane() {
  const pane = useShopPane()
  const detail = useMerchantDetail(pane.id ?? '', !!pane.id)
  if (!pane.id) return null
  return (
    <DetailPane
      title={
        <>
          {t('Cửa hàng')} <span className="px-1">/</span> <span className="text-ink">{detail.data?.shop?.name ?? '…'}</span>
        </>
      }
      mode={pane.mode}
      onModeChange={pane.setMode}
      onClose={pane.close}
      pageHref={consolePath(`/merchants/${pane.id}`)}
    >
      <MerchantDetail vendorId={pane.id} shopHref={pane.href} />
    </DetailPane>
  )
}
