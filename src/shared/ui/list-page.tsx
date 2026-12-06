import { createContext, useContext, useEffect, useState, type ComponentType, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { BookmarkIcon, ChartNoAxesColumnIcon, CheckIcon, ChevronDownIcon, PlusIcon, Rows3Icon, SearchIcon, XIcon } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { cn } from '@/shared/lib/utils'
import { t } from '@/shared/i18n'
import { ChipsHostProvider } from './filter-panel'
import { Input } from './input'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './dropdown-menu'
import { DenseContext } from './table-context'
import { TopBarActions, TopBarTitle } from './workspace-slots'

/**
 * The frame of a working list (console and seller web), edge to edge like a CRM view: a short title row, the views with the
 * search, "Lọc" and actions on one ruled row, a strip of key numbers ruled above and below, then a numbered dense table that
 * runs to both edges of the work area. Parts marked `data-bleed` reach the edges; anything else a page puts inside keeps the
 * usual side margins. The parts order themselves (title, toolbar, numbers), so a page may write them in any order. As in a CRM
 * view the table comes straight under the toolbar: the strip of numbers stays folded until "Số liệu" opens it (remembered).
 */
type ListUi = {
  host: HTMLElement | null
  setHost: (el: HTMLElement | null) => void
  /** whether the page has a strip of numbers, and whether it is open */
  hasStats: boolean
  stats: boolean
  setStats: (on: boolean) => void
  setHasStats: (on: boolean) => void
}
const ActionsHost = createContext<ListUi | null>(null)
const STATS_KEY = 'bb.list.stats'

export function ListPage({ children, className }: { children: ReactNode; className?: string }) {
  const [host, setHost] = useState<HTMLElement | null>(null)
  const [stats, setStatsState] = useState(() => localStorage.getItem(STATS_KEY) === '1')
  const setStats = (on: boolean) => {
    localStorage.setItem(STATS_KEY, on ? '1' : '0')
    setStatsState(on)
  }
  const [hasStats, setHasStats] = useState(false)
  return (
    <ActionsHost.Provider value={{ host, setHost, hasStats, stats, setStats, setHasStats }}>
      <div
        className={cn(
          'bb-list -mx-4 flex min-w-0 flex-col sm:-mx-8',
          '[&>:not([data-bleed])]:mx-4 [&>:not([data-bleed])]:my-3 sm:[&>:not([data-bleed])]:mx-8',
          className,
        )}
      >
        {children}
      </div>
    </ActionsHost.Provider>
  )
}

/**
 * The page's title. Level 1 goes into the workspace top bar (icon, title, a lighter count and the hint on one line), and its
 * actions go to the right end of the views row, as in a CRM view; level 2 is a section title further down the page.
 */
export function ListHeader({
  title,
  count,
  hint,
  actions,
  icon: Icon,
  level = 1,
}: {
  title: string
  count?: number
  hint?: ReactNode
  actions?: ReactNode
  icon?: ComponentType<{ className?: string }>
  /** 2 for a section further down the page: an h2 that stays where it is written */
  level?: 1 | 2
}) {
  const list = useContext(ActionsHost)
  const H = level === 1 ? 'h1' : 'h2'
  const heading = (
    <div className="flex min-w-0 items-center gap-2">
      {Icon ? <Icon className="size-4 shrink-0 text-muted-foreground" /> : null}
      <H className="flex shrink-0 items-baseline gap-2 text-title-3 font-semibold text-ink">
        {title}
        {count !== undefined ? <span className="text-ui font-normal text-text-tertiary tabular-nums">{count.toLocaleString('vi-VN')}</span> : null}
      </H>
      {hint ? (
        <p className="min-w-0 truncate text-caption text-text-tertiary" title={typeof hint === 'string' ? hint : undefined}>
          {hint}
        </p>
      ) : null}
    </div>
  )
  if (level === 2)
    return (
      <div className="flex flex-wrap items-center justify-between gap-3">
        {heading}
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    )
  return (
    <>
      <TopBarTitle>{heading}</TopBarTitle>
      {actions ? list?.host ? createPortal(actions, list.host) : <TopBarActions>{actions}</TopBarActions> : null}
    </>
  )
}

export type Stat = {
  label: string
  value: ReactNode
  /** a short line under the number: what it is made of, or what needs attention */
  hint?: ReactNode
  /** colours the number's line: red for something overdue, green for good news, amber for a warning, blue for neutral news */
  tone?: 'danger' | 'success' | 'warning' | 'info'
  /** makes the number a button, for a stat that is also a filter */
  onClick?: () => void
  active?: boolean
}

const TONE = { danger: 'text-destructive', success: 'text-success-fg', warning: 'text-warning-fg', info: 'text-info-fg' } as const

/** Up to five key numbers across the full width (folded behind "Số liệu" in a list unless `foldable={false}`), ruled above and below and divided by hairlines; no box, no shadow. */
export function StatStrip({ stats, loading, foldable = true }: { stats: Stat[]; loading?: boolean; /** false where the numbers are the page itself */ foldable?: boolean }) {
  const ui = useContext(ActionsHost)
  const register = foldable ? ui?.setHasStats : undefined
  useEffect(() => {
    if (!register) return
    register(true)
    return () => register(false)
  }, [register])
  if (foldable && ui && !ui.stats) return null
  return (
    <div data-bleed="" className="order-[-1] -mt-px grid border-y border-grey-200 bg-card sm:grid-cols-2 lg:grid-flow-col lg:grid-cols-none lg:auto-cols-fr">
      {stats.map((s, i) => {
        const body = (
          <>
            <span className="text-caption text-muted-foreground">{s.label}</span>
            <span className={cn('text-title-2 font-medium text-ink tabular-nums', loading && 'animate-pulse text-grey-300')}>{loading ? '—' : s.value}</span>
            {s.hint ? <span className={cn('text-caption text-text-tertiary', s.tone && TONE[s.tone])}>{s.hint}</span> : <span className="text-caption">&nbsp;</span>}
          </>
        )
        const cls = cn(
          'flex flex-col gap-0.5 px-4 py-3 text-left sm:px-8 lg:px-5 lg:first:pl-8',
          i > 0 && 'border-t border-grey-200 sm:border-t-0 lg:border-l',
          i % 2 === 1 && 'sm:border-l lg:border-l',
          i > 1 && 'sm:border-t lg:border-t-0',
        )
        return s.onClick ? (
          <button key={s.label} type="button" aria-pressed={s.active} onClick={s.onClick} className={cn(cls, 'outline-none hover:bg-grey-50 focus-visible:bg-grey-50', s.active && 'bg-grey-50 shadow-[inset_0_-2px_0_var(--bb-text-primary)]')}>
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

export type View = { id: string; label: string; count?: number; icon?: ComponentType<{ className?: string }> }

/** The views of a list in a menu on the left; the search box, the filter button and other tools on the right; one ruled row. */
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
      <div data-bleed="" className="order-[-2] flex flex-col">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-grey-200 px-4 py-1.5 sm:px-8">
          {views ? <ViewPicker views={views} view={view} onView={onView} /> : <SavedViewsOnly />}
          <div className="flex flex-wrap items-center gap-2">
            {search}
            {filters}
            {tools}
            <StatsToggle />
            <ToolbarActions />
          </div>
        </div>
        <div ref={setChips} className="border-b border-grey-200 px-4 py-2 empty:hidden sm:px-8" />
      </div>
    </ChipsHostProvider>
  )
}

/** "Số liệu": opens or folds the page's strip of key numbers; absent on a page without one. */
function StatsToggle() {
  const ui = useContext(ActionsHost)
  if (!ui?.hasStats) return null
  return (
    <button
      type="button"
      aria-pressed={ui.stats}
      onClick={() => ui.setStats(!ui.stats)}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-md border border-grey-200 px-2.5 text-ui outline-none hover:bg-grey-50 focus-visible:ring-2 focus-visible:ring-ring',
        ui.stats ? 'bg-grey-100 text-ink' : 'bg-card text-ink',
      )}
    >
      <ChartNoAxesColumnIcon className="size-4 text-text-tertiary" aria-hidden="true" />
      {t('Số liệu')}
    </button>
  )
}

type SavedView = { name: string; search: string }
const savedKey = (path: string) => `bb.views:${path}`
function readSaved(path: string): SavedView[] {
  try {
    const v = JSON.parse(localStorage.getItem(savedKey(path)) ?? '[]')
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

/** The views kept in this browser for this list: a name for the filters, search and sort in the address. */
function useSavedViews() {
  const location = useLocation()
  const navigate = useNavigate()
  const [saved, setSaved] = useState(() => readSaved(location.pathname))
  const write = (next: SavedView[]) => {
    localStorage.setItem(savedKey(location.pathname), JSON.stringify(next))
    setSaved(next)
  }
  return {
    saved,
    current: saved.find((v) => v.search === location.search),
    open: (v: SavedView) => navigate({ pathname: location.pathname, search: v.search }),
    save: () => {
      const name = window.prompt(t('Tên view (lưu bộ lọc, tìm kiếm và cách sắp xếp đang dùng)'))?.trim()
      if (name) write([...saved.filter((v) => v.name !== name), { name, search: location.search }])
    },
    remove: (name: string) => write(saved.filter((v) => v.name !== name)),
  }
}

/**
 * The views of a list in one menu, as in a CRM: the current view's name with a chevron; the page's own views (with their
 * counts), then the views saved in this browser, and "Lưu view hiện tại" to name the filters in use.
 */
function ViewPicker({ views, view, onView }: { views: View[]; view?: string; onView?: (id: string) => void }) {
  const saved = useSavedViews()
  const active = views.find((v) => v.id === view)
  const Icon = saved.current ? BookmarkIcon : active?.icon
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t('Chế độ xem')}
        className="-ml-2 flex h-8 items-center gap-1.5 rounded-md px-2 text-ui font-medium whitespace-nowrap text-ink outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring"
      >
        {Icon ? <Icon className="size-4 text-text-tertiary" /> : null}
        {saved.current?.name ?? active?.label ?? t('Tất cả')}
        {!saved.current && active?.count ? <span className="text-caption font-normal text-text-tertiary tabular-nums">{active.count}</span> : null}
        <ChevronDownIcon className="size-3.5 text-text-tertiary" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {views.map((v) => {
          const VIcon = v.icon
          const on = !saved.current && v.id === view
          return (
            <DropdownMenuItem key={v.id} onSelect={() => onView?.(v.id)} className="flex items-center gap-2">
              {VIcon ? <VIcon className="size-4 text-text-tertiary" /> : <span className="size-4" />}
              <span className="flex-1 truncate">{v.label}</span>
              {v.count ? <span className="text-caption text-text-tertiary tabular-nums">{v.count}</span> : null}
              {on ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
            </DropdownMenuItem>
          )
        })}
        <SavedViewItems saved={saved} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** On a list without views of its own, the saved views still get a small menu. */
function SavedViewsOnly() {
  const saved = useSavedViews()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="-ml-2 flex h-8 items-center gap-1.5 rounded-md px-2 text-ui font-medium whitespace-nowrap text-ink outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring">
        <BookmarkIcon className="size-4 text-text-tertiary" aria-hidden="true" />
        {saved.current?.name ?? t('Tất cả')}
        <ChevronDownIcon className="size-3.5 text-text-tertiary" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        <SavedViewItems saved={saved} first />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function SavedViewItems({ saved, first = false }: { saved: ReturnType<typeof useSavedViews>; first?: boolean }) {
  return (
    <>
      {!first ? <DropdownMenuSeparator /> : null}
      {saved.saved.length ? <DropdownMenuLabel className="font-normal text-text-tertiary">{t('View đã lưu')}</DropdownMenuLabel> : null}
      {saved.saved.map((v) => (
        <DropdownMenuItem key={v.name} onSelect={() => saved.open(v)} className="group flex items-center gap-2">
          <BookmarkIcon className="size-4 text-text-tertiary" aria-hidden="true" />
          <span className="flex-1 truncate">{v.name}</span>
          {saved.current?.name === v.name ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
          <button
            type="button"
            aria-label={t('Xoá view {v0}', { v0: v.name })}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              saved.remove(v.name)
            }}
            className="rounded-sm p-0.5 text-text-tertiary opacity-0 group-hover:opacity-100 hover:bg-grey-200 hover:text-ink focus-visible:opacity-100"
          >
            <XIcon className="size-3.5" />
          </button>
        </DropdownMenuItem>
      ))}
      <DropdownMenuItem onSelect={saved.save} className="flex items-center gap-2">
        <PlusIcon className="size-4 text-text-tertiary" aria-hidden="true" />
        {t('Lưu view hiện tại')}
      </DropdownMenuItem>
    </>
  )
}

/** Where the title's actions land: the right end of the views row. */
function ToolbarActions() {
  const list = useContext(ActionsHost)
  return <div ref={list?.setHost} className="contents" />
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
      <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-tertiary" />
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

export { DenseTable, TableGroup } from './dense-table'

/** A status label: tinted background in the status colour (green, blue, amber, red; never the brand), regular weight, 12 px. */
export function StatusPill({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex h-5 items-center rounded-md px-1.5 text-caption font-normal whitespace-nowrap', className)}>{children}</span>
}

/** The loading and empty rows of a dense table body. */
export function RowsState({ pending, empty, cols, emptyText }: { pending: boolean; empty: boolean; cols: number; emptyText: string }) {
  const head = useContext(DenseContext)?.rowHead ? <td className="bb-rowhead" /> : null
  if (pending)
    return Array.from({ length: 6 }, (_, i) => (
      <tr key={i} className="border-b border-grey-100">
        {head}
        <td colSpan={cols} className="px-4 py-2.5">
          <div className="h-4 animate-pulse rounded-sm bg-grey-100" />
        </td>
      </tr>
    ))
  if (empty)
    return (
      <tr>
        {head}
        <td colSpan={cols} className="px-4 py-10 text-center text-ui text-muted-foreground">
          {emptyText}
        </td>
      </tr>
    )
  return null
}

/** The "Nhóm" tool of the views row: which field the rows are grouped by (the rows shown on this page). */
export function ListGroupBy({ options, value, onChange }: { options: { id: string; label: string }[]; value: string; onChange: (id: string) => void }) {
  const current = options.find((o) => o.id === value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-8 items-center gap-1.5 rounded-md border border-grey-200 bg-card px-2.5 text-ui text-ink outline-none hover:bg-grey-50 focus-visible:ring-2 focus-visible:ring-ring">
        <Rows3Icon className="size-4 text-text-tertiary" aria-hidden="true" />
        {current ? t('Nhóm: {v0}', { v0: current.label }) : t('Nhóm')}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => onChange('')} className="flex items-center justify-between">
          {t('Không nhóm')}
          {!current ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
        </DropdownMenuItem>
        {options.map((o) => (
          <DropdownMenuItem key={o.id} onSelect={() => onChange(o.id)} className="flex items-center justify-between">
            {o.label}
            {o.id === value ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
