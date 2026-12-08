import { createContext, useContext, useSyncExternalStore } from 'react'

/** Counts how many pages currently supply their own right-panel content; the shell shows the default feed when it is zero. */
export class PanelStore {
  private count = 0
  private listeners = new Set<() => void>()
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  getSnapshot = () => this.count
  add = () => {
    this.count++
    this.listeners.forEach((l) => l())
    return () => {
      this.count--
      this.listeners.forEach((l) => l())
    }
  }
}

export type SlotsContext = {
  panelHost: HTMLElement | null
  setPanelHost: (node: HTMLElement | null) => void
  tabsHost: HTMLElement | null
  setTabsHost: (node: HTMLElement | null) => void
  /** the left of the shell's top bar: a list page puts its title, count and hint there instead of the page name */
  titleHost: HTMLElement | null
  setTitleHost: (node: HTMLElement | null) => void
  /** the right of the shell's top bar, before the workspace's own controls: the page's main actions */
  actionsHost: HTMLElement | null
  setActionsHost: (node: HTMLElement | null) => void
  /** over the content block: a record opened from a list, beside it or over all of it (DetailPane) */
  paneHost: HTMLElement | null
  setPaneHost: (node: HTMLElement | null) => void
  store: PanelStore
}
export const Context = createContext<SlotsContext | null>(null)

/** The slots, or null outside the workspace shell (pages then render their tabs inline). */
export function useSlots() {
  return useContext(Context)
}

/** For the shell: the elements the pages' tabs and panel content are rendered into, and whether any page supplied panel content. */
export function useSlotHosts() {
  const ctx = useContext(Context)
  if (!ctx) throw new Error('WorkspaceSlotsProvider is missing')
  const custom = useSyncExternalStore(ctx.store.subscribe, ctx.store.getSnapshot) > 0
  return { setPanelHost: ctx.setPanelHost, setTabsHost: ctx.setTabsHost, setTitleHost: ctx.setTitleHost, setActionsHost: ctx.setActionsHost, setPaneHost: ctx.setPaneHost, titleHost: ctx.titleHost, custom }
}
