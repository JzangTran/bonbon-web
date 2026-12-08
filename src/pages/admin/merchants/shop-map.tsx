import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { XIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAreaCoverage, type CoverageShop } from '@/entities/merchant-directory'
import { problemMessage } from '@/shared/api'
import { intlLocale, t } from '@/shared/i18n'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { StatusPill } from '@/shared/ui/list-page'
import { Skeleton } from '@/shared/ui/skeleton'
import { FormError } from '@/widgets/auth-shell'
import { useShopPane } from './use-shop-pane'

const TILES = import.meta.env.VITE_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
/** Hà Nội, when there is no shop to frame. */
const FALLBACK: L.LatLngTuple = [21.0285, 105.8542]

/** A design token as a colour Leaflet can paint with. */
const token = (name: string, fallback: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback

/**
 * Every active shop on a map (the same list as Vùng phủ): a dot per shop, amber when its radius is far above its province's median.
 * Clicking one draws its delivery radius and opens its card, with the way to the shop's full page.
 */
export function ShopMap() {
  const [province, setProvince] = useState('')
  const [ward, setWard] = useState('')
  const [applied, setApplied] = useState({ province: '', ward: '' })
  const coverage = useAreaCoverage(applied.province, applied.ward, true)
  const shops = useMemo(() => (coverage.data?.items ?? []).filter((s) => s.lat != null && s.lng != null), [coverage.data])
  const [selected, setSelected] = useState<CoverageShop | null>(null)
  const [container, setContainer] = useState<HTMLDivElement | null>(null)
  const mapRef = useRef<L.Map | null>(null)
  const dots = useRef<L.LayerGroup | null>(null)
  const ring = useRef<L.Circle | null>(null)

  // The map itself, once.
  useEffect(() => {
    if (!container) return
    const map = L.map(container, { center: FALLBACK, zoom: 12, attributionControl: true })
    L.tileLayer(TILES, { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map)
    map.attributionControl.setPrefix(false)
    dots.current = L.layerGroup().addTo(map)
    mapRef.current = map
    return () => {
      map.remove()
      mapRef.current = null
      dots.current = null
      ring.current = null
    }
  }, [container])

  // One dot per shop; the view frames them whenever the list changes.
  useEffect(() => {
    const map = mapRef.current
    const layer = dots.current
    if (!map || !layer) return
    layer.clearLayers()
    const normal = token('--primary', '#e8590c')
    const odd = token('--warning', '#d97706')
    for (const s of shops) {
      L.circleMarker([s.lat!, s.lng!], { radius: 7, weight: 2, color: '#fff', fillColor: s.outlier ? odd : normal, fillOpacity: 1 })
        .bindTooltip(s.name ?? '', { direction: 'top', offset: [0, -6] })
        .on('click', () => setSelected(s))
        .addTo(layer)
    }
    if (shops.length > 0) map.fitBounds(L.latLngBounds(shops.map((s) => [s.lat!, s.lng!] as L.LatLngTuple)), { padding: [40, 40], maxZoom: 15 })
  }, [shops, container])

  // The chosen shop's delivery radius.
  useEffect(() => {
    const map = mapRef.current
    ring.current?.remove()
    ring.current = null
    if (!map || !selected || selected.lat == null || selected.lng == null) return
    const colour = token('--primary', '#e8590c')
    ring.current = L.circle([selected.lat, selected.lng], { radius: (selected.radiusKm ?? 0) * 1000, color: colour, weight: 1.5, fillColor: colour, fillOpacity: 0.08 }).addTo(map)
    map.fitBounds(ring.current.getBounds(), { padding: [40, 40], maxZoom: 16 })
  }, [selected])

  return (
    <div className="flex flex-col gap-4">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setSelected(null)
          setApplied({ province: province.trim(), ward: ward.trim() })
        }}
      >
        <Input className="w-48" placeholder={t('Tỉnh / thành')} aria-label={t('Lọc theo tỉnh hoặc thành')} value={province} onChange={(e) => setProvince(e.target.value)} />
        <Input className="w-48" placeholder={t('Phường / xã')} aria-label={t('Lọc theo phường hoặc xã')} value={ward} onChange={(e) => setWard(e.target.value)} />
        <Button type="submit" variant="outline">
          {t('Lọc')}
        </Button>
        {coverage.data ? (
          <span className="text-body-sm text-muted-foreground">{t('{v0} cửa hàng đang hoạt động', { v0: shops.length })}</span>
        ) : null}
      </form>
      {coverage.isError ? <FormError message={problemMessage(coverage.error)} /> : null}
      <div className="relative h-[calc(100dvh-16rem)] min-h-96 overflow-hidden rounded-xl border border-grey-200">
        {coverage.isPending ? <Skeleton className="absolute inset-0 z-[500]" /> : null}
        <div ref={setContainer} className="size-full" />
        {selected ? <ShopCard shop={selected} onClose={() => setSelected(null)} /> : null}
      </div>
    </div>
  )
}

function ShopCard({ shop, onClose }: { shop: CoverageShop; onClose: () => void }) {
  const pane = useShopPane()
  return (
    <div className="absolute top-3 right-3 z-[1000] flex w-80 max-w-[calc(100%-1.5rem)] flex-col gap-3 rounded-xl border border-grey-200 bg-card p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-ui font-semibold">{shop.name}</h2>
        <button type="button" onClick={onClose} aria-label={t('Đóng')} className="rounded-sm text-muted-foreground outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring">
          <XIcon className="size-4" aria-hidden="true" />
        </button>
      </div>
      <p className="text-small text-muted-foreground">{shop.address || [shop.ward, shop.province].filter(Boolean).join(', ') || '—'}</p>
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-small">
        <dt className="text-muted-foreground">{t('Bán kính giao')}</dt>
        <dd className="text-right tabular-nums">
          {shop.radiusKm} km
          {shop.outlier ? <StatusPill className="ml-1.5 bg-warning-subtle text-warning-fg">{t('Xem kỹ')}</StatusPill> : null}
        </dd>
        <dt className="text-muted-foreground">{t('Trung vị tỉnh')}</dt>
        <dd className="text-right tabular-nums">{shop.provinceMedianRadiusKm} km</dd>
        <dt className="text-muted-foreground">{t('Đơn đã giao')}</dt>
        <dd className="text-right tabular-nums">{(shop.deliveredOrders ?? 0).toLocaleString(intlLocale)}</dd>
      </dl>
      <Button asChild size="sm">
        <Link to={pane.href(shop.vendorId ?? '')}>{t('Xem chi tiết cửa hàng')}</Link>
      </Button>
    </div>
  )
}
