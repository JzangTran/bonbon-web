import { confirmDialog } from '@/shared/ui/confirm'
import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { MapPinIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { ADDRESSES_KEY, MAX_ADDRESSES, useAddresses, type DeliveryAddress } from '@/entities/delivery'
import { PasswordCard, ProfileCard, SessionsCard, useProfile } from '@/features/account-settings'
import { AddressFormDialog } from '@/features/delivery-place'
import { api, problemMessage } from '@/shared/api'
import { appPath } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Skeleton } from '@/shared/ui/skeleton'

type Tab = 'profile' | 'addresses' | 'security'

/** The customer's account: who they are, where they get food delivered, and how they sign in. */
export function CustomerAccountPage() {
  const profile = useProfile()
  const [tab, setTab] = useState<Tab>('profile')
  const hasPassword = profile.data?.hasPassword !== false
  const tabs: { id: Tab; label: string }[] = [
    { id: 'profile', label: t('Thông tin cá nhân') },
    { id: 'addresses', label: t('Địa chỉ giao hàng') },
    { id: 'security', label: t('Đăng nhập và bảo mật') },
  ]
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-title-2 font-semibold">{t('Tài khoản')}</h1>
      <div role="tablist" className="flex gap-1 border-b border-grey-200">
        {tabs.map(({ id, label }) => (
          <button
            key={id}
            role="tab"
            type="button"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn('-mb-px border-b-2 px-3 py-2 text-ui outline-none', tab === id ? 'border-ink font-medium text-ink' : 'border-transparent text-muted-foreground hover:text-ink')}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'profile' ? <ProfileCard /> : null}
      {tab === 'addresses' ? <AddressesCard /> : null}
      {tab === 'security' ? (
        <div className="flex flex-col gap-8">
          {hasPassword ? <PasswordCard /> : null}
          <SessionsCard hasPassword={hasPassword} loginPath={appPath('/login')} />
        </div>
      ) : null}
    </div>
  )
}

function AddressesCard() {
  const queryClient = useQueryClient()
  const addresses = useAddresses()
  const list = addresses.data ?? []
  const [editing, setEditing] = useState<DeliveryAddress | null | undefined>(undefined)
  const refresh = () => queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY })
  const makeDefault = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.PATCH('/api/account/addresses/{id}/default', { params: { path: { id } } })
      if (error) throw error
    },
    onSuccess: refresh,
    onError: (e) => toast.error(problemMessage(e)),
  })
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await api.DELETE('/api/account/addresses/{id}', { params: { path: { id } } })
      if (error) throw error
    },
    onSuccess: () => {
      toast.success(t('Đã xoá địa chỉ'))
      return refresh()
    },
    onError: (e) => toast.error(problemMessage(e)),
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Địa chỉ giao hàng')}</CardTitle>
        <CardDescription>{t('Tối đa {v0} địa chỉ. Địa chỉ mặc định được chọn sẵn khi đặt món.', { v0: MAX_ADDRESSES })}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {addresses.isPending ? <Skeleton className="h-16 rounded-lg" /> : null}
        {addresses.isSuccess && list.length === 0 ? <p className="text-body-sm text-muted-foreground">{t('Bạn chưa lưu địa chỉ nào.')}</p> : null}
        <ul className="flex flex-col gap-2">
          {list.map((a) => (
            <li key={a.id} className="flex items-start gap-3 rounded-lg border border-grey-200 p-3">
              <MapPinIcon className="mt-0.5 size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-ui font-semibold">{a.label || t('Địa chỉ')}</span>
                  {a.isDefault ? <span className="rounded-md bg-grey-100 px-1.5 py-0.5 text-caption">{t('Mặc định')}</span> : null}
                </div>
                <p className="text-body-sm">{[a.detail, a.formattedAddress].filter(Boolean).join(', ')}</p>
                <p className="text-caption text-text-tertiary">{[a.recipientName, a.recipientPhone].filter(Boolean).join(' · ')}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {!a.isDefault ? (
                  <Button variant="ghost" size="icon" aria-label={t('Đặt làm mặc định')} title={t('Đặt làm mặc định')} disabled={makeDefault.isPending} onClick={() => makeDefault.mutate(a.id!)}>
                    <StarIcon />
                  </Button>
                ) : null}
                <Button variant="ghost" size="icon" aria-label={t('Sửa')} title={t('Sửa')} onClick={() => setEditing(a)}>
                  <PencilIcon />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('Xoá')}
                  title={t('Xoá')}
                  disabled={remove.isPending}
                  onClick={async () => {
                    if (await confirmDialog(t('Xoá địa chỉ “{v0}”?', { v0: a.label || a.formattedAddress || '' }))) remove.mutate(a.id!)
                  }}
                >
                  <Trash2Icon />
                </Button>
              </div>
            </li>
          ))}
        </ul>
        {list.length < MAX_ADDRESSES ? (
          <Button variant="outline" className="self-start" onClick={() => setEditing(null)}>
            <PlusIcon />
            {t('Thêm địa chỉ')}
          </Button>
        ) : null}
        <AddressFormDialog
          open={editing !== undefined}
          onOpenChange={(open) => !open && setEditing(undefined)}
          address={editing ?? undefined}
          count={list.length}
          onSaved={() => {
            setEditing(undefined)
            void refresh()
          }}
        />
      </CardContent>
    </Card>
  )
}
