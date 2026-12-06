import { ChevronDownIcon, HomeIcon, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { NavLink } from 'react-router'
import { cn } from '@/shared/lib/utils'
import { navRowClass } from './nav-row'
import type { Location } from './locate'
import type { NavParent } from './types'
import { t } from '@/shared/i18n'

export function NavRowBody({ icon: Icon, label, count }: { icon?: LucideIcon; label: ReactNode; count?: number }) {
  return (
    <>
      {Icon ? <Icon className="size-4 shrink-0 text-text-tertiary" strokeWidth={1.75} aria-hidden="true" /> : <span className="size-4 shrink-0" />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      {count ? <span className="shrink-0 text-caption font-normal text-text-tertiary tabular-nums">{count > 99 ? '99+' : count}</span> : null}
    </>
  )
}

/**
 * The navigation of the sidebar: the home page and the single pages on top, then each group under a small label that folds it
 * away (a chevron next to the label), every page a row with its icon.
 */
export function NavTree({ nav, location, homePath, top, counts, onNavigate }: {
  nav: NavParent[]
  /** how much waits behind a page, by its path, shown at the right of its row */
  counts?: Record<string, number | undefined>
  location: Location
  /** the workspace home, shown as the first row in the first space only */
  homePath?: string
  /** extra rows under the home row (the inbox) */
  top?: ReactNode
  onNavigate?: () => void
}) {
  const atHome = !location.page
  const singles = nav.filter((p) => !p.children)
  const groups = nav.filter((p) => p.children)
  const [closed, setClosed] = useState<Record<string, boolean>>({})
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-px empty:hidden">
        {homePath ? (
          <li>
            <NavLink to={homePath} end onClick={onNavigate} aria-current={atHome ? 'page' : 'false'} className={navRowClass(atHome)}>
              <NavRowBody icon={HomeIcon} label={t('Trang chủ')} />
            </NavLink>
          </li>
        ) : null}
        {top}
        {singles.map((parent) => {
          const current = location.page?.to === parent.to
          return (
            <li key={parent.key}>
              <NavLink to={parent.to!} end onClick={onNavigate} aria-current={current ? 'page' : 'false'} className={navRowClass(current)}>
                <NavRowBody icon={parent.icon} label={parent.label} count={counts?.[parent.to!]} />
              </NavLink>
            </li>
          )
        })}
      </ul>
      {groups.map((parent) => {
        const open = !closed[parent.key]
        return (
          <section key={parent.key} aria-labelledby={`nav-${parent.key}`} className="flex flex-col gap-px">
            <button
              type="button"
              id={`nav-${parent.key}`}
              aria-expanded={open}
              onClick={() => setClosed((c) => ({ ...c, [parent.key]: open }))}
              className="flex h-6 w-fit items-center gap-1 rounded-sm px-2 text-caption text-text-tertiary outline-none hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
            >
              {parent.label}
              <ChevronDownIcon className={cn('size-3 transition-transform', !open && '-rotate-90')} aria-hidden="true" />
            </button>
            {open ? (
              <ul className="flex flex-col gap-px">
                {parent.children!.map((child) => {
                  const current = location.page?.to === child.to
                  return (
                    <li key={child.to}>
                      <NavLink to={child.to} end onClick={onNavigate} aria-current={current ? 'page' : 'false'} className={navRowClass(current)}>
                        <NavRowBody icon={child.icon ?? parent.icon} label={child.label} count={counts?.[child.to]} />
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            ) : null}
          </section>
        )
      })}
    </div>
  )
}
