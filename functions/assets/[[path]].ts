// Cloudflare Pages Function for /assets/*. Pages answers a file it does not have with index.html (the app's fallback for its
// routes), and the /assets/* rule in _headers marks it cacheable for a year: a browser that asked for a chunk while a deploy was
// still spreading kept that HTML as the chunk and broke the page until its cache was cleared. A missing asset is a 404 that is
// never stored, so the app's stale-build reload (shared/lib/stale-build.ts) picks up the new build instead.
interface Context {
  request: Request
  env: { ASSETS: { fetch: (request: Request | URL | string) => Promise<Response> } }
}

export const onRequestGet = async ({ request, env }: Context): Promise<Response> => {
  const response = await env.ASSETS.fetch(request)
  if (response.ok && (response.headers.get('content-type') ?? '').includes('text/html')) {
    return new Response('Not found', { status: 404, headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain; charset=utf-8' } })
  }
  return response
}
