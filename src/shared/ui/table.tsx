import * as React from 'react'
import { cn } from '@/shared/lib/utils'
import { t } from '@/shared/i18n'
import { columnIcon } from './column-icons'
import { DenseContext, SectionContext } from './table-context'
import type { LucideIcon } from 'lucide-react'

/** Tables (denser inside `DenseTable`, which sets data-density=compact): no outer frame of their own (the page puts a hairline frame, or the beige statistics ground, around them), a faint line between rows, grey 13px column names, 16 px at both ends. */
export function Table({ className, ...props }: React.ComponentProps<'table'>) {
  return (
    <div data-slot="table-container" className="relative w-full overflow-x-auto">
      <table data-slot="table" className={cn('w-full caption-bottom text-ui', className)} {...props} />
    </div>
  )
}

export function TableHeader({ className, ...props }: React.ComponentProps<'thead'>) {
  return (
    <SectionContext.Provider value="head">
      <thead data-slot="table-header" className={cn('[&_tr]:border-b [&_tr]:border-grey-200 [&_tr]:hover:bg-transparent', className)} {...props} />
    </SectionContext.Provider>
  )
}

export function TableBody({ className, ...props }: React.ComponentProps<'tbody'>) {
  return (
    <SectionContext.Provider value="body">
      <tbody data-slot="table-body" className={cn('[&_tr:last-child]:border-0', className)} {...props} />
    </SectionContext.Provider>
  )
}

export function TableFooter({ className, ...props }: React.ComponentProps<'tfoot'>) {
  return (
    <SectionContext.Provider value="foot">
      <tfoot data-slot="table-footer" className={cn('border-t font-medium [&>tr]:last:border-b-0', className)} {...props} />
    </SectionContext.Provider>
  )
}

const rowClass = 'border-b border-grey-100 transition-colors hover:bg-grey-50 data-[state=selected]:bg-grey-50'

/**
 * A table row. Inside a dense list table it starts with a cell holding a checkbox and the row number (the select-all box in the
 * header); a row whose cell spans several columns (loading, empty, a note) gets an empty one so the columns still line up.
 */
export function TableRow({ className, children, ...props }: React.ComponentProps<'tr'>) {
  const dense = React.useContext(DenseContext)
  const section = React.useContext(SectionContext)
  if (!dense?.rowHead || section === 'foot' || !section)
    return (
      <tr data-slot="table-row" className={cn(rowClass, className)} {...props}>
        {children}
      </tr>
    )
  if (section === 'head')
    return (
      <tr data-slot="table-row" className={cn(rowClass, className)} {...props}>
        <th className="bb-rowhead bg-grey-50">
          <RowCheck
            checked={dense.all === 'all'}
            indeterminate={dense.all === 'some'}
            onChange={dense.toggleAll}
            label={t('Chọn tất cả các dòng')}
          />
          <span className="bb-rownum">#</span>
        </th>
        {children}
      </tr>
    )
  const spans = React.Children.toArray(children).some((c) => React.isValidElement<{ colSpan?: number }>(c) && (c.props.colSpan ?? 1) > 1)
  if (spans)
    return (
      <tr data-slot="table-row" className={cn(rowClass, className)} {...props}>
        <td className="bb-rowhead" />
        {children}
      </tr>
    )
  return (
    <SelectableRow className={className} {...props}>
      {children}
    </SelectableRow>
  )
}

function SelectableRow({ className, children, ...props }: React.ComponentProps<'tr'>) {
  const dense = React.useContext(DenseContext)!
  const id = React.useId()
  const ref = React.useRef<HTMLTableRowElement>(null)
  const { register, unregister } = dense
  React.useEffect(() => {
    if (ref.current) register(id, ref.current)
    return () => unregister(id)
  }, [id, register, unregister])
  const on = dense.selected.has(id)
  return (
    <tr ref={ref} data-slot="table-row" data-row="" data-state={on ? 'selected' : undefined} className={cn(rowClass, className)} {...props}>
      <td className="bb-rowhead" onClick={(e) => e.stopPropagation()}>
        <RowCheck checked={on} onChange={() => dense.toggle(id)} label={t('Chọn dòng')} />
        <span className="bb-rownum" />
      </td>
      {children}
    </tr>
  )
}

function RowCheck({ checked, indeterminate, onChange, label }: { checked: boolean; indeterminate?: boolean; onChange: () => void; label: string }) {
  const ref = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate)
  }, [indeterminate])
  return (
    <input
      ref={ref}
      type="checkbox"
      aria-label={label}
      checked={checked}
      onChange={onChange}
      onClick={(e) => e.stopPropagation()}
      className="bb-rowcheck size-3.5 cursor-pointer rounded-xs accent-(--bb-accent) outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    />
  )
}

/**
 * A column name. In a dense list table it gets a small icon picked from the name (pass `icon` to choose one, or null for none).
 */
export function TableHead({ className, children, icon, ...props }: React.ComponentProps<'th'> & { icon?: LucideIcon | null }) {
  const dense = React.useContext(DenseContext)
  const icon_ = icon === null ? null : (icon ?? (dense && typeof children === 'string' && children.trim() ? columnIcon(children) : null))
  return (
    <th
      data-slot="table-head"
      className={cn('h-11 px-3 text-left align-middle text-small font-normal in-data-[density=compact]:h-9 in-data-[density=compact]:bg-grey-50 in-data-[density=compact]:text-caption whitespace-nowrap text-muted-foreground first:pl-4 last:pr-4', className)}
      {...props}
    >
      {icon_ ? (
        <span className="inline-flex items-center gap-1.5">
          {React.createElement(icon_, { className: 'size-3.5 shrink-0 text-text-tertiary', strokeWidth: 1.75, 'aria-hidden': true })}
          {children}
        </span>
      ) : (
        children
      )}
    </th>
  )
}

export function TableCell({ className, ...props }: React.ComponentProps<'td'>) {
  return <td data-slot="table-cell" className={cn('px-3 py-3 align-middle whitespace-nowrap in-data-[density=compact]:py-2 first:pl-4 last:pr-4', className)} {...props} />
}

export function TableCaption({ className, ...props }: React.ComponentProps<'caption'>) {
  return <caption data-slot="table-caption" className={cn('mt-4 text-small text-muted-foreground', className)} {...props} />
}
