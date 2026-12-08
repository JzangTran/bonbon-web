import { t } from '@/shared/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { App } from '@/app'
import { SITE } from '@/shared/config/sites'
import { reloadForNewBuild } from '@/shared/lib/stale-build'

// A chunk of an older build is gone after a deploy (Vite reports it before the import fails): load the new build once.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewBuild()) event.preventDefault()
})

// The merchant, console and ops hosts share the public site's robots.txt, so they ask not to be indexed on the page itself.
// (The help center is public and sets its own title and description.)
if (SITE === 'merchant' || SITE === 'console' || SITE === 'ops' || SITE === 'developers') {
  const robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex, nofollow'
  document.head.append(robots)
  document.title = { merchant: t('Kênh người bán | bonbon'), console: t('Quản trị | bonbon'), ops: t('Vận hành | bonbon'), developers: t('Lập trình viên | bonbon') }[SITE]
} else {
  // index.html carries the Vietnamese title; pages without their own title show it in the chosen language
  document.title = t('Đặt món từ quán ăn ngay trong khu của bạn | bonbon')
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
