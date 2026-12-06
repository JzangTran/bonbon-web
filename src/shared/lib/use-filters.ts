import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'

/**
 * The filters of a list, kept in the address bar so a filtered list survives a reload and can be sent to a colleague.
 * Every value is a string; an empty string means "not filtered" and is left out of the URL. `onChange` runs after every change,
 * for the list to go back to its first page.
 */
export function useFilters<K extends string>(keys: readonly K[], onChange?: () => void) {
  const [params, setParams] = useSearchParams()
  const values = useMemo(() => Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>, [params, keys])

  const setMany = useCallback(
    (patch: Partial<Record<K, string>>) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch) as [K, string | undefined][]) {
            if (v) next.set(k, v)
            else next.delete(k)
          }
          return next
        },
        { replace: true },
      )
      onChange?.()
    },
    [setParams, onChange],
  )

  const set = useCallback((key: K, value: string) => setMany({ [key]: value } as Partial<Record<K, string>>), [setMany])
  const reset = useCallback(() => setMany(Object.fromEntries(keys.map((k) => [k, ''])) as Partial<Record<K, string>>), [setMany, keys])
  const active = keys.filter((k) => values[k] !== '').length

  return { values, set, setMany, reset, active }
}

export type Filters<K extends string> = ReturnType<typeof useFilters<K>>

/** A filter value for a query: undefined when not set. */
export const text = (v: string) => (v === '' ? undefined : v)
export const num = (v: string) => (v === '' || Number.isNaN(Number(v)) ? undefined : Number(v))
export const bool = (v: string) => (v === 'true' ? true : v === 'false' ? false : undefined)
