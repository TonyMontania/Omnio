// Turns the technical error a metadata source gives back ("HTTP 401
// Unauthorized (api.igdb.com): …", "Timed out waiting for …") into three
// plain sentences in the app's language: what happened, why, and what to
// do. The original text stays available as the details.

import { t } from '../i18n'

export type FetchErrorKind =
  | 'offline' | 'timeout' | 'key' | 'blocked' | 'not-found' | 'rate-limit'
  | 'server' | 'unexpected' | 'needs-key' | 'needs-account' | 'desktop' | 'no-steam' | 'other'

export interface ExplainedError {
  kind: FetchErrorKind
  title: string
  why: string
  fix: string
  /** The original text, for the details line and bug reports. */
  detail: string
}

/** The HTTP status in texts like "HTTP 503 Service Unavailable (host)". */
function statusOf(raw: string): number | null {
  const m = raw.match(/\b(?:HTTP|status)\s*:?\s*(\d{3})\b/i)
  return m ? Number(m[1]) : null
}

export function classifyFetchError(raw: string): FetchErrorKind {
  const s = raw.trim()
  const lower = s.toLowerCase()
  if (lower === 'no-steam') return 'no-steam'
  if (lower === 'missing-account' || lower.includes('no account')) return 'needs-account'
  if (lower === 'invalid-key') return 'key'
  if (/^missing api key|no api key|api key (is )?(not set|required)|missing (token|credentials)/i.test(s)) return 'needs-key'
  if (lower.includes('desktop app')) return 'desktop'
  const status = statusOf(s)
  if (status === 401) return 'key'
  if (status === 403) return /key|token|auth|credential|client/i.test(s) ? 'key' : 'blocked'
  if (status === 404 || status === 410) return 'not-found'
  if (status === 429 || /rate.?limit|too many requests/i.test(s)) return 'rate-limit'
  if (status !== null && status >= 500) return 'server'
  if (/timed out|timeout/i.test(s)) return 'timeout'
  if (/couldn't connect|could not connect|failed to fetch|network|dns|connection (refused|reset)|request to .* failed|offline/i.test(s)) return 'offline'
  if (/bad json|unexpected token|invalid json|expected value|parse/i.test(s)) return 'unexpected'
  return 'other'
}

export function explainFetchError(error: unknown, source: string): ExplainedError {
  const detail = (error instanceof Error ? error.message : String(error ?? '')).trim()
  const kind = classifyFetchError(detail)
  const name = source || t('the source')
  const base = { kind, detail }
  switch (kind) {
    case 'offline':
      return { ...base, title: t("Couldn't reach {source}", { source: name }), why: t('Omnio got no answer: there may be no internet connection, or {source} may be down.', { source: name }), fix: t('Check your connection and try again in a few minutes.') }
    case 'timeout':
      return { ...base, title: t('{source} took too long to answer', { source: name }), why: t('The service is slow or overloaded right now.'), fix: t('Try again in a moment.') }
    case 'key':
      return { ...base, title: t('{source} rejected your key', { source: name }), why: t('The key or token saved in Settings → Integrations is wrong, has expired, or lacks access.'), fix: t('Check it in Settings → Integrations, or make a new one on the {source} site.', { source: name }) }
    case 'blocked':
      return { ...base, title: t('{source} refused the request', { source: name }), why: t('The service sometimes blocks requests, for example when many come from the same network.'), fix: t('Wait a while and try again.') }
    case 'not-found':
      return { ...base, title: t("{source} doesn't have it", { source: name }), why: t('The entry was removed, or the ID or link used to find it is wrong.'), fix: t('Search by title instead, or check the link.') }
    case 'rate-limit':
      return { ...base, title: t('Too many requests to {source}', { source: name }), why: t('{source} limits how often apps can ask it for data.', { source: name }), fix: t('Wait a minute and try again.') }
    case 'server':
      return { ...base, title: t('{source} is having problems', { source: name }), why: t('The error is on their side, not in Omnio.'), fix: t('Try again later.') }
    case 'unexpected':
      return { ...base, title: t('{source} answered something unexpected', { source: name }), why: t('It may have changed how it works, or sent an error page instead of data.'), fix: t('Try again later. If it keeps happening, report it on GitHub with the details below.') }
    case 'needs-key':
      return { ...base, title: t('{source} needs a key', { source: name }), why: t('This source only answers apps that use your own free key.'), fix: t('Add it in Settings → Integrations.') }
    case 'needs-account':
      return { ...base, title: t('{source} needs your account', { source: name }), why: t('This reads your own data, so it needs your account details.'), fix: t('Add your account in Settings → Integrations.') }
    case 'desktop':
      return { ...base, title: t('Only in the desktop app'), why: t('This lookup reaches services the browser version cannot.'), fix: t('Open Omnio on your computer to use it.') }
    case 'no-steam':
      return { ...base, title: t("Steam wasn't found on this computer."), why: t('Omnio looks for Steam where it installs by default.'), fix: t('Open Steam once on this computer, then try again.') }
    default:
      return { ...base, title: t('Something went wrong with {source}', { source: name }), why: detail ? t('The service gave a reason Omnio does not recognise; it is in the details below.') : t('The service gave no reason.'), fix: t('Try again. If it keeps happening, report it on GitHub with the details below.') }
  }
}
