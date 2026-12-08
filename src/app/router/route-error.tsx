import { Link, useRouteError } from 'react-router'
import { MascotArt } from '@/shared/ui/illustrations'
import { t } from '@/shared/i18n'
import { isStaleBuildError, reloadForNewBuild } from '@/shared/lib/stale-build'

/** What a page shows when it crashes: a picture, a way to try again, a way out. */
export function RouteError() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)
  // a page of an older build after a deploy: reload once into the new one instead of showing an error
  if (isStaleBuildError(error) && reloadForNewBuild()) return <main className="min-h-svh" aria-busy="true" />
  return (
    <main className="mx-auto flex min-h-svh max-w-sm flex-col items-center justify-center gap-3 p-6 text-center">
      <MascotArt pose="error" fallback="error" className="w-48" />
      <h1 className="text-title-1">{t('Có lỗi xảy ra')}</h1>
      <p className="text-body-sm text-muted-foreground">{t('Trang này gặp sự cố. Hãy tải lại; nếu vẫn lỗi, liên hệ hỗ trợ của bonbon.')}</p>
      <button type="button" className="text-link" onClick={() => window.location.reload()}>
        {t('Tải lại trang')}
      </button>
      <Link to="/" className="text-link text-body-sm text-muted-foreground">
        {t('Về trang chủ')}
      </Link>
    </main>
  )
}
