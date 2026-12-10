// Metron metadata for Western Comics: search a series, then bring its
// details, the first issue's cover and its writers and artists. Uses the
// user's free Metron account from Settings → Integrations.

import type { Item } from './types'
import { FetcherModal, type FetcherResult } from './components/FetcherModal'
import { assetBasename, downloadImageAsset } from './utils/files'
import { firstIssues, getIssue, getSeries, metronReady, searchSeries, seriesPatch, type MetronAuth, type MetronSeriesHit } from './utils/metron'
import { t } from './i18n'

interface Props {
  auth: MetronAuth
  initialQuery: string
  onApply: (patch: Partial<Item>, coverPath?: string, bannerPath?: string) => void
  onClose: () => void
}

const message = (e: unknown) => String(e instanceof Error ? e.message : e)

export default function MetronFetcher({ auth, initialQuery, onApply, onClose }: Props) {
  const search = async (query: string): Promise<FetcherResult<MetronSeriesHit>> => {
    try {
      const r = await searchSeries(auth, query)
      return { ok: true, data: r.results ?? [] }
    } catch (e) {
      return { ok: false, error: message(e) }
    }
  }

  const apply = async (hit: MetronSeriesHit) => {
    const series = await getSeries(auth, hit.id)
    const issues = await firstIssues(auth, hit.id)
    const first = issues.results?.[0]
    const detail = first ? await getIssue(auth, first.id).catch(() => undefined) : undefined
    const image = detail?.image ?? first?.image
    const coverPath = image
      ? await downloadImageAsset(image, 'comics_west', 'cover', assetBasename(series.name ?? hit.series, 'cover')) as string | null
      : null
    onApply(seriesPatch(series, detail), coverPath || undefined, undefined)
    onClose()
  }

  return (
    <FetcherModal<MetronSeriesHit>
      title={t('Metron · Western Comics')}
      disabled={!metronReady(auth)}
      disabledMessage={<>{t('Add your Metron username and password in Settings → Integrations first. Accounts are free at')}{' '}<code>metron.cloud</code>.</>}
      hint={<>{t('Applying fills title, description, cover, start year, issues, status, genres, writers, artists and the publisher, and links the series so its weekly releases show up. Rating, reading status and notes are left alone.')}</>}
      placeholder={t('Search series, e.g. \'saga\' or \'daredevil\'…')}
      initialQuery={initialQuery}
      onSearch={search}
      onApply={apply}
      onClose={onClose}
      renderHit={(hit) => ({
        key: hit.id,
        title: hit.series || t('(untitled)'),
        sub: [hit.issue_count ? t('{n} issues', { n: hit.issue_count }) : null].filter(Boolean).join(' · '),
      })}
    />
  )
}
