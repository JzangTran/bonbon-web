import { useQuery } from '@tanstack/react-query'
import { useConversations } from '@/entities/chat'
import { useCategoryCases } from '@/entities/dish-category-case'
import { useMerchantSummary } from '@/entities/merchant-directory'
import { useShopOrders } from '@/entities/order'
import { useAdminCases, useShopCases } from '@/entities/order-case'
import { usePenaltyAppeals } from '@/entities/penalty'
import { useRefunds } from '@/entities/refund'
import { useReports } from '@/entities/report'
import { useSellerReviews } from '@/entities/review'
import { useSession } from '@/entities/session'
import { useStuckDeliveries } from '@/entities/stuck-delivery'
import { useTicketInbox } from '@/entities/support-ticket'
import { api } from '@/shared/api'
import { consolePath, merchantPath } from '@/shared/config/sites'

/**
 * How much waits behind each menu row, shown at the right of the row as in a CRM sidebar: the same queues the pages open on
 * (pending shops, open cases, refunds to send...). Each count is one small request (a page of one row, its total), made only
 * when the person may open that page; the pages' own changes refresh it through the shared query keys.
 */
export function useAdminNavCounts(): Record<string, number | undefined> {
  const { session } = useSession()
  const can = (p: string) => !!session?.permissions.has(p)
  const shops = useMerchantSummary(can('merchant-approval:read'))
  const cases = useAdminCases('OPEN', 0, can('order-case:read'), 1)
  const refunds = useRefunds('OPEN', 0, can('refund:process'), 1)
  const stuck = useStuckDeliveries(can('admin-order:read'))
  const appeals = usePenaltyAppeals(0, can('shop-penalty:read'), 1)
  const reports = useReports('OPEN', undefined, 0, can('report:read'), 1)
  const tickets = useTicketInbox('OPEN', 0, can('ticket:read'), 1)
  const dishes = useCategoryCases('APPEALED', '', 0, can('dish:moderate'), 1)
  const contacts = useQuery({
    queryKey: ['admin', 'contact-requests', 'count'],
    enabled: can('ticket:read'),
    queryFn: async () => (await api.GET('/api/support/contact-requests', { params: { query: { status: 'OPEN', page: 0, size: 1 } } })).data?.total ?? 0,
  })
  const data = useQuery({
    queryKey: ['admin', 'data-requests', 'count'],
    enabled: can('data-request:handle'),
    queryFn: async () => (await api.GET('/api/data-requests', { params: { query: { status: 'OPEN', page: 0, size: 1 } } })).data?.total ?? 0,
  })
  return {
    [consolePath('/shop-review')]: shops.data?.pending,
    [consolePath('/order-cases')]: cases.data?.total,
    [consolePath('/refunds')]: refunds.data?.total,
    [consolePath('/stuck-deliveries')]: stuck.data?.length,
    [consolePath('/penalties')]: appeals.data?.total,
    [consolePath('/reports')]: reports.data?.total,
    [consolePath('/support-tickets')]: tickets.data?.total,
    [consolePath('/contact-requests')]: contacts.data,
    [consolePath('/data-requests')]: data.data,
    [consolePath('/category-moderation')]: dishes.data?.total,
  }
}

/** The seller's: new orders waiting to be taken, cases waiting for the shop's answer, unread chats, reviews without a reply. */
export function useSellerNavCounts(enabled: boolean): Record<string, number | undefined> {
  const { session } = useSession()
  const can = (p: string) => enabled && !!session?.permissions.has(p)
  // the same filter as the orders page, so both share one query and its refreshes
  const fresh = useShopOrders({ statuses: ['PLACED'], oldestFirst: true }, false, can('order:read'))
  const cases = useShopCases('AWAITING_SHOP', 0, 1, can('order:read'))
  const reviews = useSellerReviews(true, 0, 1, can('vendor:read'))
  const chats = useConversations(0, false, can('conversation:read'))
  return {
    [merchantPath('/orders')]: fresh.data?.total,
    [merchantPath('/order-cases')]: cases.data?.total,
    [merchantPath('/reviews')]: reviews.data?.total,
    [merchantPath('/chat')]: chats.data?.items?.filter((c) => c.unread).length,
  }
}
