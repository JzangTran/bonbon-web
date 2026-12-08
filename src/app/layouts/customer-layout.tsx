import { useState } from 'react'
import { BellIcon, ChevronDownIcon, HeartIcon, LogOutIcon, MapPinIcon, MessageCircleIcon, ReceiptTextIcon, SearchIcon, ShoppingBagIcon, UserIcon } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router'
import { CartProvider, useCart } from '@/entities/cart'
import { useConversations } from '@/entities/chat'
import { useDeliveryPoint } from '@/entities/delivery'
import { useSession } from '@/entities/session'
import { AskAssistantBubble } from '@/features/ask-assistant'
import { ChoosePlaceDialog } from '@/features/delivery-place'
import { appPath, siteUrl } from '@/shared/config/sites'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { Lockup } from '@/shared/ui/brand'
import { buttonClass } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'
import { Input } from '@/shared/ui/input'

/**
 * The ordering pages for customers on the web: a light top bar (logo, where to deliver, search, orders, cart, account) over a centred
 * page, from phone width to desktop. The cart lives in this browser, so it is provided here, around the pages that use it.
 */
export function CustomerLayout() {
  // the chat page has its own composer in that corner
  const chatting = useLocation().pathname.startsWith(appPath('/messages'))
  return (
    <CartProvider>
      <div className="flex min-h-svh flex-col bg-background text-ink">
        <TopBar />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-4 pb-24 sm:px-6 sm:pt-6">
          <Outlet />
        </main>
        <footer className="flex flex-col items-center gap-2 border-t border-grey-200 py-6 text-caption text-text-tertiary">
          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <a href={siteUrl('help', '/')} className="hover:text-ink hover:underline">{t('Trợ giúp')}</a>
            <a href={siteUrl('help', '/contact')} className="hover:text-ink hover:underline">{t('Liên hệ')}</a>
            <Link to="/about" className="hover:text-ink hover:underline">{t('Giới thiệu')}</Link>
            <a href={siteUrl('merchant', '/register')} className="hover:text-ink hover:underline">{t('Bán hàng cùng bonbon')}</a>
          </nav>
          <p>{t('bonbon · Đặt món từ quán trong khu của bạn')}</p>
        </footer>
        {chatting ? null : <AskAssistantBubble />}
      </div>
    </CartProvider>
  )
}

function TopBar() {
  const { session, signOut } = useSession()
  const customer = session?.role === 'CUSTOMER' ? session : null
  const point = useDeliveryPoint(!!customer)
  const cart = useCart()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [choosing, setChoosing] = useState(false)
  const [q, setQ] = useState(params.get('q') ?? '')

  return (
    <header className="sticky top-0 z-30 border-b border-grey-200 bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4 sm:gap-4 sm:px-6">
        <Link to={appPath()} aria-label={t('bonbon, trang chủ đặt món')} className="shrink-0">
          <Lockup className="h-7" />
        </Link>
        <button
          type="button"
          onClick={() => setChoosing(true)}
          className="flex min-w-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-left outline-none hover:bg-grey-100 focus-visible:ring-2 focus-visible:ring-ring"
        >
          <MapPinIcon className="size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
          <span className="min-w-0">
            <span className="block text-caption leading-tight text-text-tertiary">{t('Giao đến')}</span>
            <span className="block max-w-[11rem] truncate text-ui leading-tight font-medium sm:max-w-[16rem]">
              {point.text ? (point.label ? `${point.label} · ${point.text}` : point.text) : t('Chọn địa chỉ')}
            </span>
          </span>
          <ChevronDownIcon className="size-3.5 shrink-0 text-text-tertiary" aria-hidden="true" />
        </button>
        <form
          role="search"
          className="relative ml-auto hidden max-w-sm flex-1 md:block"
          onSubmit={(e) => {
            e.preventDefault()
            if (q.trim()) navigate(`${appPath('/search')}?q=${encodeURIComponent(q.trim())}`)
          }}
        >
          <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-tertiary" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('Tìm quán hoặc món')} aria-label={t('Tìm quán hoặc món')} className="h-9 pl-9" />
        </form>
        <nav className="ml-auto flex items-center gap-1 md:ml-0">
          <NavLink to={appPath('/search')} aria-label={t('Tìm kiếm')} className={cn(buttonClass({ variant: 'ghost', size: 'icon' }), 'md:hidden')}>
            <SearchIcon />
          </NavLink>
          {customer ? (
            <NavLink to={appPath('/orders')} className={({ isActive }) => cn(buttonClass({ variant: 'ghost' }), 'hidden sm:inline-flex', isActive && 'bg-grey-100')}>
              <ReceiptTextIcon />
              {t('Đơn hàng')}
            </NavLink>
          ) : null}
          {customer ? <MessagesLink /> : null}
          <NavLink to={appPath('/cart')} aria-label={t('Giỏ hàng, {v0} món', { v0: cart.totals.count })} className={({ isActive }) => cn(buttonClass({ variant: 'ghost' }), 'relative', isActive && 'bg-grey-100')}>
            <ShoppingBagIcon />
            <span className="hidden sm:inline">{t('Giỏ hàng')}</span>
            {cart.totals.count ? (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1 text-[11px] font-medium text-white tabular-nums">{cart.totals.count}</span>
            ) : null}
          </NavLink>
          {customer ? (
            <DropdownMenu>
              <DropdownMenuTrigger className={buttonClass({ variant: 'ghost', size: 'icon' })} aria-label={t('Tài khoản')}>
                <span className="flex size-7 items-center justify-center rounded-full bg-grey-200 text-caption font-medium">{(customer.name || customer.email).trim()[0]?.toUpperCase()}</span>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <span className="block truncate text-ui font-medium text-ink">{customer.name || customer.email}</span>
                  <span className="block truncate text-caption text-text-tertiary">{customer.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => navigate(appPath('/orders'))}>
                  <ReceiptTextIcon />
                  {t('Đơn hàng')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate(appPath('/messages'))}>
                  <MessageCircleIcon />
                  {t('Tin nhắn')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate(appPath('/notifications'))}>
                  <BellIcon />
                  {t('Hộp thư')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate(appPath('/favorites'))}>
                  <HeartIcon />
                  {t('Quán yêu thích')}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => navigate(appPath('/account'))}>
                  <UserIcon />
                  {t('Tài khoản')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut().then(() => navigate(appPath()))}>
                  <LogOutIcon />
                  {t('Đăng xuất')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Link to={appPath('/login')} className={buttonClass({ size: 'sm' })}>
              {t('Đăng nhập')}
            </Link>
          )}
        </nav>
      </div>
      <ChoosePlaceDialog open={choosing} onOpenChange={setChoosing} />
    </header>
  )
}

/** Tin nhắn in the header, with a dot while a shop's reply is unread. Polls slowly; the page itself refreshes faster. */
function MessagesLink() {
  const list = useConversations(0, true)
  const unread = list.data?.unreadConversations ?? 0
  return (
    <NavLink
      to={appPath('/messages')}
      aria-label={unread ? t('Tin nhắn, {v0} cuộc chưa đọc', { v0: unread }) : t('Tin nhắn')}
      className={({ isActive }) => cn(buttonClass({ variant: 'ghost' }), 'relative hidden sm:inline-flex', isActive && 'bg-grey-100')}
    >
      <MessageCircleIcon />
      {t('Tin nhắn')}
      {unread ? <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-brand" aria-hidden="true" /> : null}
    </NavLink>
  )
}
