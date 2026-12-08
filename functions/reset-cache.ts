// Cloudflare Pages Function: clears this site's HTTP cache in the browser and goes back to the page. Used by the app when a chunk
// keeps failing after a reload (shared/lib/stale-build.ts): the browser holds a bad copy that a reload does not replace. Only the
// cache is cleared, so the person stays signed in.
interface Context {
  request: Request
}

export const onRequestGet = ({ request }: Context): Response => {
  const url = new URL(request.url)
  const to = url.searchParams.get('to') ?? '/'
  // only a path on this site, never another host
  const target = to.startsWith('/') && !to.startsWith('//') ? to : '/'
  // a page that moves on by itself rather than a redirect: browsers apply Clear-Site-Data surely on a page they finished loading
  const href = target.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  const body = `<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${href}"><title>bonbon</title><a href="${href}">Tiếp tục</a>`
  return new Response(body, {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Clear-Site-Data': '"cache"', 'Cache-Control': 'no-store' },
  })
}
