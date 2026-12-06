import { t } from '@/shared/i18n'
import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useSession } from '@/entities/session'
import { api, problemCode, problemMessage } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Captcha } from '@/shared/ui/captcha'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { AuthShell, FormError } from '@/widgets/auth-shell'
import { consolePath, opsPath } from '@/shared/config/sites'

/** Sign-in for the two administrator sites: console (content and data) and ops (infrastructure); same accounts, a session on each host. */
export function AdminLoginPage({ area }: { area: 'console' | 'ops' }) {
  const home = area === 'ops' ? opsPath() : consolePath()
  const { signIn } = useSession()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [needsCaptcha, setNeedsCaptcha] = useState(false)
  const [captchaToken, setCaptchaToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { data, error: problem } = await api.POST('/api/auth/login', {
      body: { email, password, role: 'ADMIN', captchaToken: captchaToken ?? undefined },
    })
    setSubmitting(false)
    const tokens = data?.tokens
    const user = data?.user
    if (problem || !tokens?.accessToken || !user?.id) {
      if (problemCode(problem) === 'CAPTCHA_REQUIRED') setNeedsCaptcha(true)
      setError(problemMessage(problem))
      return
    }
    signIn({
      accessToken: tokens.accessToken,
      userId: user.id,
      email: user.email ?? email,
      name: user.name ?? '',
      role: 'ADMIN',
    })
    const from = (location.state as { from?: string } | null)?.from
    navigate(from && from.startsWith(home) ? from : home, { replace: true })
  }

  return (
    <AuthShell
      title={area === 'ops' ? t('Đăng nhập vận hành') : t('Đăng nhập quản trị')}
      description={area === 'ops' ? t('Chỉ dành cho quản trị viên hạ tầng của bonbon.') : t('Chỉ dành cho quản trị viên bonbon.')}
    >
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="admin-email">Email</Label>
          <Input id="admin-email" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="admin-password">{t('Mật khẩu')}</Label>
          <Input id="admin-password" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        {needsCaptcha ? <Captcha onToken={setCaptchaToken} /> : null}
        <FormError message={error} />
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? t('Đang đăng nhập…') : t('Đăng nhập')}
        </Button>
      </form>
    </AuthShell>
  )
}
