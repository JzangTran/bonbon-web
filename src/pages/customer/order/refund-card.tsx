import { useState } from 'react'
import { BankPicker } from '@/entities/bank'
import { useRefundDestination, type OrderDetail } from '@/entities/customer-order'
import { t } from '@/shared/i18n'
import { formatVnd } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { TextField } from '@/shared/ui/text-field'

type Refund = NonNullable<OrderDetail['refund']>

const ACCOUNT = /^\d{6,19}$/
const NAME = /^[\p{L} ]+$/u

/** What happened to the money of a paid online order that did not go through, and the form for the account to send it back to. */
export function RefundCard({ orderId, refund }: { orderId: string; refund: Refund }) {
  const [bankName, setBankName] = useState('')
  const [accountNumber, setAccountNumber] = useState('')
  const [accountName, setAccountName] = useState('')
  const send = useRefundDestination(orderId)
  const amount = formatVnd(refund.amount ?? 0)
  const numberProblem = accountNumber !== '' && !ACCOUNT.test(accountNumber) ? t('Số tài khoản gồm 6–19 chữ số.') : undefined
  const nameProblem = accountName.trim() !== '' && !NAME.test(accountName.trim()) ? t('Tên chủ tài khoản chỉ gồm chữ cái và khoảng trắng.') : undefined
  const valid = bankName !== '' && ACCOUNT.test(accountNumber) && accountName.trim() !== '' && !nameProblem

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-grey-200 p-4">
      <h2 className="text-body font-semibold">{t('Hoàn tiền')}</h2>
      {refund.status === 'COMPLETED' ? (
        <p className="text-body-sm">{t('Đã hoàn {v0} bằng chuyển khoản.', { v0: amount })}</p>
      ) : refund.needsDestination ? (
        <form
          className="flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault()
            if (valid) send.mutate({ bankName, accountNumber, accountName: accountName.trim() })
          }}
        >
          <p className="text-body-sm text-muted-foreground">
            {t('Chúng tôi cần số tài khoản ngân hàng để chuyển lại {v0} cho bạn. Tài khoản chỉ dùng cho khoản hoàn này.', { v0: amount })}
          </p>
          {refund.failureReason ? (
            <p className="rounded-sm bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg" role="alert">
              {t('Lần chuyển trước không thành công: {v0}. Hãy nhập tài khoản khác.', { v0: refund.failureReason })}
            </p>
          ) : null}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="refund-bank" className="text-ui">{t('Ngân hàng')}</label>
            <BankPicker id="refund-bank" value={bankName} onChange={setBankName} />
          </div>
          <TextField
            id="refund-number"
            label={t('Số tài khoản')}
            inputMode="numeric"
            maxLength={19}
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value.replace(/\D/g, ''))}
            error={numberProblem}
          />
          <TextField
            id="refund-name"
            label={t('Tên chủ tài khoản')}
            maxLength={100}
            value={accountName}
            onChange={(e) => setAccountName(e.target.value.toUpperCase())}
            error={nameProblem}
          />
          <Button type="submit" disabled={!valid || send.isPending}>
            {t('Gửi tài khoản')}
          </Button>
        </form>
      ) : (
        <p className="text-body-sm">
          {t('Quản trị viên sẽ chuyển {v0} tới tài khoản ••••{v1} trong vòng 24 giờ. Bạn sẽ nhận thông báo khi xong.', { v0: amount, v1: refund.destinationLast4 ?? '' })}
        </p>
      )}
    </section>
  )
}
