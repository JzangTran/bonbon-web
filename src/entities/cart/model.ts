import { createContext, useContext } from 'react'

/** The shop a cart belongs to, with what checkout needs to show the fee and the minimum before asking the server. */
export type CartShop = {
  id: string
  name: string
  deliveryFee: number
  freeDeliveryThreshold?: number | null
  minOrderValue?: number | null
}

export type CartOption = { id: string; group: string; name: string; priceDelta: number }

/** `basePrice` is only for display: the server prices every line again when the order is placed. */
export type CartLine = {
  key: string
  menuItemId: string
  name: string
  basePrice: number
  options: CartOption[]
  quantity: number
  note?: string
}

/** The voucher chosen for this shop's cart; the rule mirrors the server's, which has the last word when the order is placed. */
export type CartVoucher = {
  vendorId: string
  code: string
  discountType: string
  discountValue: number
  maxDiscount?: number | null
  minOrderValue?: number | null
}

export type CartState = { shop: CartShop | null; lines: CartLine[]; voucher?: CartVoucher | null }

export const EMPTY: CartState = { shop: null, lines: [] }
export const STORAGE_KEY = 'bonbon.web.cart'
export const MAX_LINE_QUANTITY = 99

/** Two lines are the same line only if dish, sorted option set and note are the same (as in the phone app). */
export function lineKey(menuItemId: string, optionIds: string[], note: string | undefined): string {
  return `${menuItemId}|${[...optionIds].sort().join(',')}|${(note ?? '').trim()}`
}

export const unitPrice = (line: CartLine) => line.basePrice + line.options.reduce((sum, o) => sum + o.priceDelta, 0)
export const lineTotal = (line: CartLine) => unitPrice(line) * line.quantity

export function discountOf(voucher: CartVoucher, itemsTotal: number): number {
  const off = voucher.discountType === 'PERCENT' ? Math.floor((itemsTotal * voucher.discountValue) / 100) : voucher.discountValue
  return Math.min(typeof voucher.maxDiscount === 'number' ? Math.min(off, voucher.maxDiscount) : off, itemsTotal)
}

export function cartTotals(cart: CartState) {
  const itemsTotal = cart.lines.reduce((sum, l) => sum + lineTotal(l), 0)
  const shop = cart.shop
  const voucher = cart.voucher && cart.voucher.vendorId === shop?.id ? cart.voucher : null
  const voucherMinimum = typeof voucher?.minOrderValue === 'number' && itemsTotal < voucher.minOrderValue ? voucher.minOrderValue : null
  const discount = voucher && voucherMinimum === null ? discountOf(voucher, itemsTotal) : 0
  // the API sends null for a missing threshold or minimum, so test for a number rather than for undefined
  const threshold = shop?.freeDeliveryThreshold
  const deliveryFee = !shop ? 0 : typeof threshold === 'number' && itemsTotal - discount >= threshold ? 0 : shop.deliveryFee
  const count = cart.lines.reduce((sum, l) => sum + l.quantity, 0)
  const belowMinimum = typeof shop?.minOrderValue === 'number' && itemsTotal < shop.minOrderValue
  return { itemsTotal, discount, voucherCode: discount > 0 ? voucher?.code : undefined, voucherMinimum, deliveryFee, grandTotal: itemsTotal - discount + deliveryFee, count, belowMinimum }
}

export type CartApi = CartState & {
  totals: ReturnType<typeof cartTotals>
  /** Adds a line; 'other-shop' means the cart holds another shop's dishes and nothing was changed. */
  add: (shop: CartShop, line: Omit<CartLine, 'key'>) => 'added' | 'other-shop'
  /** Empties the cart first, then adds: "start a new cart" after the customer agreed. */
  replaceWith: (shop: CartShop, line: Omit<CartLine, 'key'>) => void
  /** Replaces the whole cart with these lines of one shop (order again, undo). */
  replaceAll: (shop: CartShop, lines: Omit<CartLine, 'key'>[]) => void
  setQuantity: (key: string, quantity: number) => void
  setVoucher: (voucher: CartVoucher | null) => void
  clear: () => void
}

export const CartContext = createContext<CartApi | null>(null)

export function addTo(state: CartState, shop: CartShop, line: Omit<CartLine, 'key'>): CartState {
  const key = lineKey(line.menuItemId, line.options.map((o) => o.id), line.note)
  const existing = state.lines.find((l) => l.key === key)
  const lines = existing
    ? state.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_LINE_QUANTITY, l.quantity + line.quantity) } : l))
    : [...state.lines, { ...line, key }]
  return { ...state, shop, lines }
}

export function readSaved(): CartState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const v = raw ? (JSON.parse(raw) as CartState) : null
    return v && Array.isArray(v.lines) ? v : EMPTY
  } catch {
    return EMPTY
  }
}

export function useCart(): CartApi {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
