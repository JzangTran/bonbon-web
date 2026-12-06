import { createContext } from 'react'

/**
 * What a dense list table (shared/ui/list-page DenseTable) tells its rows: whether they carry the leading select-and-number
 * cell, and the selection. Plain tables have no provider, so their rows stay as they are.
 */
export type DenseTableContext = {
  rowHead: boolean
  register: (id: string, row: HTMLTableRowElement) => void
  unregister: (id: string) => void
  selected: ReadonlySet<string>
  toggle: (id: string) => void
  toggleAll: () => void
  all: 'none' | 'some' | 'all'
}
export const DenseContext = createContext<DenseTableContext | null>(null)

/** Which part of the table a row is in, so a header row gets the select-all box and a body row its own. */
export const SectionContext = createContext<'head' | 'body' | 'foot' | null>(null)
