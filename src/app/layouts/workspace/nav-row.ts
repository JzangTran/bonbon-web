import { cn } from '@/shared/lib/utils'

/** A row of the sidebar, as in a CRM sidebar: icon, label, an optional count at the right; the current one on a light grey tile. */
export const navRowClass = (current: boolean) =>
  cn(
    'flex h-8 w-full items-center gap-2.5 rounded-md px-2 text-ui outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
    current ? 'bg-grey-200/70 font-medium text-ink' : 'text-text-secondary hover:bg-grey-100 hover:text-ink',
  )

