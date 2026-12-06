import { t } from '@/shared/i18n'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useSearchParams } from 'react-router'
import { z } from 'zod'
import { api, problemMessage } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { PasswordStrength } from '@/shared/ui/password-strength'
import { passwordProblem } from '@/shared/lib/validate'
import { Label } from '@/shared/ui/label'
import { AuthShell, FormError, FormSuccess } from '@/widgets/auth-shell'
import { loginUrlFor, siteUrl } from '@/shared/config/sites'

const schema = z
  .object({
    newPassword: z.string().min(8, t('Mật khẩu tối thiểu 8 ký tự')).max(100, t('Tối đa 100 ký tự')),
    confirmPassword: z.string().max(100),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { path: ['confirmPassword'], message: t('Mật khẩu nhập lại không khớp') })
  // the account's email and name are only known to the server, which also refuses a password containing them
  .superRefine((v, ctx) => {
    const problem = passwordProblem(v.newPassword)
    if (problem) ctx.addIssue({ code: 'custom', path: ['newPassword'], message: problem })
  })
type Values = z.infer<typeof schema>

/**
 * Sets a password from an emailed link: `mode="reset"` (forgot password) or `mode="initial"` (a new
 * administrator's first password). Either way every existing session ends.
 */
export function SetPasswordPage({ mode }: { mode: 'reset' | 'initial' }) {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const form = useForm<Values>({ mode: 'onTouched', resolver: zodResolver(schema), defaultValues: { newPassword: '', confirmPassword: '' } })
  const errors = form.formState.errors
  const typed = useWatch({ control: form.control, name: 'newPassword' })

  const onSubmit = form.handleSubmit(async ({ newPassword }) => {
    setError(null)
    const path = mode === 'reset' ? '/api/auth/reset-password' : '/api/auth/set-initial-password'
    const { error: problem } = await api.POST(path, { body: { token, newPassword } })
    if (problem) setError(problemMessage(problem))
    else setDone(true)
  })

  const loginUrl = mode === 'initial' ? siteUrl('console', '/login') : loginUrlFor(params.get('for'))
  return (
    <AuthShell title={mode === 'reset' ? t('Đặt lại mật khẩu') : t('Đặt mật khẩu quản trị')}>
      {done ? (
        <>
          <FormSuccess message={t('Đã đặt mật khẩu mới. Mọi phiên đăng nhập cũ đã được đăng xuất.')} />
          <Button asChild>
            <a href={loginUrl}>{t('Đăng nhập')}</a>
          </Button>
        </>
      ) : !token ? (
        <FormError message={t('Liên kết thiếu mã. Hãy yêu cầu liên kết mới.')} />
      ) : (
        <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
          <div className="flex flex-col gap-2">
            <Label htmlFor="newPassword">{t('Mật khẩu mới')}</Label>
            <Input id="newPassword" type="password" autoComplete="new-password" maxLength={100} aria-invalid={!!errors.newPassword} {...form.register('newPassword')} />
            {errors.newPassword ? <p role="alert" className="text-body-sm text-destructive">{errors.newPassword.message}</p> : <PasswordStrength password={typed} />}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="confirmPassword">{t('Nhập lại mật khẩu')}</Label>
            <Input id="confirmPassword" type="password" autoComplete="new-password" maxLength={100} aria-invalid={!!errors.confirmPassword} {...form.register('confirmPassword')} />
            {errors.confirmPassword ? <p role="alert" className="text-body-sm text-destructive">{errors.confirmPassword.message}</p> : null}
          </div>
          <FormError message={error} />
          <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
            {t('Lưu mật khẩu')}
          </Button>
        </form>
      )}
    </AuthShell>
  )
}
