import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { CartContext, EMPTY, STORAGE_KEY, addTo, readSaved, type CartApi, type CartLine, type CartShop, type CartState, type CartVoucher, MAX_LINE_QUANTITY, cartTotals } from './model'
/** The cart lives in this browser: one shop per cart, kept across visits and shared by the open tabs. */
export function CartProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<CartState>(readSaved)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  }, [state])
  // another tab changed the cart: follow it
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(readSaved())
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = useCallback(
    (shop: CartShop, line: Omit<CartLine, 'key'>) => {
      if (state.shop && state.shop.id !== shop.id && state.lines.length > 0) return 'other-shop' as const
      setState((current) => addTo(current, shop, line))
      return 'added' as const
    },
    [state.shop, state.lines.length],
  )
  const replaceWith = useCallback((shop: CartShop, line: Omit<CartLine, 'key'>) => setState(addTo(EMPTY, shop, line)), [])
  const replaceAll = useCallback((shop: CartShop, lines: Omit<CartLine, 'key'>[]) => setState(lines.reduce((acc, l) => addTo(acc, shop, l), EMPTY)), [])
  const setQuantity = useCallback((key: string, quantity: number) => {
    setState((current) => {
      const lines = quantity <= 0 ? current.lines.filter((l) => l.key !== key) : current.lines.map((l) => (l.key === key ? { ...l, quantity: Math.min(MAX_LINE_QUANTITY, quantity) } : l))
      return lines.length === 0 ? EMPTY : { ...current, lines }
    })
  }, [])
  const setVoucher = useCallback((voucher: CartVoucher | null) => setState((current) => ({ ...current, voucher })), [])
  const clear = useCallback(() => setState(EMPTY), [])

  const value = useMemo<CartApi>(
    () => ({ ...state, totals: cartTotals(state), add, replaceWith, replaceAll, setQuantity, setVoucher, clear }),
    [state, add, replaceWith, replaceAll, setQuantity, setVoucher, clear],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}
