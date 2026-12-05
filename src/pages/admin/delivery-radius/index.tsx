import { useSession } from '@/entities/session'
import { t } from '@/shared/i18n'
import { RadiusCapForm } from './radius-cap'

/** The one delivery radius limit every shop is held to; a shop may open anywhere, the review is the gate. */
export function AdminDeliveryRadiusPage() {
  const { session } = useSession()
  if (!session?.permissions.has('merchant-approval:read')) {
    return <p className="text-muted-foreground">{t('Bạn không có quyền xem cài đặt này.')}</p>
  }
  const canWrite = session.permissions.has('merchant-approval:write-settings')
  return (
    <div className="flex flex-col gap-8">
      <h1 className="text-title-1">{t('Bán kính giao tối đa')}</h1>
      {canWrite ? <RadiusCapForm /> : <p className="text-muted-foreground">{t('Bạn không có quyền đổi bán kính tối đa.')}</p>}
    </div>
  )
}
