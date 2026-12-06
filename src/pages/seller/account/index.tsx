import { useState } from 'react'
import { merchantPath } from '@/shared/config/sites'
import { PageTabs } from '@/shared/ui/workspace-slots'
import { ENGLISH_ENABLED, t } from '@/shared/i18n'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { PasswordCard, ProfileCard, SessionsCard, useProfile } from '@/features/account-settings'
import { MainAccountTab } from './main-account-tab'
import { PrivacyTab } from './privacy-tab'

type Tab = 'profile' | 'security' | 'team' | 'privacy'

/** The person's account, one job a tab: who they are, how they sign in, the main account and its links, their personal data, and leaving. */
export function SellerAccountPage() {
  const profile = useProfile()
  const [tab, setTab] = useState<Tab>('profile')
  // Google-only accounts have no password to change or to confirm with.
  const hasPassword = profile.data?.hasPassword !== false
  return (
    <div className="flex max-w-xl flex-col gap-8">
      <PageTabs
        label={t('Tài khoản')}
        tabs={[
          { id: 'profile', label: t('Thông tin cá nhân') },
          { id: 'security', label: t('Đăng nhập và bảo mật') },
          { id: 'privacy', label: t('Quyền riêng tư') },
        ]}
        value={tab}
        onValueChange={(id) => setTab(id as Tab)}
      />
      <h1>{t('Tài khoản và bảo mật')}</h1>
      {tab === 'profile' ? (
        <div className="flex flex-col gap-12">
          <ProfileCard />
          <LanguageCard />
        </div>
      ) : null}
      {tab === 'security' ? (
        <div className="flex flex-col gap-12">
          {hasPassword ? <PasswordCard /> : null}
          <SessionsCard hasPassword={hasPassword} loginPath={merchantPath('/login')} />
        </div>
      ) : null}
      {tab === 'team' ? <MainAccountTab /> : null}
      {tab === 'privacy' ? <PrivacyTab /> : null}
    </div>
  )
}

/** The language of the pages, remembered on this device. */
function LanguageCard() {
  if (!ENGLISH_ENABLED) return null
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Ngôn ngữ')}</CardTitle>
        <CardDescription>{t('Tiếng Việt hoặc tiếng Anh, ghi nhớ trên thiết bị này.')}</CardDescription>
      </CardHeader>
      <CardContent>
        <LanguageSwitch className="[&>span]:hidden" />
      </CardContent>
    </Card>
  )
}

