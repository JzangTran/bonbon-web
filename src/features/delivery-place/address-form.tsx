import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { MapPinIcon } from 'lucide-react'
import { toast } from 'sonner'
import { ADDRESSES_KEY, MAX_ADDRESSES, usePickedPlace, type DeliveryAddress } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { api, problemMessage } from '@/shared/api'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { PlaceSearch, type Suggestion } from './place-search'

const LABELS = [t('Nhà'), t('Công ty'), t('Khác')]
const compactPhone = (v: string) => v.replace(/[\s.-]/g, '')

/**
 * Adds a delivery address, or changes one (`address`): a name for it, the place (from the suggestions), the floor or room, who
 * receives the food and their phone. The server checks the place and keeps at most ten addresses.
 */
export function AddressFormDialog({
  open,
  onOpenChange,
  address,
  count = 0,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  address?: DeliveryAddress | null
  count?: number
  onSaved?: (address: DeliveryAddress) => void
}) {
  const { session } = useSession()
  const queryClient = useQueryClient()
  const [label, setLabel] = useState(address?.label ?? LABELS[0])
  // a new address starts from the place already chosen on the home page, so it is not typed twice
  const picked = usePickedPlace()
  const [place, setPlace] = useState<Suggestion | null>(
    !address && picked?.placeId && !picked.addressId ? { placeId: picked.placeId, name: picked.text, detail: picked.text } : null,
  )
  const [detail, setDetail] = useState(address?.detail ?? '')
  const [name, setName] = useState(address?.recipientName ?? session?.name ?? '')
  const [phone, setPhone] = useState(address?.recipientPhone ?? '')
  const [note, setNote] = useState(address?.note ?? '')
  const [makeDefault, setMakeDefault] = useState(count === 0)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const full = !address && count >= MAX_ADDRESSES

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    if (!address && !place) return setError(t('Chọn địa chỉ trong danh sách gợi ý.'))
    if (!/^0\d{9}$/.test(compactPhone(phone))) return setError(t('Số điện thoại gồm 10 chữ số, bắt đầu bằng 0.'))
    setBusy(true)
    const body = { label: label.trim(), detail: detail.trim() || undefined, recipientName: name.trim(), recipientPhone: compactPhone(phone), note: note.trim() || undefined }
    const result = address?.id
      ? await api.PATCH('/api/account/addresses/{id}', { params: { path: { id: address.id } }, body: { ...body, ...(place ? { placeId: place.placeId } : {}) } })
      : await api.POST('/api/account/addresses', { body: { ...body, placeId: place!.placeId, makeDefault } })
    setBusy(false)
    if (result.error || !result.data) return setError(problemMessage(result.error))
    await queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY })
    toast.success(address ? t('Đã lưu địa chỉ.') : t('Đã thêm địa chỉ giao hàng.'))
    onSaved?.(result.data as DeliveryAddress)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{address ? t('Sửa địa chỉ') : t('Thêm địa chỉ giao hàng')}</DialogTitle>
          <DialogDescription>{t('Quán giao tới địa chỉ này và gọi số điện thoại này khi tới nơi.')}</DialogDescription>
        </DialogHeader>
        {full ? (
          <p className="text-body-sm text-muted-foreground">{t('Bạn đã có {v0} địa chỉ, mức tối đa. Xoá bớt một địa chỉ để thêm địa chỉ mới.', { v0: MAX_ADDRESSES })}</p>
        ) : (
          <form id="address-form" onSubmit={save} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label>{t('Tên gợi nhớ')}</Label>
              <div className="flex flex-wrap gap-2">
                {LABELS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    aria-pressed={label === l}
                    onClick={() => setLabel(l)}
                    className={`h-8 rounded-full border px-3 text-ui ${label === l ? 'border-ink bg-ink text-white' : 'border-grey-200 hover:bg-grey-50'}`}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>{t('Địa chỉ')}</Label>
              {place || address?.formattedAddress ? (
                <div className="flex items-start gap-2 rounded-md border border-grey-200 bg-grey-50 px-3 py-2">
                  <MapPinIcon className="mt-0.5 size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
                  <span className="min-w-0 flex-1 text-ui">{place?.detail ?? address?.formattedAddress}</span>
                  <button type="button" className="text-link text-caption" onClick={() => setPlace(null)}>
                    {t('Đổi')}
                  </button>
                </div>
              ) : null}
              {!place ? <PlaceSearch onPick={setPlace} autoFocus={!address} /> : null}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-detail">{t('Tầng, phòng, toà (không bắt buộc)')}</Label>
              <Input id="addr-detail" value={detail} onChange={(e) => setDetail(e.target.value)} maxLength={200} placeholder={t('Ví dụ: Toà S2.05, căn 1203')} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-name">{t('Người nhận')}</Label>
                <Input id="addr-name" required value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="addr-phone">{t('Số điện thoại')}</Label>
                <Input id="addr-phone" required inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} maxLength={14} placeholder="09xx xxx xxx" />
              </div>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="addr-note">{t('Ghi chú cho người giao (không bắt buộc)')}</Label>
              <Input id="addr-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder={t('Ví dụ: gọi khi tới sảnh')} />
            </div>
            {!address && count > 0 ? (
              <label className="flex items-center gap-2 text-ui">
                <input type="checkbox" checked={makeDefault} onChange={(e) => setMakeDefault(e.target.checked)} className="size-4 accent-(--bb-accent)" />
                {t('Đặt làm địa chỉ mặc định')}
              </label>
            ) : null}
            {error ? <p role="alert" className="text-body-sm text-destructive">{error}</p> : null}
          </form>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('Huỷ')}
          </Button>
          {!full ? (
            <Button type="submit" form="address-form" disabled={busy}>
              {busy ? t('Đang lưu…') : t('Lưu địa chỉ')}
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
