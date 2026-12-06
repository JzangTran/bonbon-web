import { cn } from '@/shared/lib/utils'
import lockup from '@/shared/assets/brand/bonbon-lockup.webp'
import mark from '@/shared/assets/brand/bonbon-mark.webp'

/**
 * The bonbon logo as a line: the shiba bun in its box and the wordmark side by side. The logo has its own white outline, so the
 * same picture works on light and dark ground; `tone` is kept for older call sites.
 */
export function Lockup({ className }: { tone?: 'color' | 'white'; className?: string }) {
  return <img src={lockup} alt="bonbon" className={cn('h-9 w-auto', className)} />
}

/** The bonbon face alone, for small places (the sign-in pages, favicons). */
export function Mark({ className }: { className?: string }) {
  return <img src={mark} alt="" aria-hidden="true" className={cn('h-9 w-auto', className)} />
}
