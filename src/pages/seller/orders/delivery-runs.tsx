import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowDownIcon, ArrowUpIcon, TruckIcon, XIcon } from 'lucide-react'
import { useState } from 'react'
import { SHOP_ORDERS_KEY, useShopOrders } from '@/entities/order'
import { api, problemCode, problemMessage, type components } from '@/shared/api'
import { t } from '@/shared/i18n'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Checkbox } from '@/shared/ui/checkbox'
import { FormError } from '@/widgets/auth-shell'

type Run = components['schemas']['DeliveryRun']
type Stop = components['schemas']['DeliveryRunStop']

const RUNS_KEY = ['merchant', 'delivery-runs'] as const
/** Above this many orders a run gets a gentle reminder (the backend says so too). */
const ADVISED_SIZE = 4

const RISK: Record<string, { label: string; tone: 'success' | 'warning' | 'danger' }> = {
  OK: { label: t('Kịp giờ'), tone: 'success' },
  TIGHT: { label: t('Sát giờ'), tone: 'warning' },
  LATE: { label: t('Sẽ trễ'), tone: 'danger' },
}

function useRuns(live: boolean) {
  return useQuery({
    queryKey: [...RUNS_KEY, 'active'],
    refetchInterval: live ? false : 10_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/delivery-runs')
      if (error || !data) throw error
      return data
    },
  })
}

function useSuggestions() {
  return useQuery({
    queryKey: [...RUNS_KEY, 'suggestions'],
    refetchInterval: 30_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/merchant/delivery-runs/suggestions')
      if (error || !data) throw error
      return data
    },
  })
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => {
    void queryClient.invalidateQueries({ queryKey: RUNS_KEY })
    void queryClient.invalidateQueries({ queryKey: SHOP_ORDERS_KEY })
  }
}

/** The shop's delivery runs: what could go together, building a run, and the runs being prepared or on the road. */
export function DeliveryRuns({ live, onOpen }: { live: boolean; onOpen: (id: string) => void }) {
  const runs = useRuns(live)
  const suggestions = useSuggestions()
  const candidates = useShopOrders({ statuses: ['CONFIRMED', 'PREPARING'], oldestFirst: true }, live)
  const refresh = useRefresh()
  const [picked, setPicked] = useState<string[]>([])
  const [risk, setRisk] = useState<{ ids: string[]; message: string } | null>(null)

  const create = useMutation({
    mutationFn: async ({ ids, acknowledge }: { ids: string[]; acknowledge: boolean }) => {
      const { data, error } = await api.POST('/api/merchant/delivery-runs', { body: { orderIds: ids, acknowledgeRisk: acknowledge } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => {
      setPicked([])
      setRisk(null)
      refresh()
    },
    onError: (error, { ids }) => {
      if (problemCode(error) === 'RUN_RISK_UNCONFIRMED') setRisk({ ids, message: problemMessage(error) })
    },
  })

  const busy = new Set((runs.data ?? []).flatMap((r) => (r.stops ?? []).map((s) => s.orderId)))
  const free = (candidates.data?.items ?? []).filter((o) => !busy.has(o.id))
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))
  const build = (ids: string[]) => {
    setRisk(null)
    create.mutate({ ids, acknowledge: false })
  }

  return (
    <div className="grid gap-4">
      {(suggestions.data ?? []).length > 0 ? (
        <Card size="sm">
          <CardHeader>
            <CardTitle>{t('Gợi ý đi chung')}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-2">
            {(suggestions.data ?? []).map((s) => (
              <div key={(s.orderIds ?? []).join()} className="flex flex-wrap items-center justify-between gap-2 rounded-sm border px-3 py-2">
                <span className="text-body-sm">
                  {(s.numbers ?? []).map((n) => `#${n}`).join(', ')}
                  <span className="text-muted-foreground"> · {t('giao hết trong khoảng {v0} phút', { v0: s.maxEtaMinutes })}</span>
                </span>
                <Button size="sm" disabled={create.isPending} onClick={() => build(s.orderIds ?? [])}>
                  {t('Gom {v0} đơn', { v0: (s.orderIds ?? []).length })}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}

      <Card size="sm">
        <CardHeader>
          <CardTitle>{t('Tự chọn đơn để gom')}</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          {free.length === 0 ? (
            <p className="text-body-sm text-muted-foreground">{t('Chưa có đơn đã nhận nào ngoài chuyến.')}</p>
          ) : (
            <div className="grid gap-2">
              {free.map((o) => (
                <Checkbox
                  key={o.id}
                  id={`run-pick-${o.id}`}
                  checked={picked.includes(o.id!)}
                  onChange={() => toggle(o.id!)}
                  label={`#${o.number} · ${o.customerName ?? ''}`}
                  description={o.itemsPreview}
                />
              ))}
            </div>
          )}
          {picked.length > ADVISED_SIZE ? (
            <p className="text-body-sm text-warning-fg">{t('Nên giao tối đa khoảng {v0} đơn mỗi chuyến để đồ ăn không nguội.', { v0: ADVISED_SIZE })}</p>
          ) : null}
          {risk ? (
            <div className="grid gap-2 rounded-sm bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg" role="alert">
              <p>{risk.message}</p>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={create.isPending} onClick={() => create.mutate({ ids: risk.ids, acknowledge: true })}>
                  {t('Vẫn gom')}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setRisk(null)}>
                  {t('Thôi')}
                </Button>
              </div>
            </div>
          ) : null}
          {create.isError && !risk ? <FormError message={problemMessage(create.error)} /> : null}
          <div>
            <Button disabled={picked.length < 2 || create.isPending} onClick={() => build(picked)}>
              <TruckIcon /> {t('Tạo chuyến ({v0} đơn)', { v0: picked.length })}
            </Button>
          </div>
        </CardContent>
      </Card>

      {runs.isPending ? null : (runs.data ?? []).length === 0 ? (
        <p className="text-body-sm text-muted-foreground">{t('Chưa có chuyến giao nào đang chuẩn bị hoặc đang chạy.')}</p>
      ) : (
        (runs.data ?? []).map((run) => <RunCard key={run.id} run={run} onOpen={onOpen} />)
      )}
    </div>
  )
}

function RunCard({ run, onOpen }: { run: Run; onOpen: (id: string) => void }) {
  const refresh = useRefresh()
  const planned = run.status === 'PLANNED'
  const stops = run.stops ?? []
  const [risk, setRisk] = useState<{ ids: string[]; message: string } | null>(null)

  const act = useMutation({
    mutationFn: async (action: { kind: 'start' } | { kind: 'cancel' } | { kind: 'delivered'; orderId: string } | { kind: 'stops'; ids: string[]; acknowledge: boolean }) => {
      const id = run.id!
      const path = { params: { path: { id } } }
      const result =
        action.kind === 'start'
          ? await api.POST('/api/merchant/delivery-runs/{id}/start', path)
          : action.kind === 'cancel'
            ? await api.POST('/api/merchant/delivery-runs/{id}/cancel', path)
            : action.kind === 'delivered'
              ? await api.POST('/api/merchant/delivery-runs/{id}/stops/{orderId}/delivered', { params: { path: { id, orderId: action.orderId } } })
              : await api.PUT('/api/merchant/delivery-runs/{id}/stops', { ...path, body: { orderIds: action.ids, ordered: true, acknowledgeRisk: action.acknowledge } })
      if (result.error) throw result.error
      return result.data
    },
    onSuccess: () => {
      setRisk(null)
      refresh()
    },
    onError: (error, action) => {
      if (action.kind === 'stops' && problemCode(error) === 'RUN_RISK_UNCONFIRMED') setRisk({ ids: action.ids, message: problemMessage(error) })
    },
  })

  const ids = stops.map((s) => s.orderId!)
  const move = (index: number, by: -1 | 1) => {
    const next = [...ids]
    ;[next[index], next[index + by]] = [next[index + by], next[index]]
    act.mutate({ kind: 'stops', ids: next, acknowledge: false })
  }
  const drop = (orderId: string) => act.mutate({ kind: 'stops', ids: ids.filter((x) => x !== orderId), acknowledge: false })

  return (
    <Card size="sm">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TruckIcon className="size-4" aria-hidden="true" />
          {planned ? t('Chuyến đang chuẩn bị') : t('Chuyến đang giao')} · {t('{v0} đơn', { v0: stops.length })}
        </CardTitle>
      </CardHeader>
      <CardContent className="grid gap-3">
        <ol className="divide-y rounded-sm border">
          {stops.map((s, i) => (
            <StopRow
              key={s.orderId}
              stop={s}
              planned={planned}
              busy={act.isPending}
              first={i === 0}
              last={i === stops.length - 1}
              canDrop={stops.length > 2}
              onOpen={() => onOpen(s.orderId!)}
              onUp={() => move(i, -1)}
              onDown={() => move(i, 1)}
              onDrop={() => drop(s.orderId!)}
              onDelivered={() => act.mutate({ kind: 'delivered', orderId: s.orderId! })}
            />
          ))}
        </ol>
        {run.advice ? <p className="text-body-sm text-warning-fg">{run.advice}</p> : null}
        {(run.warnings ?? []).map((w) => (
          <p key={w} className="text-body-sm text-warning-fg">
            {w}
          </p>
        ))}
        {risk ? (
          <div className="grid gap-2 rounded-sm bg-warning-subtle px-3 py-2 text-body-sm text-warning-fg" role="alert">
            <p>{risk.message}</p>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" disabled={act.isPending} onClick={() => act.mutate({ kind: 'stops', ids: risk.ids, acknowledge: true })}>
                {t('Vẫn đổi')}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRisk(null)}>
                {t('Thôi')}
              </Button>
            </div>
          </div>
        ) : null}
        {act.isError && !risk ? <FormError message={problemMessage(act.error)} /> : null}
        {planned ? (
          <div className="flex flex-wrap gap-2">
            <Button disabled={act.isPending} onClick={() => act.mutate({ kind: 'start' })}>
              {t('Bắt đầu giao chuyến')}
            </Button>
            <Button variant="outline" disabled={act.isPending} onClick={() => act.mutate({ kind: 'cancel' })}>
              {t('Bỏ chuyến')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}

function StopRow(props: {
  stop: Stop
  planned: boolean
  busy: boolean
  first: boolean
  last: boolean
  canDrop: boolean
  onOpen: () => void
  onUp: () => void
  onDown: () => void
  onDrop: () => void
  onDelivered: () => void
}) {
  const { stop, planned, busy } = props
  const risk = stop.risk ? RISK[stop.risk] : undefined
  return (
    <li className="flex flex-wrap items-center gap-3 px-3 py-2">
      <span className="w-6 font-medium tabular-nums">{stop.stop}</span>
      <div className="min-w-0 flex-1">
        <button type="button" className="font-medium hover:underline" onClick={props.onOpen}>
          #{stop.number} · {stop.customerName}
        </button>
        <p className="truncate text-body-sm text-muted-foreground">{stop.address}</p>
      </div>
      {stop.expectedMinutes != null ? (
        <span className="text-body-sm tabular-nums text-muted-foreground">{t('~{v0} phút', { v0: planned ? stop.etaMinutes : stop.expectedMinutes })}</span>
      ) : null}
      {risk ? <Badge tone={risk.tone}>{risk.label}</Badge> : null}
      {planned ? (
        <span className="flex gap-1">
          <Button size="icon-sm" variant="ghost" aria-label={t('Lên trước')} disabled={busy || props.first} onClick={props.onUp}>
            <ArrowUpIcon />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={t('Xuống sau')} disabled={busy || props.last} onClick={props.onDown}>
            <ArrowDownIcon />
          </Button>
          <Button size="icon-sm" variant="ghost" aria-label={t('Bỏ khỏi chuyến')} disabled={busy || !props.canDrop} onClick={props.onDrop}>
            <XIcon />
          </Button>
        </span>
      ) : stop.status === 'OUT_FOR_DELIVERY' ? (
        <Button size="sm" variant="outline" disabled={busy} onClick={props.onDelivered}>
          {t('Đã giao điểm này')}
        </Button>
      ) : (
        <Badge tone="neutral">{stop.status === 'DELIVERED' ? t('Đã giao') : t('Đã kết thúc')}</Badge>
      )}
    </li>
  )
}
