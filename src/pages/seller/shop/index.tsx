import { confirmDialog } from '@/shared/ui/confirm'
import { TriangleAlertIcon } from 'lucide-react'
import { useState } from 'react'
import { useApplyShop, useShop, type ShopApplication } from '@/entities/shop'
import { ShopAddressFields, validateShopAddress, type ShopAddressValue } from '@/features/shop-address'
import { api, problemMessage, type components } from '@/shared/api'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'
import { Input } from '@/shared/ui/input'
import { FormRow } from '@/shared/ui/form-row'
import { compactPhone, isEmail, isVnPhone, requiredText, type Errors } from '@/shared/lib/validate'
import { DangerLinkCard } from '@/shared/ui/danger-link-card'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { t } from '@/shared/i18n'
import { CoverCard, LogoCard, QrCard } from './brand-cards'

type Update = components['schemas']['ShopProfileUpdateRequest']

/**
 * An approved shop's details (edit-store-info.md). A new address sends the shop back to review; everything else
 * applies at once. Delivery settings and order intake live in the shipping page.
 */
export function SellerShopPage() {
  const shop = useShop()
  if (shop.isPending) return <Skeleton className="h-96 max-w-4xl" />
  if (shop.isError) return <FormError message={problemMessage(shop.error)} />
  return (
    <div className="flex max-w-4xl flex-col gap-10">
      <h1 className="text-title-1">{t('Hồ sơ cửa hàng')}</h1>
      <InfoCard key={`info-${shop.data.shop?.name}-${shop.data.shop?.address?.placeId}`} shop={shop.data} />
      <LogoCard shop={shop.data} />
      <CoverCard shop={shop.data} />
      <QrCard shop={shop.data} />
      <DangerLinkCard
        title={t('Đóng cửa hàng')}
        description={t('Đóng hẳn cửa hàng, không mở lại được. Muốn bán lại phải mở một cửa hàng mới.')}
        to="/focus/close-shop"
        action={t('Đóng cửa hàng')}
      />
    </div>
  )
}

/** What the seller typed, with https:// in front when they left it out; empty stays empty (clears the site). */
function withScheme(value: string) {
  const v = value.trim()
  return v === '' || /^https?:\/\//i.test(v) ? v : `https://${v}`
}

function InfoCard({ shop }: { shop: ShopApplication }) {
  const a = shop.shop?.address
  const [name, setName] = useState(shop.shop?.name ?? '')
  const [phone, setPhone] = useState(shop.shop?.phone ?? '')
  const [email, setEmail] = useState(shop.shop?.email ?? '')
  const [website, setWebsite] = useState(shop.shop?.website ?? '')
  const [address, setAddress] = useState<ShopAddressValue>({
    provinceCode: a?.provinceCode ?? undefined,
    wardCode: a?.wardCode ?? undefined,
    detail: a?.detail ?? '',
    lat: a?.lat ?? undefined,
    lng: a?.lng ?? undefined,
  })
  const [problems, setProblems] = useState<Errors>({})
  const save = useApplyShop((body: Update) => api.PATCH('/api/merchant/shop', { body }), t('Đã lưu thông tin cửa hàng. Khách thấy thay đổi trên trang quán ngay.'))
  const disabled = save.isPending || shop.status !== 'APPROVED'
  const errors = { ...save.fieldErrors, ...problems }
  /** A new place (province, ward or map point) sends the shop back to review; the detail alone does not. */
  const moves = address.provinceCode !== (a?.provinceCode ?? undefined) || address.wardCode !== (a?.wardCode ?? undefined) || address.lat !== (a?.lat ?? undefined) || address.lng !== (a?.lng ?? undefined)

  const submit = async () => {
    const found: Errors = {}
    requiredText(found, 'name', name, t('tên cửa hàng'), 100)
    const p = compactPhone(phone)
    if (p === '') found.phone = t('Hãy nhập số điện thoại cửa hàng.')
    else if (!isVnPhone(p, 'any')) found.phone = t('Số điện thoại không hợp lệ: số di động hoặc số bàn có mã vùng, ví dụ 0912345678 hay 02838123456.')
    if (!isEmail(email.trim())) found.email = t('Email không hợp lệ.')
    const site = withScheme(website)
    if (site !== '' && !/^https?:\/\/[^\s.]+\.\S+$/.test(site)) found.website = t('Địa chỉ trang web không hợp lệ, ví dụ facebook.com/quancuaban.')
    Object.assign(found, validateShopAddress(address, true))
    setProblems(found)
    if (Object.keys(found).length > 0) return
    if (moves && !await confirmDialog(t('Đổi địa chỉ sẽ đưa cửa hàng về trạng thái chờ duyệt và tạm ngừng nhận đơn. Tiếp tục?'))) return
    save.mutate({
      name: name.trim(),
      phone: p,
      email: email.trim(),
      website: site,
      addressDetail: address.detail.trim(),
      ...(moves ? { provinceCode: address.provinceCode, wardCode: address.wardCode, lat: address.lat, lng: address.lng } : {}),
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('Thông tin cửa hàng')}</CardTitle>
        <CardDescription>{t('Tên và liên hệ áp dụng ngay. Đổi địa chỉ thì cửa hàng tạm ẩn cho tới khi được duyệt lại.')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          className="flex flex-col gap-5"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <FormRow label={t('Tên cửa hàng')} required htmlFor="info-name" error={errors.name}>
            <Input id="info-name" maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
          </FormRow>
          <ShopAddressFields value={address} onChange={setAddress} errors={errors} />
          {moves ? (
            <p className="flex items-center gap-2 rounded-sm bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg">
              <TriangleAlertIcon className="size-4 shrink-0" />{t(' Lưu địa chỉ mới sẽ gửi cửa hàng đi duyệt lại.')}
            </p>
          ) : null}
          <FormRow label={t('Số điện thoại')} required htmlFor="info-phone" hint={t('Số điện thoại Việt Nam, ví dụ 0912345678.')} error={errors.phone}>
            <Input id="info-phone" type="tel" inputMode="tel" maxLength={15} placeholder="0912345678" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </FormRow>
          <FormRow label="Email" required htmlFor="info-email" error={errors.email}>
            <Input id="info-email" type="email" autoComplete="email" maxLength={255} value={email} onChange={(e) => setEmail(e.target.value)} />
          </FormRow>
          <FormRow label={t('Trang web')} htmlFor="info-website" hint={t('Trang web hoặc fanpage của quán. Khách thấy ở mục Chi tiết trên trang quán. Để trống nếu không có.')} error={errors.website}>
            <Input id="info-website" type="url" inputMode="url" maxLength={300} placeholder="facebook.com/quancuaban" value={website} onChange={(e) => setWebsite(e.target.value)} />
          </FormRow>
          <Button type="submit" className="self-end" disabled={disabled}>
            {t('Lưu thông tin')}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
