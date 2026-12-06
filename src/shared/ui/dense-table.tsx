import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { CheckIcon, ChevronDownIcon, CopyIcon, DownloadIcon, PlusIcon, XIcon } from 'lucide-react'
import { useLocation } from 'react-router'
import { cn } from '@/shared/lib/utils'
import { intlLocale, t } from '@/shared/i18n'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from './dropdown-menu'
import { DenseContext, type DenseTableContext } from './table-context'

/**
 * A dense list table from edge to edge, as in a CRM view: no frame, rows 36 px with 13 px text (the Table primitives read
 * `data-density`), a leading cell per row with a checkbox and a light row number (`start` continues it across pages), a small
 * icon before every column name, and a "Tính" row at the bottom that counts, sums or averages any column of the rows shown.
 * Selected rows can be copied or saved as CSV. `numbered={false}` leaves out the leading cell and the "Tính" row. The "+" at the
 * right end of the header row shows or hides columns, remembered per page in this browser.
 */
export function DenseTable({ children, footer, numbered = true, start = 0 }: { children: ReactNode; footer?: ReactNode; numbered?: boolean; start?: number }) {
  const rows = useRef(new Map<string, HTMLTableRowElement>())
  const [count, setCount] = useState(0)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const register = useCallback((id: string, row: HTMLTableRowElement) => {
    rows.current.set(id, row)
    setCount(rows.current.size)
  }, [])
  const unregister = useCallback((id: string) => {
    rows.current.delete(id)
    setCount(rows.current.size)
    setSelected((s) => {
      if (!s.has(id)) return s
      const next = new Set(s)
      next.delete(id)
      return next
    })
  }, [])
  const toggle = useCallback((id: string) => {
    setSelected((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])
  const all: DenseTableContext['all'] = selected.size === 0 ? 'none' : selected.size >= count ? 'all' : 'some'
  const toggleAll = useCallback(() => setSelected((s) => (s.size > 0 && s.size >= rows.current.size ? new Set() : new Set(rows.current.keys()))), [])
  const ctx = useMemo<DenseTableContext>(() => ({ rowHead: numbered, register, unregister, selected, toggle, toggleAll, all }), [numbered, register, unregister, selected, toggle, toggleAll, all])

  const frame = useRef<HTMLDivElement>(null)
  const tableId = useId()
  const hidden = useHiddenColumns()
  const chosen = () => [...rows.current.entries()].filter(([id]) => selected.has(id)).map(([, row]) => row)

  return (
    <DenseContext.Provider value={ctx}>
      <div
        ref={frame}
        data-bleed=""
        data-density="compact"
        data-list-table=""
        data-numbered={numbered ? '' : undefined}
        data-table-id={tableId}
        style={start ? ({ '--bb-row-start': start } as CSSProperties) : undefined}
        className="relative border-b border-grey-200 bg-card"
      >
        {hidden.list.length ? <style>{hideRule(tableId, hidden.list, numbered)}</style> : null}
        {children}
        <ColumnPicker frame={frame} hidden={hidden} />
        {numbered ? <CalculateRow frame={frame} /> : null}
        {footer ? <div className="border-t border-grey-200 px-4 py-2 sm:px-8">{footer}</div> : null}
        {selected.size > 0 ? (
          <div className="sticky bottom-3 z-10 mx-auto my-3 flex w-fit items-center gap-1 rounded-lg border border-grey-200 bg-card p-1 pl-3 text-ui shadow-float">
            <span className="mr-2 tabular-nums">{t('Đã chọn {v0} dòng', { v0: selected.size })}</span>
            <BarButton icon={CopyIcon} onClick={() => void navigator.clipboard.writeText(toTable(frame.current, chosen(), '\t'))}>
              {t('Sao chép')}
            </BarButton>
            <BarButton icon={DownloadIcon} onClick={() => download(toTable(frame.current, chosen(), ','))}>
              {t('Xuất CSV')}
            </BarButton>
            <BarButton icon={XIcon} onClick={() => setSelected(new Set())}>
              {t('Bỏ chọn')}
            </BarButton>
          </div>
        ) : null}
      </div>
    </DenseContext.Provider>
  )
}

/** A rule hiding the chosen columns (counted without the leading cell); rows spanning columns (a group, a note) keep their cell. */
function hideRule(id: string, cols: number[], numbered: boolean) {
  const at = (i: number) => i + (numbered ? 2 : 1)
  return cols.map((i) => `[data-table-id="${id}"] tr:not(:has(> [colspan])) > :nth-child(${at(i)})`).join(', ') + ' { display: none; }'
}

/** The columns hidden on this page, by position, kept in this browser. */
function useHiddenColumns() {
  const { pathname } = useLocation()
  const key = `bb.cols:${pathname}`
  const [list, setList] = useState<number[]>(() => {
    try {
      const v = JSON.parse(localStorage.getItem(key) ?? '[]')
      return Array.isArray(v) ? v.filter((n) => Number.isInteger(n)) : []
    } catch {
      return []
    }
  })
  const toggle = (i: number) => {
    const next = list.includes(i) ? list.filter((x) => x !== i) : [...list, i].sort((a, b) => a - b)
    localStorage.setItem(key, JSON.stringify(next))
    setList(next)
  }
  const reset = () => {
    localStorage.removeItem(key)
    setList([])
  }
  return { list, toggle, reset }
}

/** The "+" at the right end of the header row: every column with a tick, to show or hide it; at least one stays. */
function ColumnPicker({ frame, hidden }: { frame: RefObject<HTMLDivElement | null>; hidden: ReturnType<typeof useHiddenColumns> }) {
  const [cols, setCols] = useState<string[]>([])
  const read = () => {
    const head = frame.current?.querySelector<HTMLTableRowElement>('thead tr')
    setCols(head ? [...head.cells].filter((c) => !c.classList.contains('bb-rowhead')).map((c) => c.textContent?.trim() || '') : [])
  }
  return (
    <div className="absolute top-0 right-1 z-[1] flex h-9 items-center sm:right-2">
      <DropdownMenu onOpenChange={(open) => open && read()}>
        <DropdownMenuTrigger
          aria-label={t('Hiện hoặc ẩn cột')}
          title={t('Hiện hoặc ẩn cột')}
          className="flex size-6 items-center justify-center rounded-md bg-grey-50 text-text-tertiary outline-none hover:bg-grey-200 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
        >
          <PlusIcon className="size-3.5" aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="max-h-96 w-56 overflow-y-auto">
          <DropdownMenuLabel className="font-normal text-text-tertiary">{t('Cột hiển thị')}</DropdownMenuLabel>
          {cols.map((label, i) => {
            const shown = !hidden.list.includes(i)
            const last = shown && cols.length - hidden.list.length <= 1
            return (
              <DropdownMenuItem
                key={i}
                disabled={last}
                onSelect={(e) => {
                  e.preventDefault()
                  hidden.toggle(i)
                }}
                className="flex items-center justify-between"
              >
                <span className="truncate">{label || t('Cột {v0}', { v0: i + 1 })}</span>
                {shown ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
              </DropdownMenuItem>
            )
          })}
          {hidden.list.length ? (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={hidden.reset}>{t('Hiện tất cả cột')}</DropdownMenuItem>
            </>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

function BarButton({ icon: Icon, onClick, children }: { icon: typeof CopyIcon; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="flex h-7 items-center gap-1.5 rounded-md px-2 text-ui text-text-secondary outline-none hover:bg-grey-100 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring">
      <Icon className="size-3.5" aria-hidden="true" />
      {children}
    </button>
  )
}

/** The text of a row's cells, without the leading select-and-number cell. */
const cellsOf = (row: HTMLTableRowElement) => [...row.cells].filter((c) => !c.classList.contains('bb-rowhead')).map((c) => c.innerText.replace(/\s+/g, ' ').trim())

function toTable(frame: HTMLElement | null, rows: HTMLTableRowElement[], sep: string) {
  const head = frame?.querySelector<HTMLTableRowElement>('thead tr')
  const quote = (v: string) => (sep === ',' && /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)
  return [head ? cellsOf(head) : [], ...rows.map(cellsOf)].map((r) => r.map(quote).join(sep)).join('\n')
}

function download(csv: string) {
  const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `bonbon-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/** The first number in a cell as written in Vietnamese ("110.000 ₫", "4,5 ★", "−11.000 ₫", "2.5 km"), and what follows it. */
function readNumber(text: string): { value: number; unit: string } | null {
  const m = text.replace(/−/g, '-').match(/-?\d[\d.,]*/)
  if (!m) return null
  let raw = m[0]
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(raw)) raw = raw.replace(/\./g, '').replace(',', '.')
  else if (raw.includes(',')) raw = raw.replace(/\./g, '').replace(',', '.')
  const value = Number(raw)
  if (!Number.isFinite(value)) return null
  const unit = text.slice((m.index ?? 0) + m[0].length).trim().split(' ')[0] ?? ''
  return { value, unit: unit.length <= 3 && !/\d/.test(unit) ? unit : '' }
}

type Calc = 'count' | 'filled' | 'empty' | 'unique' | 'sum' | 'avg' | 'min' | 'max'
const CALCS: { id: Calc; label: string; numeric?: boolean }[] = [
  { id: 'count', label: t('Đếm tất cả') },
  { id: 'filled', label: t('Đếm ô có giá trị') },
  { id: 'empty', label: t('Đếm ô trống') },
  { id: 'unique', label: t('Đếm giá trị khác nhau') },
  { id: 'sum', label: t('Tổng'), numeric: true },
  { id: 'avg', label: t('Trung bình'), numeric: true },
  { id: 'min', label: t('Nhỏ nhất'), numeric: true },
  { id: 'max', label: t('Lớn nhất'), numeric: true },
]
const blank = (v: string) => !v || v === '—' || v === '-'

function calculate(frame: HTMLElement, col: number, calc: Calc): string {
  const values = [...frame.querySelectorAll<HTMLTableRowElement>('tbody tr[data-row]')].map((r) => cellsOf(r)[col] ?? '')
  const fmt = (n: number) => n.toLocaleString(intlLocale, { maximumFractionDigits: 2 })
  if (calc === 'count') return fmt(values.length)
  if (calc === 'filled') return fmt(values.filter((v) => !blank(v)).length)
  if (calc === 'empty') return fmt(values.filter(blank).length)
  if (calc === 'unique') return fmt(new Set(values.filter((v) => !blank(v))).size)
  const nums = values.map(readNumber).filter((x): x is NonNullable<typeof x> => x !== null)
  if (!nums.length) return '—'
  const unit = nums[0].unit ? ` ${nums[0].unit}` : ''
  const list = nums.map((n) => n.value)
  const sum = list.reduce((a, b) => a + b, 0)
  const n = calc === 'sum' ? sum : calc === 'avg' ? sum / list.length : calc === 'min' ? Math.min(...list) : Math.max(...list)
  return fmt(n) + unit
}

/**
 * The "Tính" row under the table: one menu per column. It lives in a tfoot added to the page's own table, so it lines up with
 * the columns whatever the page renders; it reads the columns and the rows shown from the table itself and follows their changes.
 */
function CalculateRow({ frame }: { frame: RefObject<HTMLDivElement | null> }) {
  const [foot, setFoot] = useState<HTMLTableSectionElement | null>(null)
  const [cols, setCols] = useState<{ label: string; right: boolean }[]>([])
  const [choice, setChoice] = useState<Record<number, Calc>>({})
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const table = frame.current?.querySelector('table')
    if (!table) return
    const tfoot = document.createElement('tfoot')
    tfoot.className = 'bb-calc'
    table.appendChild(tfoot)
    const read = () => {
      const head = table.querySelector<HTMLTableRowElement>('thead tr')
      const cells = head ? [...head.cells].filter((c) => !c.classList.contains('bb-rowhead')) : []
      setCols((prev) => {
        const next = cells.map((c) => ({ label: c.innerText.trim(), right: getComputedStyle(c).textAlign === 'right' }))
        return JSON.stringify(prev) === JSON.stringify(next) ? prev : next
      })
      setVersion((v) => v + 1)
    }
    const first = requestAnimationFrame(() => {
      setFoot(tfoot)
      read()
    })
    const watch = new MutationObserver(read)
    for (const part of table.querySelectorAll('thead, tbody')) watch.observe(part, { childList: true, subtree: true, characterData: true })
    return () => {
      cancelAnimationFrame(first)
      watch.disconnect()
      tfoot.remove()
    }
  }, [frame])

  if (!foot || !cols.length) return null
  return createPortal(
    <tr className="border-t border-grey-200">
      <td className="bb-rowhead" />
      {cols.map((col, i) => {
        const calc = choice[i]
        const label = CALCS.find((c) => c.id === calc)?.label
        const result = calc && frame.current ? calculate(frame.current, i, calc) : null
        return (
          <td key={i} className={cn('px-3 py-1 whitespace-nowrap first:pl-4 last:pr-4', col.right && 'text-right')} data-version={version}>
            <DropdownMenu>
              <DropdownMenuTrigger
                className={cn(
                  'inline-flex h-7 items-center gap-1 rounded-md px-1.5 text-caption outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring',
                  col.right ? '-mr-1.5' : '-ml-1.5',
                  result ? 'text-ink' : 'text-text-tertiary hover:text-ink',
                )}
              >
                {result ? (
                  <>
                    <span className="text-text-tertiary">{label}</span>
                    <span className="tabular-nums">{result}</span>
                  </>
                ) : (
                  <>
                    <ChevronDownIcon className="size-3" aria-hidden="true" />
                    {t('Tính')}
                  </>
                )}
              </DropdownMenuTrigger>
              <DropdownMenuContent align={col.right ? 'end' : 'start'} className="w-52">
                <DropdownMenuLabel className="truncate font-normal text-text-tertiary">{col.label || t('Cột {v0}', { v0: i + 1 })}</DropdownMenuLabel>
                {CALCS.map((c, k) => (
                  <div key={c.id}>
                    {k === 4 ? <DropdownMenuSeparator /> : null}
                    <DropdownMenuItem onSelect={() => setChoice((s) => ({ ...s, [i]: c.id }))} className="flex items-center justify-between">
                      {c.label}
                      {calc === c.id ? <CheckIcon className="size-3.5" aria-hidden="true" /> : null}
                    </DropdownMenuItem>
                  </div>
                ))}
                {calc ? (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      onSelect={() =>
                        setChoice((s) => {
                          const next = { ...s }
                          delete next[i]
                          return next
                        })
                      }
                    >
                      {t('Không tính')}
                    </DropdownMenuItem>
                  </>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          </td>
        )
      })}
    </tr>,
    foot,
  )
}

/**
 * A group of rows under a header row, as in a CRM view grouped by a field: a chevron that folds the group, its name and how many
 * rows it holds. The header row spans every column.
 */
export function TableGroup({ label, count, hint, actions, defaultOpen = true, children }: { label: ReactNode; count?: number; hint?: ReactNode; actions?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <>
      <tr className="border-b border-grey-100 bg-grey-50/70">
        <td colSpan={100} className="px-3 py-1.5">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              aria-expanded={open}
              onClick={() => setOpen((o) => !o)}
              className="-ml-1 flex min-w-0 items-center gap-1.5 rounded-md px-1 py-0.5 text-ui font-medium text-ink outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ChevronDownIcon className={cn('size-3.5 shrink-0 text-text-tertiary transition-transform', !open && '-rotate-90')} aria-hidden="true" />
              <span className="truncate">{label}</span>
              {count !== undefined ? <span className="text-caption font-normal text-text-tertiary tabular-nums">{count}</span> : null}
              {hint ? <span className="truncate text-caption font-normal text-text-tertiary">{hint}</span> : null}
            </button>
            {actions}
          </div>
        </td>
      </tr>
      {open ? children : null}
    </>
  )
}
