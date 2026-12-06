import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { api, problemMessage, type components } from '@/shared/api'
import { t } from '@/shared/i18n'

/** The customer's own orders: list, one order, placing, cancelling, paying. */
export type OrderSummary = components['schemas']['OrderSummary']
export type OrderDetail = components['schemas']['OrderDetail']
export type OrderPayment = components['schemas']['OrderPayment']
export type OrderBankTransfer = components['schemas']['OrderBankTransfer']
export type PlaceOrderBody = components['schemas']['PlaceOrderRequest']
export type OrderStatus = NonNullable<OrderDetail['status']>

/** Every customer order query lives under this key, so one invalidation refreshes them all. */
export const MY_ORDERS_KEY = ['orders'] as const

/** Orders still moving: what the customer is waiting for. */
export const ACTIVE_STATUSES: OrderStatus[] = ['PENDING_PAYMENT', 'PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY']
export const PAST_STATUSES: OrderStatus[] = ['DELIVERED', 'REJECTED', 'CANCELLED', 'NOT_DELIVERED']

export const STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING_PAYMENT: t('Chờ thanh toán'),
  PLACED: t('Chờ quán xác nhận'),
  CONFIRMED: t('Quán đã nhận đơn'),
  PREPARING: t('Đang chuẩn bị'),
  OUT_FOR_DELIVERY: t('Đang giao'),
  DELIVERED: t('Đã giao'),
  REJECTED: t('Quán từ chối'),
  CANCELLED: t('Đã huỷ'),
  NOT_DELIVERED: t('Không giao được'),
}

/** The tint of a status: blue while it moves, green when delivered, red when it ended without food, amber while unpaid. */
export const STATUS_TONE: Record<OrderStatus, string> = {
  PENDING_PAYMENT: 'bg-warning-subtle text-warning-fg',
  PLACED: 'bg-info-subtle text-info-fg',
  CONFIRMED: 'bg-info-subtle text-info-fg',
  PREPARING: 'bg-info-subtle text-info-fg',
  OUT_FOR_DELIVERY: 'bg-info-subtle text-info-fg',
  DELIVERED: 'bg-success-subtle text-success-fg',
  REJECTED: 'bg-danger-subtle text-danger-fg',
  CANCELLED: 'bg-grey-100 text-text-secondary',
  NOT_DELIVERED: 'bg-danger-subtle text-danger-fg',
}

export const PAYMENT_LABEL: Record<string, string> = {
  COD: t('Tiền mặt khi nhận'),
  ONLINE: t('Ví MoMo'),
  BANK_TRANSFER: t('Chuyển khoản'),
}

/** The customer's own orders, newest first. */
export function useMyOrders(statuses: OrderStatus[], page = 0, size = 20, enabled = true) {
  return useQuery({
    queryKey: [...MY_ORDERS_KEY, 'list', statuses, page, size],
    enabled,
    placeholderData: keepPreviousData,
    refetchInterval: 15_000,
    queryFn: async () => {
      const { data, error } = await api.GET('/api/orders', { params: { query: { status: statuses, page, size } } })
      if (error || !data) throw error
      return data
    },
  })
}

export function useMyOrder(id: string) {
  return useQuery({
    queryKey: [...MY_ORDERS_KEY, 'detail', id],
    enabled: !!id,
    // while the customer pays in MoMo the order is checked every few seconds: nothing else tells us it arrived
    refetchInterval: (query) => {
      const order = query.state.data
      if (order?.status === 'PENDING_PAYMENT') return 3_000
      if (order?.refund?.mode === 'GATEWAY' && order.refund.status !== 'COMPLETED') return 5_000
      return order && PAST_STATUSES.includes(order.status!) ? false : 10_000
    },
    queryFn: async () => {
      const { data, error } = await api.GET('/api/orders/{id}', { params: { path: { id } } })
      if (error || !data) throw error
      return data
    },
  })
}

/** Cancel (free until the shop starts preparing; an unpaid order can be abandoned) or confirm received. */
export function useOrderAction(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (kind: 'cancel' | 'received') => {
      const path = { params: { path: { id } } }
      const result: { data?: OrderDetail; error?: unknown } =
        kind === 'cancel' ? await api.POST('/api/orders/{id}/cancel', path) : await api.POST('/api/orders/{id}/received', path)
      if (result.error || !result.data) throw result.error
      return result.data
    },
    onSuccess: (data) => {
      queryClient.setQueryData([...MY_ORDERS_KEY, 'detail', id], data)
      void queryClient.invalidateQueries({ queryKey: [...MY_ORDERS_KEY, 'list'] })
    },
    onError: (error) => {
      toast.error(problemMessage(error))
      // the shop may have moved it first: show what it really is now
      void queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY })
    },
  })
}

/** A key that stays the same across retries of one checkout, so a double click or a lost answer never makes two orders. */
export function newIdempotencyKey(): string {
  const random = () => Math.random().toString(36).slice(2, 10)
  return `${Date.now().toString(36)}-${random()}-${random()}`
}

/** Places an order, paid at the door, by bank transfer or with MoMo; the answer is the order as the server priced it. */
export function usePlaceOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: PlaceOrderBody; idempotencyKey: string }) => {
      const { data, error } = await api.POST('/api/orders', { body, params: { header: { 'Idempotency-Key': idempotencyKey } } })
      if (error || !data) throw error
      return data
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY }),
  })
}

/** The amounts MoMo's payment API accepts; outside them the customer pays at the door instead. */
export const canPayOnline = (total: number) => total >= 1_000 && total <= 50_000_000

/** Opens MoMo's payment page in a new tab (QR on a computer, the MoMo app on a phone); only the order status says it arrived. */
export function openMomo(payment: OrderPayment | undefined) {
  const url = payment?.payUrl ?? payment?.deeplink
  if (url) window.open(url, '_blank', 'noopener')
}

/** A fresh MoMo attempt for an order that is still unpaid; the answer is the order with the new payment link. */
export function useRetryPayment(orderId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await api.POST('/api/orders/{id}/pay', { params: { path: { id: orderId } } })
      if (error || !data) throw error
      return data
    },
    onSuccess: (data) => {
      queryClient.setQueryData([...MY_ORDERS_KEY, 'detail', orderId], data)
      void queryClient.invalidateQueries({ queryKey: [...MY_ORDERS_KEY, 'list'] })
    },
    onError: (error) => {
      toast.error(problemMessage(error))
      void queryClient.invalidateQueries({ queryKey: MY_ORDERS_KEY })
    },
  })
}

/** The shop's account, the amount, the message and the VietQR code of a bank transfer order; checked until the shop marks it received. */
export function useBankTransfer(orderId: string, enabled: boolean) {
  return useQuery({
    queryKey: [...MY_ORDERS_KEY, 'bank-transfer', orderId],
    enabled,
    refetchInterval: (query) => (query.state.data?.received ? false : 10_000),
    queryFn: async () => {
      const { data, error } = await api.GET('/api/orders/{id}/bank-transfer', { params: { path: { id: orderId } } })
      if (error || !data) throw error
      return data
    },
  })
}
