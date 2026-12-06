import { CheckIcon, ChevronsUpDownIcon, CircleHelpIcon, EllipsisIcon, HomeIcon, InboxIcon, MenuIcon, PanelRightIcon } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { useNotifications } from '@/entities/notification'
import { useSession } from '@/entities/session'
import { useMediaQuery } from '@/shared/lib/use-media-query'
import { Mark } from '@/shared/ui/brand'
import { cn } from '@/shared/lib/utils'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { FeedbackRegion } from '@/shared/ui/feedback'
import { WorkspaceSlotsProvider } from '@/shared/ui/workspace-slots'
import { useSlotHosts } from '@/shared/ui/workspace-slots/context'
import { locate } from './locate'
import { NavRowBody, NavTree } from './nav-tree'
import { navRowClass } from './nav-row'
import { PageSearch } from './page-search'
import type { AccountLink, FooterLink, Space } from './types'
import { t } from '@/shared/i18n'

export type WorkspaceProps = {
  /** "Kênh người bán" / "Quản trị": shown next to the logo */
  area: string
  homePath: string
  /** one or more parts with their own navigation; with two or more, tabs under the header switch between them */
  spaces: Space[]
  account?: AccountLink[]
  footerLinks?: FooterLink[]
  loginPath: string
  /** extra controls on the right of the header, before the bell */
  headerExtra?: ReactNode
  orderPath?: (orderId: string) => string
  /**
   * A pared-down mode (the seller's "Bán hàng tập trung"): the label replaces the area name, and the page search, space tabs,
   * breadcrumb, right column and footer are left out, so only the navigation given in `spaces` and the page remain.
   */
  focus?: { label: string }
  /** how much waits behind each page, by its path: a number at the right of its row in the sidebar */
  counts?: Record<string, number | undefined>
}

/**
 * The seller, admin and ops workspace, after a CRM (owner 2026-12-06): one light grey sidebar (workspace switcher, search, inbox,
 * the pages with icons in folding groups, help and the account at the bottom) and the content on a white card with a slim top
 * bar (the page's icon and name, or a list page's own title; the workspace's controls on the right). No global header, app rail,
 * breadcrumb or footer. A right column appears only when the page puts something in it (RightPanel). Below 1280 px the right
 * column becomes a drawer; below 768 px so does the sidebar.
 */
export function WorkspaceShell(props: WorkspaceProps) {
  return (
    <WorkspaceSlotsProvider>
      <Shell {...props} />
    </WorkspaceSlotsProvider>
  )
}

function Shell({ area, homePath, spaces, account = [], footerLinks = [], loginPath, headerExtra, focus, counts }: WorkspaceProps) {
  const { session, signOut } = useSession()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const found = spaces.map((s) => ({ space: s, location: locate(pathname, s.nav, s.extras ?? []) }))
  const here = found.find((f) => f.location.page) ?? found[0]
  const { space, location } = here
  const allNav = spaces.flatMap((s) => s.nav)
  const allExtras = spaces.flatMap((s) => s.extras ?? [])
  const { setPanelHost, setTabsHost, setTitleHost, setActionsHost, custom } = useSlotHosts()
  const notifications = useNotifications(20, !session?.team)
  const unread = notifications.data?.unread ?? 0
  const inboxPath = `${homePath.replace(/\/$/, '')}/notifications`

  const wideNav = useMediaQuery('(min-width: 768px)')
  // in focus there is no right column, so no button to open it either
  const widePanel = useMediaQuery('(min-width: 1280px)') || Boolean(focus)
  const [navOpen, setNavOpen] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)

  useEffect(() => {
    if (!navOpen && !panelOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setNavOpen(false)
        setPanelOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navOpen, panelOpen])

  const logout = async () => {
    await signOut()
    navigate(loginPath, { replace: true })
  }
  const name = session?.name || session?.email || ''
  const page = location.page
  const pageChild = location.parent?.children?.find((c) => c.to === page?.to)
  const PageIcon = pageChild?.icon ?? location.parent?.icon ?? HomeIcon
  const close = () => setNavOpen(false)

  return (
    <div className="ws-root flex h-svh bg-[var(--bb-sidebar)] text-body-sm text-ink">
      <a
        href="#main"
        className="sr-only z-50 rounded-sm bg-card px-3 py-2 text-body-sm font-medium focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2 focus:ring-ring"
      >
        {t('Bỏ qua đến nội dung chính')}
      </a>

      {navOpen && !wideNav ? <button type="button" aria-label={t('Đóng')} tabIndex={-1} onClick={close} className="bb-overlay fixed inset-0 z-30 bg-overlay" /> : null}

      {/* the one sidebar (owner 2026-12-06, after a CRM): workspace switcher, search, the pages with icons, the account at the bottom */}
      <aside
        inert={!wideNav && !navOpen}
        className={cn(
          'ws-sidebar fixed inset-y-0 left-0 z-40 flex w-60 shrink-0 flex-col bg-[var(--bb-sidebar)] text-ink shadow-float transition-transform md:static md:z-auto md:translate-x-0 md:shadow-none md:transition-none',
          navOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-12 shrink-0 items-center gap-1 px-2">
          <SpaceSwitcher area={focus ? focus.label : area} spaces={focus ? [] : spaces} current={space.key} onNavigate={close} />
        </div>
        {!focus ? (
          <div className="shrink-0 px-2 pb-2">
            <PageSearch compact nav={allNav} extras={allExtras} />
          </div>
        ) : null}
        <nav aria-label={area} className="min-h-0 flex-1 overflow-y-auto px-2 pt-1 pb-4">
          <NavTree
            nav={space.nav}
            location={location}
            counts={counts}
            homePath={space === spaces[0] && !focus ? homePath : undefined}
            top={
              !focus && !session?.team ? (
                <li>
                  <NavLink to={inboxPath} onClick={close} className={({ isActive }) => navRowClass(isActive)}>
                    <NavRowBody icon={InboxIcon} label={t('Hộp thư')} count={unread} />
                  </NavLink>
                </li>
              ) : null
            }
            onNavigate={close}
          />
        </nav>
        <div className="flex shrink-0 flex-col gap-px px-2 pb-2">
          {!focus && footerLinks.length ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={cn(navRowClass(false), 'justify-start text-left')}>
                <NavRowBody icon={CircleHelpIcon} label={t('Trợ giúp và pháp lý')} />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-56">
                {footerLinks.map((link) => (
                  <DropdownMenuItem key={link.to} asChild>
                    {link.external ? <a href={link.to}>{link.label}</a> : <Link to={link.to}>{link.label}</Link>}
                  </DropdownMenuItem>
                ))}
                <DropdownMenuSeparator />
                <div className="flex items-center justify-between gap-2 px-2 py-1.5 text-caption text-text-tertiary">
                  <span>{t('bonbon · phiên bản ')}{__APP_VERSION__}</span>
                  <LanguageSwitch className="[&_button]:h-6 [&_button]:min-w-6" />
                </div>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-9 w-full items-center gap-2 rounded-md px-2 text-ui outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring">
              <span aria-hidden="true" className="flex size-5 shrink-0 items-center justify-center rounded-full bg-grey-200 text-[10px] font-medium text-ink">
                {name.trim().charAt(0).toUpperCase() || '?'}
              </span>
              <span className="min-w-0 flex-1 truncate text-left font-medium">{name}</span>
              <EllipsisIcon className="size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-56">
              <DropdownMenuLabel className="truncate font-normal text-text-tertiary">{session?.email}</DropdownMenuLabel>
              {account.map((link) => (
                <DropdownMenuItem key={link.to} asChild>
                  {link.external ? <a href={link.to}>{link.label}</a> : <Link to={link.to}>{link.label}</Link>}
                </DropdownMenuItem>
              ))}
              {account.length > 0 ? <DropdownMenuSeparator /> : null}
              <DropdownMenuItem onSelect={logout}>{t('Đăng xuất')}</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </aside>

      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden border-grey-200 bg-background md:my-2 md:mr-2 md:rounded-lg md:border">
        {panelOpen && !widePanel ? (
          <button type="button" aria-label={t('Đóng')} tabIndex={-1} onClick={() => setPanelOpen(false)} className="bb-overlay absolute inset-0 z-30 bg-overlay" />
        ) : null}

        <main id="main" tabIndex={-1} className="flex min-w-0 flex-1 flex-col outline-none">
          {/* the top bar of the content: the page's icon and name (a list page puts its own title here) on the left, the
              workspace's controls on the right. No breadcrumb (owner 2026-12-06). */}
          <header className="flex h-12 shrink-0 items-center gap-3 border-b border-grey-200 px-4 sm:px-6">
            {!wideNav ? (
              <button
                type="button"
                aria-label={t('Mở menu')}
                aria-expanded={navOpen}
                onClick={() => setNavOpen((o) => !o)}
                className="-ml-1 flex size-8 items-center justify-center rounded-md hover:bg-grey-100"
              >
                <MenuIcon className="size-4" aria-hidden="true" />
              </button>
            ) : null}
            <div className="flex min-w-0 flex-1 items-center">
              <div ref={setTitleHost} className="peer flex min-w-0 flex-1 items-center empty:hidden" />
              <div className="flex min-w-0 items-center gap-2 peer-[:not(:empty)]:hidden">
                <PageIcon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
                <span className="truncate text-ui font-medium text-ink">{page?.label ?? t('Trang chủ')}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <div ref={setActionsHost} className="flex items-center gap-2 empty:hidden" />
              {headerExtra}
              {!widePanel && custom ? (
                <button
                  type="button"
                  aria-label={t('Thông tin bổ sung')}
                  aria-expanded={panelOpen}
                  onClick={() => setPanelOpen((o) => !o)}
                  className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-grey-100 hover:text-ink"
                >
                  <PanelRightIcon className="size-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {/* A list page (ListPage, .bb-list) starts right under the bar, edge to edge; the page tabs run edge to edge above it. */}
            <div key={pathname} className="ws-content group/ws bb-page-in px-4 py-5 has-[.bb-list]:pt-0 sm:px-8 sm:py-6">
              <div ref={setTabsHost} className="-mx-4 -mt-5 mb-6 border-b border-grey-200 px-2 empty:hidden group-has-[.bb-list]/ws:mt-0 group-has-[.bb-list]/ws:mb-0 sm:-mx-8 sm:-mt-6 sm:px-6" />
              {/* where this page's results and errors appear (design v5 feedback ladder, rung 2) */}
              <FeedbackRegion>
                <Outlet />
              </FeedbackRegion>
            </div>
          </div>
        </main>

        {!focus ? (
          <aside
            aria-label={t('Thông tin bổ sung')}
            inert={!widePanel && !panelOpen}
            hidden={!custom}
            className={cn(
              'absolute inset-y-0 right-0 z-40 w-80 shrink-0 overflow-y-auto bg-pane p-5 shadow-float transition-transform wspanel:static wspanel:z-auto wspanel:w-72 wspanel:translate-x-0 wspanel:border-l wspanel:border-border wspanel:shadow-none wspanel:transition-none',
              panelOpen ? 'translate-x-0' : 'translate-x-full',
            )}
          >
            <div ref={setPanelHost} className="flex flex-col gap-6 empty:hidden" />
          </aside>
        ) : null}
      </div>
    </div>
  )
}

/** The first page of a space: its first single page or the first page of its first group. */
const firstPage = (s: Space) => s.nav[0]?.to ?? s.nav[0]?.children?.[0]?.to ?? '/'

/**
 * The top of the sidebar, like a CRM workspace switcher: the bonbon mark and the area's name; with two or more spaces it opens a
 * menu to move between them (operations, content, settings), the current one ticked.
 */
function SpaceSwitcher({ area, spaces, current, onNavigate }: { area: string; spaces: Space[]; current: string; onNavigate?: () => void }) {
  const label = (
    <>
      <Mark className="size-5 shrink-0 rounded-sm object-contain" />
      <span className="min-w-0 flex-1 truncate text-left text-ui font-medium text-ink">
        {area}
      </span>
    </>
  )
  if (spaces.length < 2) return <div className="flex h-8 min-w-0 flex-1 items-center gap-2 px-2">{label}</div>
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex h-8 min-w-0 flex-1 items-center gap-2 rounded-md px-2 outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring">
        {label}
        <ChevronsUpDownIcon className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel className="font-normal text-text-tertiary">{t('Khu vực làm việc')}</DropdownMenuLabel>
        {spaces.map((s) => {
          const Icon = s.icon
          return (
            <DropdownMenuItem key={s.key} asChild>
              <Link to={firstPage(s)} onClick={onNavigate} aria-current={s.key === current ? 'page' : undefined} className="flex items-center gap-2">
                <Icon className="size-4 text-text-tertiary" aria-hidden="true" />
                <span className="flex-1">{s.label}</span>
                {s.key === current ? <CheckIcon className="size-4" aria-hidden="true" /> : null}
              </Link>
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
