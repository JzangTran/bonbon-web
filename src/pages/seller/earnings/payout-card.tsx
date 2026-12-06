import { useCancelPayout, useMyPayouts, usePayoutSettings, useRequestPayout, useSetPayoutMode, type PayoutMode } from '@/entities/payout'
import { formatDateTime, formatVnd } from '@/shared/lib/format'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Segmented } from '@/shared/ui/section'

const MODES: { id: PayoutMode; label: string }[] = [
  { id: 'ON_REQUEST', label: t('Tự bấm rút') },
  { id: 'DAILY', label: t('Mỗi ngày') },
  { id: 'WEEKLY', label: t('Mỗi thứ Hai') },
]
const STATUS: Record<string, string> = { REQUESTED: t('Chờ bonbon chuyển'), PAID: t('Đã chuyển'), CANCELLED: t('Đã huỷ') }

/**
 * How the shop gets paid: bonbon holds what customers transferred until the order is done and the complaint window has passed; the
 * shop then asks for a payout, or lets bonbon ask every day or every Monday. An admin sends the bank transfer.
 */
export function PayoutCard({ payable, pending }: { payable: number; pending: number }) {
  const settings = usePayoutSettings()
  const list = useMyPayouts()
  const setMode = useSetPayoutMode()
  const request = useRequestPayout()
  const cancel = useCancelPayout()
  const open = list.data?.items?.find((p) => p.status === 'REQUESTED')
  const account = settings.data?.account

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t('Nhận tiền về')}</h2>
          <p className="max-w-xl text-body-sm text-muted-foreground">
            {t('bonbon giữ tiền khách chuyển khoản. Đơn xong và hết 24 giờ khiếu nại thì tiền sẵn sàng để rút.')}
          </p>
        </div>
        <Button disabled={request.isPending || payable <= 0 || !!open || !account} onClick={() => request.mutate(undefined)}>
          {t('Rút {v0}', { v0: formatVnd(payable) })}
        </Button>
      </div>
      <p className="text-body-sm text-muted-foreground">
        {t('Chờ hết hạn khiếu nại: {v0}', { v0: formatVnd(pending) })}
        {!account ? ` · ${t('Chưa có tài khoản nhận tiền, hãy thêm ở mục Tài khoản ngân hàng.')}` : ` · ${account.bankName} •••• ${account.accountNumber?.slice(-4)}`}
      </p>
      <Segmented
        label={t('Tự động tạo yêu cầu rút')}
        options={MODES}
        value={(settings.data?.mode as PayoutMode | undefined) ?? 'ON_REQUEST'}
        onChange={(m) => setMode.mutate(m)}
      />
      {(list.data?.items ?? []).length > 0 ? (
        <ul className="divide-y rounded-md border border-grey-200 text-body-sm">
          {list.data!.items!.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
              <span className="tabular-nums">{formatVnd(p.amount)}</span>
              <span className="text-muted-foreground">
                {STATUS[p.status ?? ''] ?? p.status} · {formatDateTime(p.paidAt ?? p.requestedAt)}
                {p.bankReference ? ` · ${p.bankReference}` : ''}
              </span>
              {p.status === 'REQUESTED' ? (
                <Button size="xs" variant="outline" disabled={cancel.isPending} onClick={() => cancel.mutate(p.id!)}>
                  {t('Huỷ')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
