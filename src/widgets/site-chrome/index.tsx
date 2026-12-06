import { useState, type ReactNode } from 'react'
import { isEmbedded } from '@/shared/lib/embed'
import { ChevronRightIcon, BookOpenIcon, ChevronDownIcon, SmartphoneIcon, StoreIcon } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { useSession } from '@/entities/session'
import { cn } from '@/shared/lib/utils'
import { Lockup } from '@/shared/ui/brand'
import { siteButton, siteButtonSolid } from './buttons'
import { SITE, siteUrl, type Site, legalUrl } from '@/shared/config/sites'
import { OrangeRibbon } from '@/shared/ui/orange-ribbon'
import { LanguageSwitch } from '@/shared/ui/language-switch'
import { MegaMenu, barItemClass } from './resources-menu'
import { MobileMenu, type MobileMenuItem } from './mobile-menu'
import { MENUS, type MenuKey, type ResourceLink } from './resources'
import { articlesOf } from '@/entities/article'
import { t, tx } from '@/shared/i18n'


type NavLink = { label: string; to: string }
/** A link to another site of bonbon (the help center). */
type NavSite = { label: string; site: Site }
/** A menu that opens the large panel (Hướng dẫn, Tài nguyên). */
type NavMenu = { label: string; menu: MenuKey }
type NavItem = NavLink | NavSite | NavMenu

/** The public site's menu. Hướng dẫn opens a submenu. */
const NAV: NavItem[] = [
  { label: t('Hướng dẫn'), menu: 'guides' },
  { label: 'Blog', to: '/blog' },
  { label: t('Tài nguyên'), menu: 'resources' },
  { label: t('Trung tâm trợ giúp'), site: 'help' },
]

/** A link to a page of the public site: inside the app on the public host, a plain address from the seller and admin hosts. */
export function PublicLink({ to, className, children, onClick }: { to: string; className?: string; children: ReactNode; onClick?: () => void }) {
  if (SITE === 'public') {
    return (
      <Link to={to} className={className} onClick={onClick}>
        {children}
      </Link>
    )
  }
  return (
    <a href={siteUrl('public', to)} className={className} onClick={onClick}>
      {children}
    </a>
  )
}

const linkClass = barItemClass

/** Where a menu link goes and the plain address behind it. */
function target(item: NavLink | NavSite): { href: string; here: (pathname: string) => boolean } {
  if ('site' in item) return { href: siteUrl(item.site), here: () => SITE === item.site }
  return { href: item.to, here: (pathname) => isHere(pathname, item.to) }
}

function isHere(pathname: string, to: string) {
  return pathname === to || pathname.startsWith(`${to}/`)
}

/**
 * The public site's bar (landing, content pages, legal documents): the logo, the menu (Hướng dẫn with a submenu, Blog, Tài nguyên
 * with a large menu, Trung tâm trợ giúp) and one action. Under 1024 px the menu folds into one button. Sign-in pages have their own slimmer bar, and the
 * workspace, focus and payment pages show no site bar at all.
 */
/** The public site header; left out when the page is embedded in the app. */
export function SiteHeader() {
  return isEmbedded() ? null : <PublicHeader />
}

function PublicHeader() {
  const { session } = useSession()
  const { pathname } = useLocation()
  const area =
    session?.role === 'SELLER' ? { href: siteUrl('merchant'), label: t('Vào trang người bán') }
    : session?.role === 'ADMIN' ? { href: siteUrl('console'), label: t('Vào trang quản trị') }
    : null
  const current = (item: NavItem) => ('menu' in item ? MENUS[item.menu].here.some((to) => isHere(pathname, to)) : target(item).here(pathname))
  const firstStep = articlesOf('getting-started')[0]
  const latestPost = [...articlesOf('blog')].sort((a, b) => b.updated.localeCompare(a.updated))[0]
  const feature = (menu: MenuKey) =>
    menu === 'guides' ? (firstStep ? { article: firstStep, kicker: t('Bắt đầu tại đây'), action: t('Đọc bước 1') } : undefined) : latestPost ? { article: latestPost, action: t('Đọc bài') } : undefined
  const resourceLink = (l: ResourceLink, className: string, onClick: () => void) =>
    l.to ? (
      <PublicLink to={l.to} className={className} onClick={onClick}>
        {l.label}
      </PublicLink>
    ) : (
      <a href={l.href} className={className} onClick={onClick} {...(l.external ? { target: '_blank', rel: 'noreferrer' } : {})}>
        {l.label}
      </a>
    )

  const [menuOpen, setMenuOpen] = useState(false)
  const mobileItems: MobileMenuItem[] = NAV.map((item) =>
    'menu' in item
      ? { kind: 'group', label: item.label, columns: [...MENUS[item.menu].columns], current: current(item) }
      : {
          kind: 'link',
          label: item.label,
          current: current(item),
          render: (className, onClick) =>
            'site' in item ? (
              <a href={target(item).href} className={className} onClick={onClick}>
                {item.label}
              </a>
            ) : (
              <PublicLink to={item.to} className={className} onClick={onClick}>
                {item.label}
              </PublicLink>
            ),
        },
  )
  const mobileActions = area ? (
    <a href={area.href} className={cn(siteButtonSolid, 'col-span-2')}>
      {area.label}
    </a>
  ) : (
    <>
      <a href={siteUrl('merchant', '/register')} className={cn(siteButton, 'bg-muted text-ink hover:bg-border')}>
        {t('Mở quán')}
      </a>
      <a href={siteUrl('public') + '#get-app'} className={siteButtonSolid} onClick={() => setMenuOpen(false)}>
        <SmartphoneIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
        {t('Tải app')}
      </a>
    </>
  )

  return (
    // while the phone menu is open the bar is the same solid white as the menu under it, one surface
    <header
      className={cn(
        'sticky top-0 z-50 transition-colors duration-200',
        menuOpen ? 'bg-white' : 'bg-white/90 backdrop-blur supports-[backdrop-filter]:bg-white/75',
      )}
    >
      <Wrap>
        <div className="flex h-16 items-center justify-between gap-x-4">
          <a href={siteUrl('public')} className="flex shrink-0 items-center">
            <Lockup className="h-8" />
          </a>

          <nav aria-label={t('Menu chính')} className="hidden items-center gap-1 lg:flex">
            {NAV.map((item) =>
              'menu' in item ? (
                <MegaMenu key={item.label} label={item.label} current={current(item)} columns={[...MENUS[item.menu].columns]} feature={feature(item.menu)} renderLink={resourceLink} />
              ) : 'site' in item ? (
                <a key={item.label} href={target(item).href} className={cn(linkClass, current(item) && 'text-primary-ink')}>
                  {item.label}
                </a>
              ) : (
                <PublicLink key={item.to} to={item.to} className={cn(linkClass, current(item) && 'text-primary-ink')}>
                  {item.label}
                </PublicLink>
              ),
            )}
          </nav>

          <div className="flex items-center gap-2">
            <LanguageSwitch compact />
            {area ? (
              <a href={area.href} className={cn(siteButtonSolid, 'hidden min-h-9 px-4 text-body-sm sm:inline-flex')}>
                {area.label}
              </a>
            ) : (
              <>
              <a href={siteUrl('merchant', '/register')} className={cn(siteButton, 'hidden min-h-9 bg-muted px-4 text-body-sm text-ink hover:bg-border md:inline-flex')}>
                {t('Mở quán')}
              </a>
              <a href={siteUrl('public') + '#get-app'} className={cn(siteButtonSolid, 'hidden min-h-9 px-4 text-body-sm sm:inline-flex')}>
                <SmartphoneIcon className="size-[18px]" strokeWidth={1.75} aria-hidden="true" />
                {t('Tải app')}
              </a>
              </>
            )}
            <MobileMenu items={mobileItems} renderLink={resourceLink} actions={mobileActions} open={menuOpen} onOpenChange={setMenuOpen} />
          </div>
        </div>
      </Wrap>
    </header>
  )
}

type FooterLink = { label: string; to?: string; href?: string }
type FooterColumn = { label: string; links: FooterLink[] }

/** The footer groups, after gitbook.com: a large group name, columns under small orange labels. */
function footerGroups(): { title: string; columns: FooterColumn[] }[] {
  return [
    {
      title: t('Sản phẩm'),
      columns: [
        { label: t('Đặt món'), links: [{ label: t('Tải ứng dụng'), href: siteUrl('public') + '#get-app' }, { label: t('Cách đặt món'), href: siteUrl('public') + '#how-it-works' }] },
        {
          label: t('Bán hàng'),
          links: [
            { label: t('Mở quán trên bonbon'), href: siteUrl('merchant', '/register') },
            { label: t('Đăng nhập kênh người bán'), href: siteUrl('merchant', '/login') },
          ],
        },
        { label: t('Hướng dẫn'), links: [{ label: t('Bắt đầu'), to: '/guides/getting-started' }, { label: t('Quản lý cửa hàng'), to: '/guides/manage-your-shop' }] },
      ],
    },
    {
      title: t('Tài nguyên'),
      columns: [
        { label: t('Đọc thêm'), links: [{ label: 'Blog', to: '/blog' }, { label: tx('Thiết kế', 'Design'), to: '/resources/design' }, { label: tx('Nhà phát triển', 'Developers'), to: '/resources/developers' }] },
        {
          label: t('Hỗ trợ'),
          links: [
            { label: t('Trung tâm trợ giúp'), href: siteUrl('help') },
            { label: t('Liên hệ hỗ trợ'), href: siteUrl('help', '/contact') },
          ],
        },
        {
          label: t('Pháp lý'),
          links: [
            { label: t('Điều khoản sử dụng'), href: legalUrl('CUSTOMER_TERMS') },
            { label: t('Điều khoản người bán'), href: legalUrl('SELLER_TERMS') },
            { label: t('Chính sách quyền riêng tư'), href: legalUrl('PRIVACY_POLICY') },
          ],
        },
      ],
    },
  ]
}

function FooterAnchor({ link }: { link: FooterLink }) {
  const cls = 'text-small text-muted-foreground transition-colors hover:text-ink'
  return link.to ? (
    <PublicLink to={link.to} className={cls}>
      {link.label}
    </PublicLink>
  ) : (
    <a href={link.href} className={cls}>
      {link.label}
    </a>
  )
}

/**
 * The public footer, after gitbook.com: tall and quiet. Groups with a large name, columns under small orange upper-case labels split
 * by faint lines, two cards on the right, then the logo, the language, the copyright and the legal links.
 */
/** The public site footer; left out when the page is embedded in the app. */
export function SiteFooter() {
  return isEmbedded() ? null : <PublicFooter />
}

function PublicFooter() {
  return (
    <footer className="border-t border-border bg-pane pt-12 pb-10 sm:pt-24 sm:pb-12">
      <Wrap className="flex flex-col gap-10 sm:gap-16">
        <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
          {/* on a phone: one tap-to-open row per column instead of a page of links */}
          <div className="flex flex-col divide-y divide-grey-200 border-y border-grey-200 sm:hidden">
            {footerGroups().flatMap((group) => group.columns).map((col) => (
              <details key={col.label} className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-body font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  {col.label}
                  <ChevronDownIcon className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <ul className="flex flex-col gap-3 pb-4">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <FooterAnchor link={link} />
                    </li>
                  ))}
                </ul>
              </details>
            ))}
          </div>
          <div className="hidden flex-col gap-12 sm:flex">
            {footerGroups().map((group) => (
              <section key={group.title} className="flex flex-col gap-5">
                <h2 className="text-h3 text-ink">{group.title}</h2>
                <div className="grid gap-8 sm:grid-cols-3 sm:gap-0">
                  {group.columns.map((col, i) => (
                    <div key={col.label} className={cn('flex flex-col gap-3', i > 0 && 'sm:border-l sm:border-grey-200 sm:pl-8', i < group.columns.length - 1 && 'sm:pr-8')}>
                      <h3 className="text-caption font-semibold text-primary-ink">{col.label}</h3>
                      <ul className="flex flex-col gap-2.5">
                        {col.links.map((link) => (
                          <li key={link.label}>
                            <FooterAnchor link={link} />
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
          <div className="flex flex-col gap-4">
            <a href={siteUrl('merchant', '/register')} className="group relative flex flex-col gap-2 overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground">
              <OrangeRibbon variant="hook" className="absolute -top-24 -right-24 w-72 opacity-40 mix-blend-screen" />
              <StoreIcon className="relative size-6" strokeWidth={1.5} aria-hidden="true" />
              <span className="relative mt-2 text-body font-medium">{t('Mở quán trên bonbon')}</span>
              <span className="relative text-small text-primary-foreground/85">{t('Bán cho cư dân ngay trong toà và khu của bạn, hoa hồng thấp, tự giao trong khu.')}</span>
              <span className="relative mt-3 inline-flex w-fit items-center gap-1.5 rounded-xs bg-white px-3.5 py-1.5 text-small font-medium text-ink">
                {t('Bắt đầu')}
                <ChevronRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </a>
            <PublicLink to="/guides/getting-started" className="group flex flex-col gap-2 rounded-2xl bg-accent p-6">
              <BookOpenIcon className="size-6 text-primary-ink" strokeWidth={1.5} aria-hidden="true" />
              <span className="mt-2 text-body font-medium text-ink">{t('Hướng dẫn mở quán')}</span>
              <span className="text-small text-muted-foreground">{t('Ba bước từ tạo tài khoản tới đơn hàng đầu tiên.')}</span>
              <span className="text-link mt-1 text-small font-medium">{t('Đọc hướng dẫn')}</span>
            </PublicLink>
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Lockup className="h-7" />
            <LanguageSwitch />
          </div>
          <div className="flex flex-col gap-1 text-small text-muted-foreground">
            <span>© {new Date().getFullYear()}{t(' bonbon. Đặt món từ quán trong khu.')}</span>
          </div>
          <nav aria-label={t('Pháp lý')} className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={legalUrl('CUSTOMER_TERMS')} className="text-caption text-muted-foreground hover:text-ink">{t('Điều khoản sử dụng')}</a>
            <a href={legalUrl('SELLER_TERMS')} className="text-caption text-muted-foreground hover:text-ink">{t('Điều khoản người bán')}</a>
            <a href={legalUrl('PRIVACY_POLICY')} className="text-caption text-muted-foreground hover:text-ink">{t('Chính sách quyền riêng tư')}</a>
          </nav>
        </div>
      </Wrap>
    </footer>
  )
}

function Wrap({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-[1200px] px-4 sm:px-6', className)}>{children}</div>
}
