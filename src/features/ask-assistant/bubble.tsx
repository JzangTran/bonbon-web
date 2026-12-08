import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useDeliveryPoint } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { Mark } from '@/shared/ui/brand'
import { AssistantSheet } from './assistant-sheet'

/**
 * A round "Hỏi AI" button with the bonbon face, floating in the bottom-right corner of the customer pages. The assistant answers signed-in customers
 * only, for their delivery point, so a guest is sent to log in first. On phones it sits above the shop page's cart bar.
 */
export function AskAssistantBubble() {
  const { session } = useSession()
  const customer = session?.role === 'CUSTOMER'
  const point = useDeliveryPoint(customer)
  const navigate = useNavigate()
  const location = useLocation()
  const [open, setOpen] = useState(false)

  const onClick = () => {
    if (!customer) return navigate(appPath('/login'), { state: { from: location.pathname + location.search } })
    setOpen(true)
  }

  return (
    <>
      <button
        type="button"
        onClick={onClick}
        aria-label={t('Hỏi AI')}
        title={t('Hỏi AI')}
        className="fixed right-4 bottom-20 z-30 flex size-14 items-center justify-center rounded-full border border-grey-200 bg-white shadow-float transition-transform hover:scale-105 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:outline-none lg:right-6 lg:bottom-6"
      >
        <Mark className="size-9" />
      </button>
      {customer ? <AssistantSheet open={open} onOpenChange={setOpen} point={point.position} place={point.text} /> : null}
    </>
  )
}
