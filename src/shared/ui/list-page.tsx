import { useEffect, useState, type ReactNode } from 'react'
import { SearchIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { t } from '@/shared/i18n'
import { ChipsHostProvider } from './filter-panel'
import { Input } from './input'

/**
 * The frame of a working list (console and seller web): a short title row, an optional strip of key numbers, a toolbar with
 * the views, search, "Lọc" and actions on one line, the chips of the filters in use, then a dense table. It uses the whole
 * width of the work area; long explanations go into a tooltip or the help, not under the title.
 */
export function ListPage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex min-w-0 flex-col gap-4', className)}>{children}</div>
}

/** Title, a count next to it, an optional one-line hint, and the page's main actions on the right. */
export function ListHeader({ title, count, hint, actions }: { title: string; count?: number; hint?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="flex items-baseline gap-2 text-h3 font-semibold text-ink">
          {title}
          {count !== undefined ? <span className="text-ui font-normal text-muted-foreground tabular-nums">{count.toLocaleString('vi-VN')}</span> : null}
        </h1>
        {hint ? <p className="mt-0.5 truncate text-caption text-muted-foreground">{hint}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  )
}

export type Stat = {
  label: string
  value: ReactNode
  /** a short line under the number: what it is made of, or what needs attention */
  hint?: ReactNode
  /** colours the hint: danger for something overdue, success for good news */
  tone?: 'danger' | 'success' | 'warning'
  /** makes the number a button, for a stat that is also a filter */
  onClick?: () => void
  active?: boolean
}

const TONE = { danger: 'text-destructive', success: 'text-success-fg', warning: 'text-warning-fg' } as const

/** Up to five key numbers in one bordered block, divided by hairlines; no shadows. */
export function StatStrip({ stats, loading }: { stats: Stat[]; loading?: boolean }) {
  return (
    <div className="grid overflow-hidden rounded-lg border border-grey-200 bg-card sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr">
      {stats.map((s, i) => {
        const body = (
          <>
            <span className="text-caption text-muted-foreground">{s.label}</span>
            <span className={cn('text-title-2 font-semibold text-ink tabular-nums', loading && 'animate-pulse text-grey-300')}>{loading ? '—' : s.value}</span>
            {s.hint ? <span className={cn('text-caption text-muted-foreground', s.tone && TONE[s.tone])}>{s.hint}</span> : <span className="text-caption">&nbsp;</span>}
          </>
        )
        const cls = cn(
          'flex flex-col gap-0.5 px-4 py-3 text-left',
          i > 0 && 'border-t border-grey-200 sm:border-t-0 lg:border-l',
          i % 2 === 1 && 'sm:border-l lg:border-l',
          i > 1 && 'sm:border-t lg:border-t-0',
        )
        return s.onClick ? (
          <button key={s.label} type="button" aria-pressed={s.active} onClick={s.onClick} className={cn(cls, 'hover:bg-grey-50', s.active && 'bg-accent-subtle')}>
            {body}
          </button>
        ) : (
          <div key={s.label} className={cls}>
            {body}
          </div>
        )
      })}
    </div>
  )
}

export type View = { id: string; label: string; count?: number }

/** The views of a list (status tabs) as small segments, the search box, the filter button and other tools on one row. */
export function ListToolbar({
  views,
  view,
  onView,
  search,
  filters,
  tools,
}: {
  views?: View[]
  view?: string
  onView?: (id: string) => void
  search?: ReactNode
  filters?: ReactNode
  tools?: ReactNode
}) {
  const [chips, setChips] = useState<HTMLElement | null>(null)
  return (
    <ChipsHostProvider value={chips}>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-grey-200 pb-2">
          {views ? (
            <div role="tablist" aria-label={t('Chế độ xem')} className="flex flex-wrap items-center gap-0.5">
              {views.map((v) => (
                <button
                  key={v.id}
                  role="tab"
                  type="button"
                  aria-selected={view === v.id}
                  onClick={() => onView?.(v.id)}
                  className={cn(
                    'flex h-8 items-center gap-1.5 rounded-md px-2.5 text-ui whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    view === v.id ? 'bg-grey-100 font-semibold text-ink' : 'text-muted-foreground hover:bg-grey-50 hover:text-ink',
                  )}
                >
                  {v.label}
                  {v.count ? <span className="text-caption text-muted-foreground tabular-nums">{v.count}</span> : null}
                </button>
              ))}
            </div>
          ) : (
            <span />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {search}
            {filters}
            {tools}
          </div>
        </div>
        <div ref={setChips} className="empty:hidden" />
      </div>
    </ChipsHostProvider>
  )
}

/** The toolbar's search box: small, with an icon; what is typed is applied 350 ms after the person stops typing, or on Enter. */
export function ListSearch({ value, onChange, placeholder, label }: { value: string; onChange: (v: string) => void; placeholder: string; label?: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  useEffect(() => {
    if (draft === null || draft.trim() === value) return
    const timer = window.setTimeout(() => onChange(draft.trim()), 350)
    return () => window.clearTimeout(timer)
  }, [draft, value, onChange])
  const commit = () => {
    if (draft !== null && draft.trim() !== value) onChange(draft.trim())
    setDraft(null)
  }
  return (
    <div className="relative w-56">
      <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="search"
        className="h-8 pl-8"
        aria-label={label ?? placeholder}
        placeholder={placeholder}
        value={draft ?? value}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && commit()}
      />
    </div>
  )
}

/** A dense table frame: hairline border, rounded, its rows 36 px with 13 px text (the Table primitives read `data-density`). */
export function DenseTable({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div data-density="compact" className="overflow-hidden rounded-lg border border-grey-200 bg-card">
      {children}
      {footer ? <div className="border-t border-grey-200 px-4 py-2">{footer}</div> : null}
    </div>
  )
}

/** A small status label: tinted background, 12 px text. */
export function StatusPill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex h-5 items-center rounded-sm px-1.5 text-caption font-semibold whitespace-nowrap', className)}>{children}</span>
}

/** The loading and empty rows of a dense table body. */
export function RowsState({ pending, empty, cols, emptyText }: { pending: boolean; empty: boolean; cols: number; emptyText: string }) {
  if (pending)
    return Array.from({ length: 6 }, (_, i) => (
      <tr key={i} className="border-b border-grey-100">
        <td colSpan={cols} className="px-4 py-2.5">
          <div className="h-4 animate-pulse rounded-sm bg-grey-100" />
        </td>
      </tr>
    ))
  if (empty)
    return (
      <tr>
        <td colSpan={cols} className="px-4 py-10 text-center text-ui text-muted-foreground">
          {emptyText}
        </td>
      </tr>
    )
  return null
}
