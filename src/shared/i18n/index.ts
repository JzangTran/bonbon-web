// The whole app is in Vietnamese: the Vietnamese text in the code is shown as written. `t` only fills in `{name}` placeholders.

/** The BCP 47 tag for Intl formatters and the document language. */
export const locale = 'vi'
export const intlLocale = 'vi-VN'
if (typeof document !== 'undefined') document.documentElement.lang = locale

/** Fills `{name}` placeholders in a Vietnamese source string from `vars`. */
export function t(vi: string, vars?: Record<string, unknown>): string {
  return vars ? vi.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : vi
}
