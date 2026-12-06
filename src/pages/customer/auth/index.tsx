import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { BikeIcon, StoreIcon, UtensilsIcon } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useSession, type Role } from '@/entities/session'
import { GoogleSignIn } from '@/features/google-sign-in'
import { api, problemCode, problemMessage, type components } from '@/shared/api'
import { appPath, legalUrl } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Captcha } from '@/shared/ui/captcha'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { PasswordInput } from '@/shared/ui/password-input'
import { AuthHero, FormError, FormSuccess } from '@/widgets/auth-shell'

const POINTS = [
  { icon: <StoreIcon />, text: t('Quán ăn ngay trong toà và trong khu của bạn') },
  { icon: <BikeIcon />, text: t('Quán tự giao tận cửa, phí giao thấp') },
  { icon: <UtensilsIcon />, text: t('Theo dõi đơn, đặt lại món quen chỉ một lần bấm') },
]

type LoginResponse = components['schemas']['LoginResponse']

/** Where to go after signing in: back to the page that asked (the cart, a shop), else the ordering home. */
function useAfter() {
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  return from && from.startsWith('/') && !from.startsWith('//') ? from : appPath()
}

/** A customer signs in with the email and password of their customer account (the seller account of the same email is separate). */
export function CustomerLoginPage() {
  const { signIn } = useSession()
  const navigate = useNavigate()
  const after = useAfter()
  const location = useLocation()
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? '')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [needsCaptcha, setNeedsCaptcha] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [unverified, setUnverified] = useState(false)
  const [resent, setResent] = useState(false)

  const finish = (data: LoginResponse) => {
    const { tokens, user } = data
    if (!tokens?.accessToken || !user?.id) return
    signIn({ accessToken: tokens.accessToken, userId: user.id, email: user.email ?? '', name: user.name ?? '', role: 'CUSTOMER', availableRoles: (user.availableRoles ?? []) as Role[] })
    navigate(after, { replace: true })
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setUnverified(false)
    setBusy(true)
    const { data, error: problem } = await api.POST('/api/auth/login', { body: { email: email.trim(), password, role: 'CUSTOMER', captchaToken: captchaToken ?? undefined } })
    setBusy(false)
    if (problem || !data) {
      if (problemCode(problem) === 'CAPTCHA_REQUIRED') setNeedsCaptcha(true)
      if (problemCode(problem) === 'EMAIL_NOT_VERIFIED') setUnverified(true)
      return setError(problemMessage(problem))
    }
    finish(data)
  }

  return (
    <AuthHero
      heading={t('Đăng nhập')}
      headline={t('Đăng nhập để đặt món')}
      points={POINTS}
      cardTitle={t('Đăng nhập')}
      footer={
        <>
          {t('Chưa có tài khoản?')}{' '}
          <Link to={appPath('/register')} state={location.state} className="text-link font-medium">
            {t('Đăng ký')}
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
        <Label htmlFor="email" className="sr-only">
          {t('Email')}
        </Label>
        <Input id="email" type="email" autoComplete="username" required placeholder={t('Email')} className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Label htmlFor="password" className="sr-only">
          {t('Mật khẩu')}
        </Label>
        <PasswordInput id="password" autoComplete="current-password" required placeholder={t('Mật khẩu')} className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} />
        {needsCaptcha ? <Captcha onToken={setCaptchaToken} /> : null}
        <FormError message={error} />
        {unverified && !resent ? (
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await api.POST('/api/auth/resend-verification', { body: { email: email.trim() } })
              setResent(true)
            }}
          >
            {t('Gửi lại email xác thực')}
          </Button>
        ) : null}
        {resent ? <FormSuccess message={t('Nếu tài khoản cần xác thực, chúng tôi đã gửi lại liên kết. Hãy kiểm tra hộp thư.')} /> : null}
        <Button type="submit" size="lg" disabled={busy || !email || !password}>
          {busy ? t('Đang đăng nhập…') : t('Đăng nhập')}
        </Button>
        <Link to="/forgot-password" className="text-link -mt-2 self-start text-caption">
          {t('Quên mật khẩu')}
        </Link>
      </form>
      <GoogleSignIn role="CUSTOMER" then={after} />
    </AuthHero>
  )
}

function useDocument(type: 'CUSTOMER_TERMS' | 'PRIVACY_POLICY') {
  return useQuery({
    queryKey: ['legal-document', type],
    queryFn: async () => {
      const { data, error } = await api.GET('/api/legal/documents/{type}', { params: { path: { type } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** A new customer account: name, email, password and the customer terms; the emailed link then turns it on. */
export function CustomerRegisterPage() {
  const location = useLocation()
  const terms = useDocument('CUSTOMER_TERMS')
  const privacy = useDocument('PRIVACY_POLICY')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [accept, setAccept] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [needsCaptcha, setNeedsCaptcha] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) return setError(t('Mật khẩu tối thiểu 8 ký tự.'))
    if (!accept) return setError(t('Bạn cần đồng ý với Điều khoản và Chính sách quyền riêng tư để tiếp tục.'))
    if (!terms.data?.id || !privacy.data?.id) return setError(t('Chưa tải được điều khoản. Hãy thử lại sau ít phút.'))
    setBusy(true)
    const { error: problem } = await api.POST('/api/auth/register', {
      body: { name: name.trim(), email: email.trim(), password, role: 'CUSTOMER', acceptedDocumentIds: [terms.data.id, privacy.data.id], marketingConsent: marketing, captchaToken: captchaToken ?? undefined },
    })
    setBusy(false)
    if (problem) {
      if (problemCode(problem) === 'CAPTCHA_REQUIRED') setNeedsCaptcha(true)
      return setError(problemMessage(problem))
    }
    setSent(true)
  }

  return (
    <AuthHero
      heading={t('Đăng ký')}
      headline={t('Tạo tài khoản để đặt món')}
      points={POINTS}
      cardTitle={sent ? t('Kiểm tra hộp thư') : t('Đăng ký')}
      footer={
        <>
          {t('Đã có tài khoản?')}{' '}
          <Link to={appPath('/login')} state={location.state} className="text-link font-medium">
            {t('Đăng nhập')}
          </Link>
        </>
      }
    >
      {sent ? (
        <FormSuccess message={t('Chúng tôi đã gửi liên kết xác thực tới {v0}. Mở email và bấm vào liên kết, rồi quay lại đăng nhập.', { v0: email.trim() })} />
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <Input aria-label={t('Họ tên')} placeholder={t('Họ tên')} autoComplete="name" required maxLength={100} className="h-11" value={name} onChange={(e) => setName(e.target.value)} />
          <Input aria-label={t('Email')} type="email" placeholder={t('Email')} autoComplete="email" required className="h-11" value={email} onChange={(e) => setEmail(e.target.value)} />
          <PasswordInput aria-label={t('Mật khẩu')} placeholder={t('Mật khẩu, tối thiểu 8 ký tự')} autoComplete="new-password" required className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} />
          <label className="flex items-start gap-2 text-body-sm">
            <input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} className="mt-0.5 size-4 accent-(--bb-text-primary)" />
            <span>
              {t('Tôi đồng ý với')}{' '}
              <a href={legalUrl('CUSTOMER_TERMS')} target="_blank" rel="noreferrer" className="text-link">
                {t('Điều khoản sử dụng')}
              </a>{' '}
              {t('và')}{' '}
              <a href={legalUrl('PRIVACY_POLICY')} target="_blank" rel="noreferrer" className="text-link">
                {t('Chính sách quyền riêng tư')}
              </a>
            </span>
          </label>
          <label className="flex items-start gap-2 text-body-sm text-muted-foreground">
            <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} className="mt-0.5 size-4 accent-(--bb-text-primary)" />
            {t('Nhận tin ưu đãi qua email (không bắt buộc)')}
          </label>
          {needsCaptcha ? <Captcha onToken={setCaptchaToken} /> : null}
          <FormError message={error} />
          <Button type="submit" size="lg" disabled={busy || !name.trim() || !email.trim() || !password}>
            {busy ? t('Đang tạo tài khoản…') : t('Tạo tài khoản')}
          </Button>
        </form>
      )}
      {!sent ? <GoogleSignIn role="CUSTOMER" then={appPath()} consent={{ accepted: accept, marketing }} /> : null}
    </AuthHero>
  )
}
