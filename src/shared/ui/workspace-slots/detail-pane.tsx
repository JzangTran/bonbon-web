import { ExternalLinkIcon, Maximize2Icon, Minimize2Icon, XIcon } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router'
import { t } from '@/shared/i18n'
import { cn } from '@/shared/lib/utils'
import { useSlots } from './context'

export type PaneMode = 'drawer' | 'full'

type Props = {
  /** where it sits: a short trail such as "Cửa hàng / Quán A" */
  title: ReactNode
  mode: PaneMode
  onModeChange: (mode: PaneMode) => void
  onClose: () => void
  /** the record's own page, for a link to share or a new tab */
  pageHref?: string
  children: ReactNode
}

const iconButton =
  'flex size-8 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-grey-100 hover:text-ink focus-visible:ring-2 focus-visible:ring-ring'

/**
 * A record opened from a list without leaving it: beside the list (drawer, the list stays usable) or over the whole content block
 * (full), switched from its top bar; Esc or the cross goes back to the list as it was. Outside the workspace shell it renders inline.
 */
export function DetailPane({ title, mode, onModeChange, onClose, pageHref, children }: Props) {
  const slots = useSlots()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('[role="dialog"]')) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const pane = (
    <section
      aria-label={typeof title === 'string' ? title : t('Chi tiết')}
      className={cn(
        'absolute inset-y-0 right-0 z-40 flex flex-col bg-background',
        mode === 'full' ? 'left-0' : 'w-full border-l border-grey-200 shadow-float md:w-[min(46rem,64%)]',
      )}
    >
      <header className="flex h-12 shrink-0 items-center gap-2 border-b border-grey-200 px-4">
        <div className="min-w-0 flex-1 truncate text-ui text-muted-foreground">{title}</div>
        <button
          type="button"
          className={iconButton}
          aria-label={mode === 'full' ? t('Thu về bên cạnh') : t('Mở toàn màn hình')}
          title={mode === 'full' ? t('Thu về bên cạnh') : t('Mở toàn màn hình')}
          onClick={() => onModeChange(mode === 'full' ? 'drawer' : 'full')}
        >
          {mode === 'full' ? <Minimize2Icon className="size-4" aria-hidden="true" /> : <Maximize2Icon className="size-4" aria-hidden="true" />}
        </button>
        {pageHref ? (
          <Link to={pageHref} className={iconButton} aria-label={t('Mở trang riêng')} title={t('Mở trang riêng')}>
            <ExternalLinkIcon className="size-4" aria-hidden="true" />
          </Link>
        ) : null}
        <button type="button" className={iconButton} aria-label={t('Đóng')} title={t('Đóng (Esc)')} onClick={onClose}>
          <XIcon className="size-4" aria-hidden="true" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">{children}</div>
    </section>
  )

  if (!slots) return pane
  return slots.paneHost ? createPortal(pane, slots.paneHost) : null
}
