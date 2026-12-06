import { t } from '@/shared/i18n'
import { formatRelative } from '@/shared/lib/format'
import type { Review } from '../api'

/** The shop's answer under a review, as a customer sees it. */
export function ShopReply({ reply }: { reply: Review['reply'] }) {
  if (!reply?.text) return null
  return (
    <div className="mt-2 rounded-md bg-grey-50 px-3 py-2">
      <p className="text-caption font-medium text-text-secondary">
        {t('Quán phản hồi')} · {formatRelative(reply.createdAt)}
      </p>
      <p className="mt-0.5 text-body-sm whitespace-pre-line">{reply.text}</p>
    </div>
  )
}
