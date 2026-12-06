import { createContext, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { ListFilterIcon, XIcon } from 'lucide-react'
import { Popover as PopoverPrimitive } from 'radix-ui'
import { createPortal } from 'react-dom'
import { addDays, vietnamToday } from '@/shared/lib/date-range'
import { cn } from '@/shared/lib/utils'
import { t } from '@/shared/i18n'
import { Button } from './button'
import { Input } from './input'

/**
 * The filters of a list behind one "Lọc" button on the list's toolbar, in a popover. Every filter in use also shows as a chip
 * under the toolbar (`ActiveFilters`), with a cross to clear it, so the person always sees why the list is narrower.
 * The controls stay mounted while the popover is closed, so their chips stay too.
 */
type Chip = { text: string; clear: () => void }

class ChipStore {
  private chips = new Map<string, Chip>()
  private snapshot: [string, Chip][] = []
  private listeners = new Set<() => void>()
  subscribe = (l: () => void) => {
    this.listeners.add(l)
    return () => this.listeners.delete(l)
  }
  get = () => this.snapshot
  set(id: string, chip: Chip | null) {
    if (chip) this.chips.set(id, chip)
    else if (!this.chips.delete(id)) return
    this.snapshot = [...this.chips.entries()]
    this.listeners.forEach((l) => l())
  }
}

const Scope = createContext<{ store: ChipStore; reset: () => void } | null>(null)

/** Shows a filter in use as a chip; `onChange` is read from a ref so a new function every render does not loop. */
function useChip(text: string | null, clear: () => void) {
  const scope = useContext(Scope)
  const id = useId()
  const clearRef = useRef(clear)
  useEffect(() => {
    clearRef.current = clear
  })
  useEffect(() => {
    if (!scope) return
    scope.store.set(id, text ? { text, clear: () => clearRef.current() } : null)
    return () => scope.store.set(id, null)
  }, [scope, id, text])
}

export function FilterPanel({ active, onReset, children, note }: { active: number; onReset: () => void; children: ReactNode; note?: ReactNode }) {
  const [store] = useState(() => new ChipStore())
  const [open, setOpen] = useState(false)
  return (
    <Scope.Provider value={{ store, reset: onReset }}>
      <PopoverPrimitive.Root open={open} onOpenChange={setOpen}>
        <PopoverPrimitive.Trigger asChild>
          <Button variant="outline" size="sm" aria-label={active ? t('Lọc, {v0} bộ lọc đang bật', { v0: active }) : t('Lọc')}>
            <ListFilterIcon aria-hidden="true" />
            {t('Lọc')}
            {active ? <span className="rounded-full bg-primary px-1.5 text-caption font-semibold text-primary-foreground tabular-nums">{active}</span> : null}
          </Button>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal forceMount>
          <PopoverPrimitive.Content
            forceMount
            align="end"
            sideOffset={6}
            className="z-50 flex max-h-[min(36rem,var(--radix-popover-content-available-height))] w-80 flex-col rounded-xl bg-popover text-popover-foreground shadow-float outline-none data-[state=closed]:hidden"
          >
            <div className="flex items-center justify-between gap-2 border-b border-grey-100 px-4 py-2.5">
              <p className="text-ui font-semibold text-ink">{t('Bộ lọc')}</p>
              {active ? (
                <Button variant="ghost" size="sm" onClick={onReset}>
                  {t('Xoá tất cả')}
                </Button>
              ) : null}
            </div>
            <div className="flex flex-col gap-4 overflow-y-auto px-4 py-3">
              {note ? <p className="text-caption text-muted-foreground">{note}</p> : null}
              {children}
            </div>
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
      <ChipsPortal store={store} onReset={onReset} />
    </Scope.Provider>
  )
}

/** Where the chips of the page's filters go: `ListToolbar` puts this slot under the toolbar row. */
const ChipsHost = createContext<HTMLElement | null>(null)
export const ChipsHostProvider = ChipsHost.Provider

function ChipsPortal({ store, onReset }: { store: ChipStore; onReset: () => void }) {
  const chips = useSyncExternalStore(store.subscribe, store.get)
  const host = useContext(ChipsHost)
  if (!chips.length) return null
  const bar = (
    <div role="group" aria-label={t('Bộ lọc đang bật')} className="flex flex-wrap items-center gap-1.5">
      {chips.map(([id, c]) => (
        <span key={id} className="inline-flex h-7 items-center gap-1 rounded-sm border border-accent-border bg-accent-subtle pr-1 pl-2.5 text-caption text-ink">
          {c.text}
          <button type="button" aria-label={t('Bỏ lọc {v0}', { v0: c.text })} onClick={c.clear} className="grid size-5 place-items-center rounded-sm hover:bg-black/5">
            <XIcon aria-hidden="true" className="size-3.5" />
          </button>
        </span>
      ))}
      {chips.length > 1 ? (
        <button type="button" onClick={onReset} className="h-7 px-2 text-caption text-primary-ink hover:underline">
          {t('Xoá tất cả')}
        </button>
      ) : null}
    </div>
  )
  return host ? <PortalInto host={host}>{bar}</PortalInto> : bar
}

function PortalInto({ host, children }: { host: HTMLElement; children: ReactNode }) {
  return createPortal(children, host)
}

function Group({ label, id, children }: { label: string; id?: string; children: ReactNode }) {
  return (
    <div role="group" aria-labelledby={id} className="flex flex-col gap-1.5">
      <p id={id} className="text-caption font-semibold text-muted-foreground">
        {label}
      </p>
      {children}
    </div>
  )
}

const pill = (on: boolean) =>
  cn(
    'h-7 rounded-sm px-2.5 text-caption whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
    on ? 'bg-primary font-semibold text-primary-foreground' : 'bg-ws-fill text-foreground hover:bg-muted',
  )

export type FilterOption = { value: string; label: string }

/** One of a few values, as pills; the first pill ("Tất cả") clears the filter. */
export function FilterChoice({ label, options, value, onChange, allLabel = t('Tất cả') }: { label: string; options: FilterOption[]; value: string; onChange: (v: string) => void; allLabel?: string }) {
  const id = useId()
  const chosen = options.find((o) => o.value === value)
  useChip(chosen ? `${label}: ${chosen.label}` : null, () => onChange(''))
  return (
    <Group label={label} id={id}>
      <div className="flex flex-wrap gap-1.5">
        {[{ value: '', label: allLabel }, ...options].map((o) => (
          <button key={o.value || 'all'} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className={pill(value === o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </Group>
  )
}

/** A yes/no question that may also be left open: "Tất cả", then the two answers. */
export function FilterYesNo({ label, yes, no, value, onChange }: { label: string; yes: string; no: string; value: string; onChange: (v: string) => void }) {
  return <FilterChoice label={label} value={value} onChange={onChange} options={[{ value: 'true', label: yes }, { value: 'false', label: no }]} />
}

/** A single condition that is either on or off, as a checkbox ("Chỉ quá hạn"). */
export function FilterCheck({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  useChip(value === 'true' ? label : null, () => onChange(''))
  return (
    <label className="flex cursor-pointer items-center gap-2 text-body-sm text-ink">
      <input type="checkbox" className="size-4 accent-primary" checked={value === 'true'} onChange={(e) => onChange(e.target.checked ? 'true' : '')} />
      {label}
    </label>
  )
}

/** A long list of values (provinces) in a native select, which is the most usable on every device. */
export function FilterSelect({
  label,
  options,
  value,
  onChange,
  allLabel = t('Tất cả'),
  chip = true,
}: {
  label: string
  options: FilterOption[]
  value: string
  onChange: (v: string) => void
  allLabel?: string | null
  chip?: boolean
}) {
  const id = useId()
  const chosen = options.find((o) => o.value === value)
  useChip(chip && value ? `${label}: ${chosen?.label ?? value}` : null, () => onChange(''))
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption font-semibold text-muted-foreground">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-full rounded-md bg-grey-100 px-2 text-body-sm text-ink outline-none hover:bg-grey-200 focus-visible:outline-2 focus-visible:outline-ring"
      >
        {allLabel !== null ? <option value="">{allLabel}</option> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </div>
  )
}

/** Free text, applied a moment after the person stops typing. The draft is kept separately from the applied value. */
export function FilterText({ label, placeholder, value, onChange }: { label: string; placeholder?: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const shown = draft ?? value
  useChip(value ? `${label}: “${value}”` : null, () => onChange(''))
  useEffect(() => {
    if (draft === null || draft.trim() === value) return
    const timer = window.setTimeout(() => onChange(draft.trim()), 400)
    return () => window.clearTimeout(timer)
  }, [draft, value, onChange])
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-caption font-semibold text-muted-foreground">
        {label}
      </label>
      <Input id={id} type="search" className="h-8" placeholder={placeholder} value={shown} onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (draft !== null && draft.trim() !== value) onChange(draft.trim())
          setDraft(null)
        }}
      />
    </div>
  )
}

/** A lower and an upper bound, either of which may be left empty; applied on Enter or when the field loses focus. */
export function FilterRange({
  label,
  min,
  max,
  onChange,
  unit,
  step,
  bounds,
}: {
  label: string
  min: string
  max: string
  onChange: (min: string, max: string) => void
  unit?: string
  step?: number
  bounds?: [number, number]
}) {
  const id = useId()
  const [draft, setDraft] = useState<[string, string] | null>(null)
  const [from, to] = draft ?? [min, max]
  const inverted = from !== '' && to !== '' && Number(from) > Number(to)
  const fmt = (x: string) => Number(x).toLocaleString('vi-VN')
  useChip(min || max ? `${label}: ${min ? fmt(min) : '…'}–${max ? fmt(max) : '…'}${unit ? ` ${unit}` : ''}` : null, () => onChange('', ''))
  const commit = () => {
    if (!inverted && (from !== min || to !== max)) onChange(from, to)
    if (!inverted) setDraft(null)
  }
  const field = (value: string, index: 0 | 1, name: string) => (
    <Input
      type="number"
      inputMode="numeric"
      aria-label={`${label}, ${name}`}
      className="h-8"
      min={bounds?.[0]}
      max={bounds?.[1]}
      step={step}
      value={value}
      placeholder={name}
      aria-invalid={inverted || undefined}
      onChange={(e) => setDraft(index === 0 ? [e.target.value, to] : [from, e.target.value])}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
    />
  )
  return (
    <Group label={unit ? `${label} (${unit})` : label} id={id}>
      <div className="flex items-center gap-2">
        {field(from, 0, t('Từ'))}
        <span aria-hidden="true" className="text-muted-foreground">
          –
        </span>
        {field(to, 1, t('Đến'))}
      </div>
      {inverted ? <p className="text-caption text-destructive">{t('Giá trị đầu phải nhỏ hơn giá trị cuối.')}</p> : null}
    </Group>
  )
}

const DAY_PRESETS = [
  { days: 7, label: t('7 ngày') },
  { days: 30, label: t('30 ngày') },
  { days: 90, label: t('90 ngày') },
]

const shortDay = (d: string) => d.split('-').reverse().slice(0, 2).join('/')

/** A range of days in Vietnam time: quick presets ending today, or two dates. Either end may stay open. */
export function FilterDates({ label, from, to, onChange }: { label: string; from: string; to: string; onChange: (from: string, to: string) => void }) {
  const id = useId()
  const [today] = useState(() => vietnamToday(Date.now()))
  const preset = DAY_PRESETS.find((p) => from === addDays(today, -(p.days - 1)) && to === '')
  useChip(from || to ? `${label}: ${preset ? preset.label + t(' qua') : `${from ? shortDay(from) : '…'} – ${to ? shortDay(to) : t('nay')}`}` : null, () => onChange('', ''))
  return (
    <Group label={label} id={id}>
      <div className="flex flex-wrap gap-1.5">
        {DAY_PRESETS.map((p) => {
          const start = addDays(today, -(p.days - 1))
          const on = preset === p
          return (
            <button key={p.days} type="button" aria-pressed={on} className={pill(on)} onClick={() => (on ? onChange('', '') : onChange(start, ''))}>
              {p.label}
            </button>
          )
        })}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input type="date" aria-label={`${label}, ${t('từ ngày')}`} className="h-8 px-2" max={to || today} value={from} onChange={(e) => onChange(e.target.value, to)} />
        <Input type="date" aria-label={`${label}, ${t('đến ngày')}`} className="h-8 px-2" min={from || undefined} max={today} value={to} onChange={(e) => onChange(from, e.target.value)} />
      </div>
    </Group>
  )
}

/** The order of the list, a select without an "all" choice; the first option is the default and shows no chip. */
export function FilterSort({ options, value, onChange }: { options: FilterOption[]; value: string; onChange: (v: string) => void }) {
  return <FilterSelect label={t('Sắp xếp')} options={options} value={value || options[0].value} onChange={(v) => onChange(v === options[0].value ? '' : v)} allLabel={null} chip={false} />
}
