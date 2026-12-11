// Video of a run: any http(s) link, labelled by the site it is on.

const SITES: [RegExp, string][] = [
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)twitch\.tv$/, 'Twitch'],
  [/(^|\.)(nicovideo\.jp|nico\.ms)$/, 'Niconico'],
  [/(^|\.)bilibili\.com$|(^|\.)b23\.tv$/, 'Bilibili'],
]

/** The link cleaned up, or undefined when it isn't a web address. */
export function cleanVideoUrl(raw: string): string | undefined {
  const s = raw.trim()
  if (!s) return undefined
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(s) ? s : `https://${s}`)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined
  } catch {
    return undefined
  }
}

export function videoSite(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, '')
    return SITES.find(([re]) => re.test(host))?.[1] ?? host
  } catch {
    return url
  }
}
