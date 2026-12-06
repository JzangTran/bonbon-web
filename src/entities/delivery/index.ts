import { useQuery } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { api, type components } from '@/shared/api'
import { t } from '@/shared/i18n'

export type DeliveryAddress = components['schemas']['DeliveryAddress']
export type Point = { lat: number; lng: number }

export const ADDRESSES_KEY = ['account', 'addresses'] as const
/** Server cap on saved addresses. */
export const MAX_ADDRESSES = 10

/** The customer's saved delivery addresses, default first. Off for a guest. */
export function useAddresses(enabled = true) {
  return useQuery({
    queryKey: ADDRESSES_KEY,
    enabled,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/account/addresses')
      if (error || !data) throw error
      return data
    },
  })
}

/**
 * A place picked for this visit: from the address suggestions, the browser's position, or a saved address. Kept in this browser
 * (a guest uses it to see which shops deliver there; a customer's saved address wins once they choose one).
 */
export type PickedPlace = { text: string; placeId?: string; lat: number; lng: number; addressId?: string }

const PLACE_KEY = 'bonbon.web.deliveryPlace'
const watchers = new Set<() => void>()
let picked: PickedPlace | null = read()

function read(): PickedPlace | null {
  try {
    const raw = localStorage.getItem(PLACE_KEY)
    const v = raw ? (JSON.parse(raw) as PickedPlace) : null
    return v && typeof v.lat === 'number' && typeof v.lng === 'number' ? v : null
  } catch {
    return null
  }
}

/** Deliver to this place (or, with null, back to the customer's default address). */
export function pickPlace(place: PickedPlace | null) {
  picked = place
  if (place) localStorage.setItem(PLACE_KEY, JSON.stringify(place))
  else localStorage.removeItem(PLACE_KEY)
  watchers.forEach((notify) => notify())
}

export function usePickedPlace() {
  return useSyncExternalStore(
    (notify) => {
      watchers.add(notify)
      return () => watchers.delete(notify)
    },
    () => picked,
  )
}

/** Why the browser's position could not be read. */
export type LocateResult = { ok: true; place: PickedPlace } | { ok: false; reason: 'denied' | 'unavailable' }

/** Asks the browser where it is (once, on a click), then the address there. */
export function locateNow(): Promise<LocateResult> {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve({ ok: false, reason: 'unavailable' })
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const point = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        const { data } = await api.GET('/api/geo/reverse', { params: { query: point } })
        resolve({ ok: true, place: { text: data?.formattedAddress ?? t('Vị trí hiện tại'), placeId: data?.placeId, ...point } })
      },
      (error) => resolve({ ok: false, reason: error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable' }),
      { enableHighAccuracy: false, timeout: 12_000, maximumAge: 5 * 60_000 },
    )
  })
}

/**
 * The point the shop list and menus are worked out for: the place picked in this browser, else a signed-in customer's default
 * address. `missing` means nothing is set yet (ask for an address).
 */
export function useDeliveryPoint(signedIn: boolean) {
  const addresses = useAddresses(signedIn)
  const place = usePickedPlace()
  if (place) return { loading: false, missing: false, text: place.text, label: undefined as string | undefined, position: { lat: place.lat, lng: place.lng } as Point | null, addressId: place.addressId }
  if (signedIn) {
    const address = addresses.data?.find((a) => a.isDefault) ?? addresses.data?.[0]
    return {
      loading: addresses.isPending,
      missing: !!addresses.data && !address,
      text: address?.formattedAddress,
      label: address?.label,
      position: address?.lat !== undefined && address?.lng !== undefined ? ({ lat: address.lat, lng: address.lng } as Point) : null,
      addressId: address?.id,
    }
  }
  return { loading: false, missing: true, text: undefined, label: undefined, position: null as Point | null, addressId: undefined }
}

/** Straight-line distance in kilometres. */
export function distanceKm(from: Point, to: Point) {
  const rad = (d: number) => (d * Math.PI) / 180
  const dLat = rad(to.lat - from.lat)
  const dLng = rad(to.lng - from.lng)
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(from.lat)) * Math.cos(rad(to.lat)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}
