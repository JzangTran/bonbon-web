import { useState } from 'react'
import { CheckIcon, HomeIcon, LocateFixedIcon, PlusIcon } from 'lucide-react'
import { toast } from 'sonner'
import { locateNow, pickPlace, useAddresses, useDeliveryPoint, type DeliveryAddress } from '@/entities/delivery'
import { placeOf } from '@/entities/geo'
import { useSession } from '@/entities/session'
import { t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/shared/ui/dialog'
import { AddressFormDialog } from './address-form'
import { PlaceSearch } from './place-search'

/**
 * Where to deliver: a saved address (signed in), the browser's position, or any place typed in. The choice decides which shops are
 * listed; ordering then uses a saved address.
 */
export function ChoosePlaceDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { session } = useSession()
  const customer = session?.role === 'CUSTOMER'
  const addresses = useAddresses(customer)
  const point = useDeliveryPoint(customer)
  const [locating, setLocating] = useState(false)
  const [adding, setAdding] = useState(false)

  const done = () => onOpenChange(false)
  const chooseSaved = (a: DeliveryAddress) => {
    if (a.lat === undefined || a.lng === undefined) return
    pickPlace({ text: a.formattedAddress ?? '', lat: a.lat, lng: a.lng, addressId: a.id, placeId: a.placeId })
    done()
  }
  const here = async () => {
    setLocating(true)
    const result = await locateNow()
    setLocating(false)
    if (result.ok) {
      pickPlace(result.place)
      done()
    } else toast.error(result.reason === 'denied' ? t('Trình duyệt chưa cho phép lấy vị trí. Hãy gõ địa chỉ bên dưới.') : t('Không lấy được vị trí lúc này. Hãy gõ địa chỉ bên dưới.'))
  }

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('Giao đến đâu?')}</DialogTitle>
            <DialogDescription>{t('bonbon chỉ hiện các quán giao được tới địa chỉ bạn chọn.')}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-4">
            <PlaceSearch
              autoFocus
              onPick={async (s) => {
                try {
                  const p = await placeOf(s.placeId)
                  pickPlace({ text: p.formattedAddress ?? s.detail, placeId: s.placeId, lat: p.lat, lng: p.lng })
                  done()
                } catch {
                  toast.error(t('Không mở được địa chỉ này. Hãy chọn địa chỉ khác.'))
                }
              }}
            />
            <Button variant="outline" className="justify-start" onClick={() => void here()} disabled={locating}>
              <LocateFixedIcon />
              {locating ? t('Đang lấy vị trí…') : t('Dùng vị trí hiện tại')}
            </Button>
            {customer ? (
              <div className="flex flex-col gap-1">
                <p className="text-caption text-text-tertiary">{t('Địa chỉ đã lưu')}</p>
                {(addresses.data ?? []).map((a) => {
                  const on = point.addressId === a.id
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => chooseSaved(a)}
                      className="flex items-start gap-2.5 rounded-md px-2 py-2 text-left outline-none hover:bg-grey-50 focus-visible:bg-grey-50"
                    >
                      <HomeIcon className="mt-0.5 size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-ui font-medium text-ink">
                          {a.label}
                          {a.isDefault ? <span className="ml-2 text-caption font-normal text-text-tertiary">{t('Mặc định')}</span> : null}
                        </span>
                        <span className="block truncate text-caption text-text-tertiary">{a.formattedAddress}</span>
                      </span>
                      {on ? <CheckIcon className="mt-0.5 size-4 text-ink" aria-hidden="true" /> : null}
                    </button>
                  )
                })}
                <button type="button" onClick={() => setAdding(true)} className="flex items-center gap-2.5 rounded-md px-2 py-2 text-left text-ui text-link hover:bg-grey-50">
                  <PlusIcon className="size-4" aria-hidden="true" />
                  {t('Thêm địa chỉ mới')}
                </button>
              </div>
            ) : null}
          </div>
        </DialogContent>
      </Dialog>
      {adding ? (
        <AddressFormDialog
          open
          onOpenChange={setAdding}
          count={addresses.data?.length ?? 0}
          onSaved={(a) => {
            chooseSaved(a)
          }}
        />
      ) : null}
    </>
  )
}
