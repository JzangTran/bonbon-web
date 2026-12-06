import { useEffect, useState } from 'react'
import { LoaderCircleIcon, MapPinIcon, SearchIcon } from 'lucide-react'
import { useSuggestions } from '@/entities/geo'
import { t } from '@/shared/i18n'
import { Input } from '@/shared/ui/input'

export type Suggestion = { placeId: string; name: string; detail: string }

/** A box to type an address in, with the suggestions under it (three characters or more, after a short pause). */
export function PlaceSearch({ onPick, autoFocus, placeholder }: { onPick: (s: Suggestion) => void; autoFocus?: boolean; placeholder?: string }) {
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  useEffect(() => {
    const timer = window.setTimeout(() => setQuery(text.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [text])
  const suggestions = useSuggestions(query)
  const items = (suggestions.data ?? []) as { placeId?: string; mainText?: string; secondaryText?: string; description?: string }[]
  return (
    <div className="flex flex-col gap-2">
      <div className="relative">
        <SearchIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-tertiary" />
        <Input
          autoFocus={autoFocus}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder ?? t('Tìm tên toà nhà, đường, phường…')}
          aria-label={t('Tìm địa chỉ')}
          className="h-10 pl-9"
        />
        {suggestions.isFetching ? <LoaderCircleIcon aria-hidden="true" className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-text-tertiary" /> : null}
      </div>
      {query.length >= 3 && items.length ? (
        <ul className="flex flex-col divide-y divide-grey-100 rounded-md border border-grey-200">
          {items.map((s) => (
            <li key={s.placeId}>
              <button
                type="button"
                onClick={() => onPick({ placeId: s.placeId!, name: s.mainText ?? s.description ?? '', detail: s.description ?? [s.mainText, s.secondaryText].filter(Boolean).join(', ') })}
                className="flex w-full items-start gap-2.5 px-3 py-2.5 text-left outline-none hover:bg-grey-50 focus-visible:bg-grey-50"
              >
                <MapPinIcon className="mt-0.5 size-4 shrink-0 text-text-tertiary" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block truncate text-ui text-ink">{s.mainText ?? s.description}</span>
                  {s.secondaryText ? <span className="block truncate text-caption text-text-tertiary">{s.secondaryText}</span> : null}
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : query.length >= 3 && suggestions.isSuccess ? (
        <p className="text-caption text-text-tertiary">{t('Không tìm thấy địa chỉ này. Thử gõ tên đường hoặc toà nhà.')}</p>
      ) : null}
    </div>
  )
}
