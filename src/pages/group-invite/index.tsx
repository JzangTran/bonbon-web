import { ChevronLeftIcon, UsersIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { siteUrl } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { Lockup } from '@/shared/ui/brand'
import { CopyButton } from '@/shared/ui/copy-button'
import { StoreButtons } from '@/shared/ui/store-buttons'

/** The bonbon app's own link scheme (app.json `scheme`). */
const APP_SCHEME = 'mobile'
/** Codes are 8 characters from an alphabet without look-alikes; anything else is not a code. */
const CODE = /^[A-Z0-9]{4,12}$/

/**
 * Where a group cart invitation lands (group-order.md): `/g/{code}`. Group orders live in the app, so the page opens it on the
 * join screen with the code filled in, and shows the code to type by hand when the app is not installed yet.
 */
export function GroupInvitePage() {
  const { code: raw = '' } = useParams()
  const code = raw.toUpperCase()
  const valid = CODE.test(code)
  const appLink = `${APP_SCHEME}://customer/group-join?code=${encodeURIComponent(code)}`
  return (
    <div className="flex min-h-svh flex-col bg-background text-ink">
      <header className="flex h-16 items-center justify-between px-5">
        <a href={siteUrl('public')} aria-label={t('bonbon, trang chủ')}>
          <Lockup className="h-9" />
        </a>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 pb-12 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-accent text-primary-ink">
          <UsersIcon className="size-9" strokeWidth={1.75} aria-hidden="true" />
        </span>
        <div className="flex max-w-md flex-col gap-3">
          <h1 className="text-title-1 leading-[1.15] tracking-[-0.02em] text-balance">
            {valid ? t('Bạn được mời vào giỏ nhóm') : t('Đường dẫn mời không đúng')}
          </h1>
          <p className="text-body text-muted-foreground text-balance">
            {valid
              ? t('Mỗi người tự chọn món của mình trong cùng một giỏ, người tạo giỏ đặt một đơn và trả tiền. Mở ứng dụng bonbon để vào giỏ.')
              : t('Hãy xin lại đường dẫn hoặc mã giỏ từ người đã mời bạn.')}
          </p>
        </div>
        {valid ? (
          <>
            <a href={appLink} className="inline-flex h-12 items-center justify-center rounded-md bg-primary px-6 text-ui font-semibold text-primary-foreground">
              {t('Mở trong ứng dụng')}
            </a>
            <div className="flex flex-col items-center gap-2">
              <p className="text-body-sm text-muted-foreground">{t('Chưa có ứng dụng? Cài rồi vào "Hoạt động" › "Vào nhóm" và nhập mã:')}</p>
              <div className="flex items-center gap-3">
                <span className="font-mono text-title-2 tracking-[0.2em] tabular-nums">{code}</span>
                <CopyButton value={code} label={t('Sao chép mã giỏ')} />
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <StoreButtons />
            </div>
          </>
        ) : null}
        <a href={siteUrl('public')} className="text-link flex items-center gap-1.5 text-ui">
          <ChevronLeftIcon className="size-4" aria-hidden="true" />
          {t('Về trang chủ bonbon')}
        </a>
      </main>
    </div>
  )
}
