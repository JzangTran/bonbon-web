import { createBrowserRouter, Navigate, type RouteObject } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AdminLayout } from '@/app/layouts/admin-layout'
import { CustomerLayout } from '@/app/layouts/customer-layout'
import { OpsLayout } from '@/app/layouts/ops-layout'
import { SellerLayout } from '@/app/layouts/seller-layout'
import { RequireRole } from './require-role'
import { RouteError } from './route-error'
import { SmallScreenGate } from './small-screen-gate'
import { PATH_MODE, SITE, appPath, consolePath, developersPath, helpPath, merchantPath, opsPath, siteUrl } from '@/shared/config/sites'

// One build, five hosts (see shared/config/sites.ts): each host gets its own pages, and the shared ones (email links, legal texts,
// payment return) work on all of them. Without subdomains (development, previews) every page lives on the one host.
const showLanding = SITE === 'public'
const showMerchant = SITE === 'merchant' || PATH_MODE
const showHelp = SITE === 'help' || PATH_MODE
const showConsole = SITE === 'console' || PATH_MODE
const showOps = SITE === 'ops' || PATH_MODE
const showDevelopers = SITE === 'developers' || PATH_MODE

/** Sends an old prefixed address to the same page on its subdomain: /merchant/orders?x=1 → merchant.<host>/orders?x=1. */
function ToSubdomain({ site, keepPrefix = false }: { site: 'merchant' | 'help' | 'console' | 'ops' | 'developers'; keepPrefix?: boolean }) {
  const { pathname, search, hash } = window.location
  const rest = keepPrefix ? pathname : pathname.slice(site.length + 1) || '/'
  window.location.replace(siteUrl(site, rest) + search + hash)
  return null
}

/** /app/orders?x=1 → /orders?x=1: the address the ordering pages had before they became the home of the public host. */
function OldAppAddress() {
  const { pathname, search, hash } = window.location
  return <Navigate to={(pathname.replace(/^\/app/, '') || '/') + search + hash} replace />
}

const routes: RouteObject[] = [
  ...(showLanding ? [
  {
    path: '/about',
    lazy: () => import('@/pages/landing').then((m) => ({ Component: m.LandingPage })),
  },
  // the ordering pages used to live under /app
  { path: '/app/*', element: <OldAppAddress /> },
  { path: '/app', element: <OldAppAddress /> },
  ] : []),
  // Guides, blog and brand kit: pages of the public site only.
  ...(showLanding ? [
    { path: '/guides', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: m.GuideStartRedirect })) },
    { path: '/guides/getting-started', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: m.GuideStartRedirect })) },
    { path: '/guides/getting-started/:slug', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: () => <m.ArticlePage collection="getting-started" /> })) },
    { path: '/guides/manage-your-shop', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: m.ManageHubPage })) },
    { path: '/guides/manage-your-shop/:slug', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: () => <m.ArticlePage collection="manage-your-shop" /> })) },
    { path: '/blog', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: m.BlogHubPage })) },
    { path: '/blog/:slug', lazy: () => import('@/pages/content/pages').then((m) => ({ Component: () => <m.ArticlePage collection="blog" /> })) },
    // Resources: the design system and the developer docs, as two tabs of one site.
    { path: '/resources', lazy: () => import('@/pages/resources').then((m) => ({ Component: m.ResourceIndexRedirect })) },
    { path: '/resources/:tab', lazy: () => import('@/pages/resources').then((m) => ({ Component: m.ResourceIndexRedirect })) },
    { path: '/resources/design/components', lazy: () => import('@/pages/resources/components').then((m) => ({ Component: m.ComponentsIndexPage })) },
    { path: '/resources/design/components/:slug', lazy: () => import('@/pages/resources/components').then((m) => ({ Component: m.ComponentPage })) },
    { path: '/resources/:tab/:section', lazy: () => import('@/pages/resources').then((m) => ({ Component: m.ResourceIndexRedirect })) },
    { path: '/resources/:tab/:section/:page', lazy: () => import('@/pages/resources').then((m) => ({ Component: m.ResourcePage })) },
    // the old Vietnamese addresses
    ...['/huong-dan/*', '/nha-phat-trien', '/bo-nhan-dien/*'].map((path) => ({ path, lazy: () => import('@/pages/content/redirects').then((m) => ({ Component: () => <m.LegacyRedirect /> })) })),
  ] : []),
  // Ordering on the web (public host, under /app): browse and order as a guest-friendly shop front; orders and account need a customer sign-in.
  ...(showLanding ? [
    { path: appPath('/login'), lazy: () => import('@/pages/customer/auth').then((m) => ({ Component: m.CustomerLoginPage })) },
    { path: appPath('/register'), lazy: () => import('@/pages/customer/auth').then((m) => ({ Component: m.CustomerRegisterPage })) },
    {
      element: <CustomerLayout />,
      errorElement: <RouteError />,
      children: [
        { path: appPath(), lazy: () => import('@/pages/customer/home').then((m) => ({ Component: m.CustomerHomePage })) },
        { path: appPath('/search'), lazy: () => import('@/pages/customer/search').then((m) => ({ Component: m.CustomerSearchPage })) },
        { path: appPath('/shops/:id'), lazy: () => import('@/pages/customer/shop').then((m) => ({ Component: m.CustomerShopPage })) },
        { path: appPath('/cart'), lazy: () => import('@/pages/customer/cart').then((m) => ({ Component: m.CustomerCartPage })) },
        {
          element: <RequireRole role="CUSTOMER" loginPath={appPath('/login')} />,
          children: [
            { path: appPath('/orders'), lazy: () => import('@/pages/customer/orders').then((m) => ({ Component: m.CustomerOrdersPage })) },
            { path: appPath('/orders/:id'), lazy: () => import('@/pages/customer/order').then((m) => ({ Component: m.CustomerOrderPage })) },
            { path: appPath('/notifications'), lazy: () => import('@/pages/inbox').then((m) => ({ Component: () => <m.InboxPage orderPath={(id) => appPath(`/orders/${id}`)} /> })) },
            { path: appPath('/messages'), lazy: () => import('@/pages/customer/messages').then((m) => ({ Component: m.CustomerMessagesPage })) },
            { path: appPath('/favorites'), lazy: () => import('@/pages/customer/favorites').then((m) => ({ Component: m.CustomerFavoritesPage })) },
            { path: appPath('/account'), lazy: () => import('@/pages/customer/account').then((m) => ({ Component: m.CustomerAccountPage })) },
          ],
        },
      ],
    },
  ] : []),
  // The help center: its own host, /help in development.
  ...(showHelp ? [
    { path: helpPath(), lazy: () => import('@/pages/content/help-center').then((m) => ({ Component: m.HelpCenterPage })) },
    { path: helpPath('/articles/:id'), lazy: () => import('@/pages/content/help-center').then((m) => ({ Component: m.HelpArticlePage })) },
    { path: helpPath('/contact'), lazy: () => import('@/pages/content/help-center').then((m) => ({ Component: m.ContactPage })) },
    { path: helpPath('/legal'), lazy: () => import('@/pages/content/help-center').then((m) => ({ Component: m.LegalIndexRedirect })) },
    { path: helpPath('/legal/:type'), lazy: () => import('@/pages/content/help-center').then((m) => ({ Component: m.LegalPage })) },
    ...['/bai-viet/:id', '/lien-he', '/phap-ly/*'].map((p) => ({ path: helpPath(p), lazy: () => import('@/pages/content/redirects').then((m) => ({ Component: () => <m.LegacyRedirect prefix={helpPath()} /> })) })),
  ] : []),
  ...(showMerchant ? [
  {
    path: merchantPath('/login'),
    lazy: () => import('@/pages/auth/seller-login').then((m) => ({ Component: m.SellerLoginPage })),
  },
  ] : []),
  ...(showConsole ? [
  {
    path: consolePath('/login'),
    lazy: () => import('@/pages/auth/admin-login').then((m) => ({ Component: () => <m.AdminLoginPage area="console" /> })),
  },
  ] : []),
  // The developer portal (developers.*): open front page, access request and sign-in; the reference needs an approved account.
  ...(showDevelopers ? [
  { path: developersPath(), lazy: () => import('@/pages/developers').then((m) => ({ Component: m.DevelopersHomePage })) },
  { path: developersPath('/request'), lazy: () => import('@/pages/developers').then((m) => ({ Component: m.DeveloperRequestPage })) },
  { path: developersPath('/login'), lazy: () => import('@/pages/developers').then((m) => ({ Component: m.DeveloperLoginPage })) },
  {
    element: <RequireRole role="DEVELOPER" loginPath={developersPath('/login')} />,
    children: [
      { path: developersPath('/reference'), lazy: () => import('@/pages/developers').then((m) => ({ Component: m.DeveloperReferencePage })) },
    ],
  },
  ] : []),
  ...(showOps ? [
  {
    path: opsPath('/login'),
    lazy: () => import('@/pages/auth/admin-login').then((m) => ({ Component: () => <m.AdminLoginPage area="ops" /> })),
  },
  ] : []),
  ...(showMerchant ? [
  {
    path: merchantPath('/register'),
    lazy: () => import('@/pages/auth/seller-register').then((m) => ({ Component: m.SellerRegisterPage })),
  },
  ] : []),
  {
    // a group cart invitation: opens the app on the join screen (group-order.md)
    path: '/g/:code',
    lazy: () => import('@/pages/group-invite').then((m) => ({ Component: m.GroupInvitePage })),
  },
  {
    path: '/verify-email',
    lazy: () => import('@/pages/auth/verify-email').then((m) => ({ Component: m.VerifyEmailPage })),
  },
  {
    path: '/forgot-password',
    lazy: () => import('@/pages/auth/forgot-password').then((m) => ({ Component: m.ForgotPasswordPage })),
  },
  {
    path: '/reset-password',
    lazy: () => import('@/pages/auth/reset-password').then((m) => ({ Component: () => <m.SetPasswordPage mode="reset" /> })),
  },
  {
    path: '/set-password',
    lazy: () => import('@/pages/auth/reset-password').then((m) => ({ Component: () => <m.SetPasswordPage mode="initial" /> })),
  },
  {
    path: '/captcha-bridge',
    lazy: () => import('@/pages/captcha-bridge').then((m) => ({ Component: m.CaptchaBridgePage })),
  },
  // Old address of the legal documents (the phone app still links it): they live on the help site now, where this path is the page itself.
  ...(SITE !== 'help' ? [
  {
    path: '/legal/:type',
    lazy: () => import('@/pages/content/redirects').then((m) => ({ Component: m.LegacyLegalRedirect })),
  },
  ] : []),
  ...(showMerchant ? [
  {
    // Tasks that need the person's whole attention: a page of their own, no workspace around them.
    element: <RequireRole role="SELLER" loginPath={merchantPath('/login')} />,
    errorElement: <RouteError />,
    children: [
      {
        path: '/focus/open-shop',
        lazy: () => import('@/pages/seller/open-shop').then((m) => ({ Component: m.OpenShopFocusPage })),
      },
      {
        path: '/focus/close-shop',
        lazy: () => import('@/pages/seller/close-shop').then((m) => ({ Component: m.CloseShopPage })),
      },
    ],
  },
  {
    element: <RequireRole role="SELLER" loginPath={merchantPath('/login')} />,
    children: [
      {
        path: merchantPath(),
        element: <SellerLayout />,
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            lazy: () => import('@/pages/seller/dashboard').then((m) => ({ Component: m.SellerDashboardPage })),
          },
          {
            path: 'closing',
            lazy: () => import('@/pages/seller/closing').then((m) => ({ Component: m.SellerClosingPage })),
          },
          {
            path: 'category-cases',
            lazy: () => import('@/pages/seller/category-cases').then((m) => ({ Component: m.SellerCategoryCasesPage })),
          },
          {
            path: 'account',
            lazy: () => import('@/pages/seller/account').then((m) => ({ Component: m.SellerAccountPage })),
          },
          {
            path: 'notifications',
            lazy: () => import('@/pages/inbox').then((m) => ({ Component: () => <m.InboxPage orderPath={() => merchantPath('/orders')} /> })),
          },
          {
            path: 'shop',
            lazy: () => import('@/pages/seller/shop').then((m) => ({ Component: m.SellerShopPage })),
          },
          {
            path: 'orders',
            lazy: () => import('@/pages/seller/orders').then((m) => ({ Component: m.SellerOrdersPage })),
          },
          {
            path: 'orders/cancelled',
            lazy: () => import('@/pages/seller/orders').then((m) => ({ Component: m.SellerCancelledOrdersPage })),
          },
          {
            path: 'shipping',
            lazy: () => import('@/pages/seller/shipping').then((m) => ({ Component: m.SellerShippingPage })),
          },
          {
            path: 'bank-account',
            lazy: () => import('@/pages/seller/bank-account').then((m) => ({ Component: m.SellerBankAccountPage })),
          },
          {
            path: 'statistics',
            lazy: () => import('@/pages/seller/statistics').then((m) => ({ Component: m.SellerStatisticsPage })),
          },
          {
            path: 'statistics/trends',
            lazy: () => import('@/pages/seller/trends').then((m) => ({ Component: m.SellerTrendsPage })),
          },
          {
            path: 'performance',
            lazy: () => import('@/pages/seller/performance').then((m) => ({ Component: m.SellerPerformancePage })),
          },
          {
            path: 'order-cases',
            lazy: () => import('@/pages/seller/order-cases').then((m) => ({ Component: m.SellerOrderCasesPage })),
          },
          {
            path: 'order-cases/:id',
            lazy: () => import('@/pages/seller/order-case-detail').then((m) => ({ Component: m.SellerOrderCaseDetailPage })),
          },
          {
            path: 'chat',
            lazy: () => import('@/pages/seller/chat').then((m) => ({ Component: m.SellerChatPage })),
          },
          {
            // The help center is shared by everyone on the help site.
            path: 'help',
            lazy: () => import('@/pages/content/redirects').then((m) => ({ Component: m.HelpSiteRedirect })),
          },
          {
            path: 'support-tickets',
            lazy: () => import('@/pages/seller/support-tickets').then((m) => ({ Component: m.SellerSupportTicketsPage })),
          },
          {
            path: 'support-tickets/new',
            lazy: () => import('@/pages/seller/support-tickets').then((m) => ({ Component: m.SellerNewTicketPage })),
          },
          {
            path: 'support-tickets/:id',
            lazy: () => import('@/pages/seller/support-ticket-detail').then((m) => ({ Component: m.SellerSupportTicketDetailPage })),
          },
          {
            path: 'notification-settings',
            lazy: () => import('@/pages/seller/notification-settings').then((m) => ({ Component: m.SellerNotificationSettingsPage })),
          },
          {
            path: 'earnings',
            lazy: () => import('@/pages/seller/earnings').then((m) => ({ Component: m.SellerEarningsPage })),
          },
          {
            path: 'reviews',
            lazy: () => import('@/pages/seller/reviews').then((m) => ({ Component: m.SellerReviewsPage })),
          },
          {
            path: 'vouchers',
            lazy: () => import('@/pages/seller/vouchers').then((m) => ({ Component: m.SellerVouchersPage })),
          },
          {
            path: 'menu',
            lazy: () => import('@/pages/seller/menu').then((m) => ({ Component: m.SellerMenuPage })),
          },
          {
            path: 'menu/options',
            lazy: () => import('@/pages/seller/menu').then((m) => ({ Component: m.SellerOptionGroupsPage })),
          },
          {
            path: 'menu/new',
            lazy: () => import('@/pages/seller/menu').then((m) => ({ Component: m.SellerAddDishPage })),
          },
          {
            path: 'open-shop',
            element: <Navigate to="/focus/open-shop" replace />,
          },
        ],
      },
    ],
  },
  ] : []),
  ...(showOps ? [
  {
    element: <RequireRole role="ADMIN" loginPath={opsPath('/login')} />,
    children: [
      {
        path: opsPath(),
        element: <OpsLayout />,
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            lazy: () => import('@/pages/ops/status').then((m) => ({ Component: m.OpsStatusPage })),
          },
          {
            path: 'app-config',
            lazy: () => import('@/pages/admin/app-config').then((m) => ({ Component: m.AdminAppConfigPage })),
          },
        ],
      },
    ],
  },
  ] : []),
  ...(showConsole ? [
  {
    element: <RequireRole role="ADMIN" loginPath={consolePath('/login')} />,
    children: [
      {
        path: consolePath(),
        element: <AdminLayout />,
        errorElement: <RouteError />,
        children: [
          {
            index: true,
            lazy: () => import('@/pages/admin/dashboard').then((m) => ({ Component: m.AdminDashboardPage })),
          },
          {
            path: 'legal-documents',
            lazy: () => import('@/pages/admin/legal-documents').then((m) => ({ Component: m.AdminLegalDocumentsPage })),
          },
          {
            path: 'notifications',
            lazy: () => import('@/pages/inbox').then((m) => ({ Component: m.InboxPage })),
          },
          {
            path: 'legal-documents/:id',
            lazy: () => import('@/pages/admin/legal-document-edit').then((m) => ({ Component: m.AdminLegalDocumentEditPage })),
          },
          {
            path: 'category-moderation',
            lazy: () => import('@/pages/admin/category-moderation').then((m) => ({ Component: m.AdminCategoryModerationPage })),
          },
          {
            path: 'category-moderation/flag',
            lazy: () => import('@/pages/admin/category-moderation/flag-page').then((m) => ({ Component: m.FlagDishPage })),
          },
          {
            path: 'delivery-radius',
            lazy: () => import('@/pages/admin/delivery-radius').then((m) => ({ Component: m.AdminDeliveryRadiusPage })),
          },
          {
            path: 'merchants',
            lazy: () => import('@/pages/admin/merchants').then((m) => ({ Component: m.AdminMerchantsPage })),
          },
          {
            path: 'merchants/:vendorId',
            lazy: () => import('@/pages/admin/merchant-detail').then((m) => ({ Component: m.AdminMerchantDetailPage })),
          },
          {
            path: 'statistics',
            lazy: () => import('@/pages/admin/platform-stats').then((m) => ({ Component: m.AdminPlatformStatsPage })),
          },
          {
            path: 'anomalies',
            lazy: () => import('@/pages/admin/anomalies').then((m) => ({ Component: m.AdminAnomaliesPage })),
          },
          {
            path: 'assistant',
            lazy: () => import('@/pages/admin/assistant').then((m) => ({ Component: m.AdminAssistantPage })),
          },
          {
            path: 'shop-review',
            lazy: () => import('@/pages/admin/shop-review').then((m) => ({ Component: m.ShopReviewQueuePage })),
          },
          {
            path: 'shop-review/:vendorId',
            lazy: () => import('@/pages/admin/shop-review-detail').then((m) => ({ Component: m.ShopReviewDetailPage })),
          },
          {
            path: 'settlement',
            lazy: () => import('@/pages/admin/settlement').then((m) => ({ Component: m.AdminSettlementPage })),
          },
          {
            path: 'settlement/:vendorId',
            lazy: () => import('@/pages/admin/settlement-shop').then((m) => ({ Component: m.AdminSettlementShopPage })),
          },
          {
            path: 'payouts',
            lazy: () => import('@/pages/admin/payouts').then((m) => ({ Component: m.AdminPayoutsPage })),
          },
          {
            path: 'commission',
            lazy: () => import('@/pages/admin/commission').then((m) => ({ Component: m.AdminCommissionPage })),
          },
          {
            path: 'support-tickets',
            lazy: () => import('@/pages/admin/support-tickets').then((m) => ({ Component: m.AdminSupportTicketsPage })),
          },
          {
            path: 'support-tickets/:id',
            lazy: () => import('@/pages/admin/support-ticket-detail').then((m) => ({ Component: m.AdminSupportTicketDetailPage })),
          },
          {
            path: 'contact-requests',
            lazy: () => import('@/pages/admin/contact-requests').then((m) => ({ Component: m.AdminContactRequestsPage })),
          },
          {
            path: 'contact-requests/:id',
            lazy: () => import('@/pages/admin/contact-requests').then((m) => ({ Component: m.AdminContactRequestPage })),
          },
          {
            path: 'lookup',
            lazy: () => import('@/pages/admin/lookup').then((m) => ({ Component: m.AdminLookupPage })),
          },
          {
            path: 'lookup/orders/:id',
            lazy: () => import('@/pages/admin/lookup-order').then((m) => ({ Component: m.AdminLookupOrderPage })),
          },
          {
            path: 'lookup/customers/:id',
            lazy: () => import('@/pages/admin/lookup-customer').then((m) => ({ Component: m.AdminLookupCustomerPage })),
          },
          {
            path: 'conversations/:id',
            lazy: () => import('@/pages/admin/conversation').then((m) => ({ Component: m.AdminConversationPage })),
          },
          {
            path: 'reports',
            lazy: () => import('@/pages/admin/reports').then((m) => ({ Component: m.AdminReportsPage })),
          },
          {
            path: 'developer-access',
            lazy: () => import('@/pages/admin/developer-access').then((m) => ({ Component: m.AdminDeveloperAccessPage })),
          },
          {
            path: 'data-requests',
            lazy: () => import('@/pages/admin/data-requests').then((m) => ({ Component: m.AdminDataRequestsPage })),
          },
          {
            path: 'reports/:id',
            lazy: () => import('@/pages/admin/report-detail').then((m) => ({ Component: m.AdminReportDetailPage })),
          },
          {
            path: 'help-articles',
            lazy: () => import('@/pages/admin/help-articles').then((m) => ({ Component: m.AdminHelpArticlesPage })),
          },
          {
            path: 'help-articles/new',
            lazy: () => import('@/pages/admin/help-articles').then((m) => ({ Component: m.AdminHelpArticleEditPage })),
          },
          {
            path: 'help-articles/:id',
            lazy: () => import('@/pages/admin/help-articles').then((m) => ({ Component: m.AdminHelpArticleEditPage })),
          },
          {
            path: 'penalties',
            lazy: () => import('@/pages/admin/penalties').then((m) => ({ Component: m.AdminPenaltiesPage })),
          },
          {
            path: 'penalties/:vendorId',
            lazy: () => import('@/pages/admin/penalty-shop').then((m) => ({ Component: m.AdminPenaltyShopPage })),
          },
          {
            path: 'order-cases',
            lazy: () => import('@/pages/admin/order-cases').then((m) => ({ Component: m.AdminOrderCasesPage })),
          },
          {
            path: 'order-cases/:id',
            lazy: () => import('@/pages/admin/order-case-detail').then((m) => ({ Component: m.AdminOrderCaseDetailPage })),
          },
          {
            path: 'stuck-deliveries',
            lazy: () => import('@/pages/admin/stuck-deliveries').then((m) => ({ Component: m.AdminStuckDeliveriesPage })),
          },
          {
            path: 'refunds',
            lazy: () => import('@/pages/admin/refunds').then((m) => ({ Component: m.AdminRefundsPage })),
          },
          {
            path: 'reviews',
            lazy: () => import('@/pages/admin/reviews').then((m) => ({ Component: m.AdminReviewsPage })),
          },
          {
            path: 'categories',
            lazy: () => import('@/pages/admin/categories').then((m) => ({ Component: m.AdminCategoriesPage })),
          },
          {
            path: 'display-categories',
            lazy: () => import('@/pages/admin/display-categories').then((m) => ({ Component: m.AdminDisplayCategoriesPage })),
          },
          {
            path: 'admins',
            lazy: () => import('@/pages/admin/admins').then((m) => ({ Component: m.AdminsPage })),
          },
        ],
      },
    ],
  },
  ] : []),
  ...(import.meta.env.DEV
    ? [{ path: '/dev/ui', lazy: () => import('@/pages/dev/ui-kit').then((m) => ({ Component: m.UiKitPage })) }]
    : []),
  // With subdomains, the old one-host addresses (bonbon.vn/merchant/orders, saved links, old emails) move to their own host.
  ...(SITE === 'public' && !PATH_MODE
    ? (['merchant', 'help', 'console', 'ops', 'developers'] as const).map((site) => ({ path: `/${site}/*`, element: <ToSubdomain site={site} /> }))
    : []),
  ...(SITE === 'public' && !PATH_MODE ? [{ path: '/focus/*', element: <ToSubdomain site="merchant" keepPrefix /> }] : []),
  {
    path: '*',
    lazy: () => import('@/pages/not-found').then((m) => ({ Component: m.NotFoundPage })),
  },
]

// every page sits under the small-screen gate: phones and tablets only reach the public pages
const router = createBrowserRouter([{ element: <SmallScreenGate />, children: routes }])

export function AppRouter() {
  return <RouterProvider router={router} />
}
