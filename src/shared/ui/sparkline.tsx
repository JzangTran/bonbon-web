import { cn } from '@/shared/lib/utils'
import { intlLocale, t } from '@/shared/i18n'

/**
 * A small trend line for a table cell, as in a CRM view: the values as a thin grey line with a dot on the latest, no axes. It is
 * a picture only; the numbers it stands for are in its label.
 */
export function Sparkline({ values, className, label }: { values: number[]; className?: string; label?: string }) {
  const w = 56
  const h = 18
  const max = Math.max(...values, 1)
  const step = values.length > 1 ? w / (values.length - 1) : 0
  const points = values.map((v, i) => [i * step, h - 2 - (v / max) * (h - 4)] as const)
  const last = points.at(-1)
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label ?? values.join(', ')} className={cn('shrink-0 overflow-visible text-text-tertiary', className)}>
      <polyline points={points.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" strokeLinecap="round" />
      {last ? <circle cx={last[0]} cy={last[1]} r={1.75} className="fill-ink" /> : null}
    </svg>
  )
}

/**
 * The change of the latest half of a series against the half before, as "+20%" in green, "−16,7%" in red or "0%" in grey;
 * "Mới" in blue when the earlier half was empty and the latest is not, and a dash when both are empty.
 */
export function TrendChange({ values }: { values: number[] }) {
  const half = Math.floor(values.length / 2)
  const before = values.slice(0, half).reduce((a, b) => a + b, 0)
  const now = values.slice(half).reduce((a, b) => a + b, 0)
  if (before === 0 && now === 0) return <span className="text-text-tertiary">—</span>
  if (before === 0) return <span className="text-info-fg">{t('Mới')}</span>
  const pct = ((now - before) / before) * 100
  const text = `${pct > 0 ? '+' : pct < 0 ? '−' : ''}${Math.abs(pct).toLocaleString(intlLocale, { maximumFractionDigits: 1 })}%`
  return <span className={cn('tabular-nums', pct > 0 ? 'text-success-fg' : pct < 0 ? 'text-destructive' : 'text-text-tertiary')}>{text}</span>
}
