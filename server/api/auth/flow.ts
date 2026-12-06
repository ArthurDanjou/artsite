import { createError, getCookie, getQuery, readBody, setCookie } from 'h3'

type CookieMap = Record<string, string>

function serializeCookies(cookies: CookieMap): string {
  return Object.entries(cookies)
    .map(([name, value]) => `${name}=${value}`)
    .join('; ')
}

function storeSetCookies(headers: Headers, cookies: CookieMap) {
  const values = headers.getSetCookie?.() ?? []
  const combined = headers.get('set-cookie')
  if (!values.length && combined) values.push(combined)

  for (const value of values) {
    const pair = value.split(';')[0]
    const separator = pair.indexOf('=')
    if (separator < 1) continue
    cookies[pair.slice(0, separator).trim()] = pair.slice(separator + 1).trim()
  }
}

/**
 * Proxy for authentik's Flow Executor API.
 *
 * The browser talks to the same origin, the Worker keeps authentik's cookies
 * in a single HttpOnly cookie and forwards the CSRF header authentik expects.
 * `query` must stay identical for the whole flow: it carries the OAuth2
 * parameters when the flow was started by an external application.
 */
export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event)
  const authentik = config.public.authentik
  const base = (authentik.url || 'https://auth.arthurdanjou.fr').replace(/\/$/, '')
  const queryParams = getQuery(event)
  const body = event.method === 'POST' ? await readBody(event) : {}

  const slug = String(body.slug || queryParams.slug || authentik.flowSlug || 'default-authentication-flow')
  const query = String(body.query || queryParams.query || '')

  const { component, ...fields } = body
  let payload = component ? { component, ...fields } : undefined

  const rawCookie = getCookie(event, 'ak_flow')
  let cookies: CookieMap = {}
  if (rawCookie) {
    try {
      cookies = JSON.parse(rawCookie) as CookieMap
    } catch {
      cookies = {}
    }
  }

  let url: URL | null = new URL(
    `${base}/api/v3/flows/executor/${encodeURIComponent(slug)}/?query=${encodeURIComponent(query)}`,
  )
  let result: unknown = null

  // The executor answers with 302s between stages; keep them inside the
  // Worker so each one can contribute its Set-Cookie headers.
  for (let step = 0; step < 10 && url; step += 1) {
    const headers: Record<string, string> = { accept: 'application/json' }
    if (Object.keys(cookies).length) headers.cookie = serializeCookies(cookies)
    if (cookies.authentik_csrf) headers['x-authentik-csrf'] = cookies.authentik_csrf
    if (payload) headers['content-type'] = 'application/json'

    const response = await fetch(url.toString(), {
      method: payload ? 'POST' : 'GET',
      headers,
      body: payload ? JSON.stringify(payload) : undefined,
      redirect: 'manual',
    })

    storeSetCookies(response.headers, cookies)
    payload = undefined

    const location = response.headers.get('location')
    if (response.status >= 300 && response.status < 400 && location) {
      url = new URL(location, url)
      continue
    }

    const text = await response.text()
    if (!response.ok) {
      throw createError({ statusCode: response.status, statusMessage: text.slice(0, 500) })
    }
    result = text ? JSON.parse(text) : {}
    url = null
  }

  setCookie(event, 'ak_flow', JSON.stringify(cookies), {
    httpOnly: true,
    secure: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60,
  })

  return result
})
