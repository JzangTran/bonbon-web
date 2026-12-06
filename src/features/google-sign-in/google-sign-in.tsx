import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useSession, type Role } from '@/entities/session'
import { api, isApiProblem, problemCode, problemMessage, type components } from '@/shared/api'
import { env } from '@/shared/config/env'
import { Button } from '@/shared/ui/button'
import { Captcha } from '@/shared/ui/captcha'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { OrDivider } from '@/shared/ui/or-divider'
import { FormError } from '@/widgets/auth-shell'
import { GoogleButton } from './google-button'
import { merchantPath, legalUrl } from '@/shared/config/sites'
import { t } from '@/shared/i18n'

type LoginResponse = components['schemas']['LoginResponse']
type Extras = { acceptedDocumentIds?: string[]; marketingConsent?: boolean; password?: string; captchaToken?: string }
/** What the backend asked for before Google can sign the seller in (login-oauth.md). */
type Step = { kind: 'idle' } | { kind: 'consent'; email?: string } | { kind: 'password'; captcha: boolean } | { kind: 'blocked'; message: string }

function useDocument(type: 'SELLER_TERMS' | 'CUSTOMER_TERMS' | 'PRIVACY_POLICY', enabled: boolean) {
  return useQuery({
    queryKey: ['legal-document', type],
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/legal/documents/{type}', { params: { path: { type } } })
      if (error || !data) throw error
      return data
    },
  })
}

/**
 * "Continue with Google" for one side: sellers on the seller pages, customers on the ordering pages. Every request asks for that
 * role: a new Google identity is created with it after consent to that side's terms, and an existing email/password account is
 * linked once its password is given. `then` is where to go after signing in. `consent` is the terms tick of a register form on the
 * same page: a new identity is then created with it, without a second set of checkboxes.
 */
export function GoogleSignIn({ role = 'SELLER', then, consent }: { role?: 'SELLER' | 'CUSTOMER'; then?: string; consent?: { accepted: boolean; marketing: boolean } } = {}) {
  const termsType = role === 'CUSTOMER' ? 'CUSTOMER_TERMS' : 'SELLER_TERMS'
  const { signIn } = useSession()
  const navigate = useNavigate()
  const [idToken, setIdToken] = useState<string | null>(null)
  const [step, setStep] = useState<Step>({ kind: 'idle' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [password, setPassword] = useState('')
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const terms = useDocument(termsType, step.kind === 'consent')
  const privacy = useDocument('PRIVACY_POLICY', step.kind === 'consent')

  if (!env.googleClientId) return null

  const finish = (data: LoginResponse) => {
    const { tokens, user } = data
    if (!tokens?.accessToken || !user?.id) return
    signIn({
      accessToken: tokens.accessToken,
      userId: user.id,
      email: user.email ?? '',
      name: user.name ?? '',
      role,
      availableRoles: (user.availableRoles ?? []) as Role[],
    })
    navigate(then ?? merchantPath(), { replace: true })
  }

  const submit = async (token: string, extras: Extras = {}) => {
    setError(null)
    setBusy(true)
    const { data, error: problem } = await api.POST('/api/auth/login/oauth', {
      body: { provider: 'GOOGLE', token, role, ...extras },
    })
    setBusy(false)
    if (data) {
      finish(data)
      return
    }
    const code = problemCode(problem)
    const linkMethod = isApiProblem(problem) ? (problem as { linkMethod?: string }).linkMethod : undefined
    if (consent && (code === 'OAUTH_SIGNUP_REQUIRED' || code === 'CONSENT_REQUIRED') && !extras.acceptedDocumentIds) {
      if (!consent.accepted) return setError(t('Hãy tích đồng ý Điều khoản và Chính sách ở trên, rồi bấm lại nút Google.'))
      const ids = await Promise.all(([termsType, 'PRIVACY_POLICY'] as const).map(async (type) => (await api.GET('/api/legal/documents/{type}', { params: { path: { type } } })).data?.id))
      if (ids.some((id) => !id)) return setError(t('Chưa tải được điều khoản. Hãy thử lại sau ít phút.'))
      return submit(token, { acceptedDocumentIds: ids as string[], marketingConsent: consent.marketing })
    }
    if (code === 'OAUTH_SIGNUP_REQUIRED' || code === 'CONSENT_REQUIRED') {
      setStep({ kind: 'consent', email: isApiProblem(problem) ? (problem as { email?: string }).email : undefined })
      if (code === 'CONSENT_REQUIRED' && step.kind === 'consent') setError(problemMessage(problem))
      return
    }
    if (code === 'ACCOUNT_EXISTS_LINK_REQUIRED' && linkMethod === 'PASSWORD') {
      setStep({ kind: 'password', captcha: false })
      return
    }
    if (code === 'CAPTCHA_REQUIRED') {
      setStep({ kind: 'password', captcha: true })
      setError(problemMessage(problem))
      return
    }
    if (code === 'ACCOUNT_EXISTS_LINK_REQUIRED' || code === 'OAUTH_EMAIL_UNVERIFIED' || code === 'LEGAL_DOCUMENTS_CHANGED') {
      setStep({ kind: 'blocked', message: problemMessage(problem) })
      return
    }
    setError(problemMessage(problem))
  }

  const onCredential = (token: string) => {
    setIdToken(token)
    setStep({ kind: 'idle' })
    void submit(token)
  }

  if (!env.googleClientId) return null
  return (
    <div className="flex flex-col gap-3">
      <OrDivider />
      {consent && !consent.accepted ? <p className="text-body-sm text-muted-foreground">{t('Tích đồng ý Điều khoản và Chính sách ở trên để tiếp tục với Google.')}</p> : null}
      <div inert={!!consent && !consent.accepted} className={consent && !consent.accepted ? 'opacity-50' : undefined}>
        <GoogleButton onCredential={onCredential} />
      </div>

      {step.kind === 'consent' && idToken ? (
        <div className="flex flex-col gap-3 rounded-lg border p-4">
          <p className="text-label">
            {role === 'CUSTOMER'
              ? step.email ? t('Tạo tài khoản đặt món cho {v0}', { v0: step.email }) : t('Thêm vai trò khách hàng vào tài khoản Google này')
              : step.email ? t('Mở tài khoản bán hàng cho {v0}', { v0: step.email }) : t('Thêm vai trò người bán vào tài khoản Google này')}
          </p>
          <label className="flex items-start gap-3 text-body-sm">
            <input type="checkbox" className="mt-0.5 size-4" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} />
            <span>
              {t('Tôi đồng ý với')}{' '}
              <a href={legalUrl(termsType)} target="_blank" rel="noreferrer" className="text-link">
                {terms.data?.title ?? (role === 'CUSTOMER' ? t('Điều khoản sử dụng') : t('Điều khoản dành cho người bán'))}
              </a>{' '}
              {t('và đã đọc')}{' '}
              <a href={legalUrl('PRIVACY_POLICY')} target="_blank" rel="noreferrer" className="text-link">
                {privacy.data?.title ?? t('Chính sách quyền riêng tư')}
              </a>
              .
            </span>
          </label>
          <label className="flex items-start gap-3 text-body-sm text-muted-foreground">
            <input type="checkbox" className="mt-0.5 size-4" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
            {t('Nhận tin khuyến mãi qua email nếu bạn muốn.')}
          </label>
          <Button
            type="button"
            disabled={!acceptTerms || busy || !terms.data?.id || !privacy.data?.id}
            onClick={() => submit(idToken, { acceptedDocumentIds: [terms.data!.id!, privacy.data!.id!], marketingConsent: marketing })}
          >
            {t('Tiếp tục với Google')}
          </Button>
        </div>
      ) : null}

      {step.kind === 'password' && idToken ? (
        <form
          className="flex flex-col gap-3 rounded-lg border p-4"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(idToken, { password, captchaToken: captchaToken ?? undefined })
          }}
        >
          <p className="text-body-sm">{t('Email này đã có tài khoản bonbon. Nhập mật khẩu của tài khoản đó để liên kết với Google.')}</p>
          <div className="flex flex-col gap-2">
            <Label htmlFor="link-password">{t('Mật khẩu bonbon')}</Label>
            <Input id="link-password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </div>
          {step.captcha ? <Captcha onToken={setCaptchaToken} /> : null}
          <Button type="submit" disabled={!password || busy}>
            {t('Liên kết và đăng nhập')}
          </Button>
        </form>
      ) : null}

      {step.kind === 'blocked' ? <FormError message={step.message} /> : null}
      <FormError message={error} />
    </div>
  )
}
