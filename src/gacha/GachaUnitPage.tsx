// A roster entry's own page, in place of the roster: a header with its
// art, duplicate level and copies, then a tab for each part. Summary has
// the game's attributes (element, class, faction…), the birthday, every
// time you pulled it and the banners that featured it; then skills (and
// talents, where the game keeps them apart), what each duplicate level
// unlocks (marked up to the level you have), ascension materials, its
// stories and, for characters, the gallery of its art, outfits and
// animations from the game's wiki (loaded when opened). Tab names follow the game (Talents, Traces, Forte; Potential,
// Eidolons…). Data comes from the game's files (unitInfo.ts) and is kept
// with the entry, its images saved locally. Skills that level have a
// level control within the game's range, and games that raise stars with
// shards show the star level and the shards toward the next one.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { GachaGame, GachaInfoEntry, GachaModule, GachaUnit, GachaUnitInfo } from '../types/gacha'
import type { RosterEntry } from './roster'
import { dupeLevel, dupeScaleOf, dupeText, kindLabel, kindsLabel, rarityClass, rarityLabel, shardsToTop, starState, unitKey } from './roster'
import { skillCap, skillKey, skillLevel, skillRangeOf } from './levels'
import { presetOf } from './presets'
import { hasUnitInfo } from './unitInfo'
import { hasGallery } from './gallery'
import GachaGallery from './GachaGallery'
import { bannersOf } from './calendar'
import { topsOf } from './stats'
import { ArrowLeftIcon, PencilIcon, StarIcon, SyncIcon } from '../icons'
import { assetSrc } from '../types'
import { locale, plural, t } from '../i18n'
import { shortDate } from '../utils/datePrefs'

interface Props {
  game: GachaGame
  entry: RosterEntry
  loading: boolean
  error?: string
  onLoad: () => void
  onToggleWanted: () => void
  onEdit: () => void
  onBack: () => void
  /** Sets how far a module is upgraded: 0 for not had, 1 to 3. */
  onModuleLevel: (id: string, level: number) => void
  /** Sets a skill's level. */
  onSkillLevel: (skill: GachaInfoEntry, level: number) => void
  /** Saves star level or shards. */
  onUnitPatch: (patch: Partial<GachaUnit>) => void
}

type Tab = 'summary' | 'skills' | 'talents' | 'dupes' | 'modules' | 'materials' | 'lore' | 'gallery'

const birthdayLabel = (mmdd: string) => {
  const [m, d] = mmdd.split('-').map(Number)
  return new Date(2000, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' })
}
const day = (ms?: number) => (ms ? new Date(ms).toLocaleDateString(locale(), { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const isTalent = (s: GachaInfoEntry) => /talent/i.test(s.kind ?? '')

/**
 * Each module: its type icon, name and code, whether you have it and to
 * what level, and what every level adds (stats, trait or talent).
 */
function ModuleList({ list, owned, onLevel }: { list: GachaModule[]; owned: Record<string, number>; onLevel: (id: string, level: number) => void }) {
  const had = list.filter((m) => (owned[m.id] ?? 0) > 0).length
  return (
    <div className="gacha-modules">
      <p className="hint">{t('You have {had} of {total}. Mark how far each is upgraded.', { had, total: list.length })}</p>
      <ul className="gacha-skill-list">
        {list.map((m) => {
          const level = owned[m.id] ?? 0
          return (
            <li key={m.id} className={level > 0 ? 'gacha-skill gacha-module unlocked' : 'gacha-skill gacha-module locked'}>
              <span className="gacha-skill-icon">{m.icon ? <img src={assetSrc(m.icon)} alt="" loading="lazy" /> : <b>{m.type.slice(-1)}</b>}</span>
              <div className="gacha-module-body">
                <div className="gacha-module-head">
                  <div>
                    <small>{m.type}{level > 0 ? ` · ${t('Level {n}', { n: level })}` : ` · ${t('Not had')}`}</small>
                    <strong>{m.name}</strong>
                  </div>
                  <div className="gacha-module-levels" role="group" aria-label={t('Level reached')}>
                    {[0, 1, 2, 3].map((n) => (
                      <button key={n} type="button" className={n === level ? 'pill active' : 'pill'} aria-pressed={n === level} onClick={() => onLevel(m.id, n)} title={n === 0 ? t('Not had') : t('Level {n}', { n })}>
                        {n === 0 ? '–' : n}
                      </button>
                    ))}
                  </div>
                </div>
                {m.art && <img className="gacha-module-art" src={assetSrc(m.art)} alt="" loading="lazy" />}
                <ol className="gacha-module-steps">
                  {m.levels.map((l) => (
                    <li key={l.level} className={l.level <= level ? 'reached' : ''}>
                      <b>{t('Level {n}', { n: l.level })}</b>
                      {l.stats.length > 0 && <span className="gacha-module-stats">{l.stats.map((s) => `${t(s.label)} ${s.value}`).join(' · ')}</span>}
                      {l.changes.map((c, i) => <p key={i}>{c}</p>)}
                    </li>
                  ))}
                </ol>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** − level + for one skill, within its range. */
function LevelStepper({ level, min, max, label, onChange }: { level: number; min: number; max: number; label: string; onChange: (n: number) => void }) {
  return (
    <span className={level >= max ? 'gacha-skill-level maxed' : 'gacha-skill-level'} role="group" aria-label={label}>
      <button type="button" className="icon-btn" disabled={level <= min} onClick={() => onChange(level - 1)} aria-label={t('One level less')} title={t('One level less')}>−</button>
      <span title={t('Level {n} of {max}', { n: level, max })}>{t('Lv. {n}', { n: level })}</span>
      <button type="button" className="icon-btn" disabled={level >= max} onClick={() => onChange(level + 1)} aria-label={t('One level more')} title={t('One level more')}>+</button>
    </span>
  )
}

interface Levels { game: GachaGame; unit?: GachaUnit; onLevel: (skill: GachaInfoEntry, level: number) => void }

function SkillList({ list, levels }: { list: GachaInfoEntry[]; levels?: Levels }) {
  const range = levels ? skillRangeOf(levels.game) : null
  // Where a whole kind shares one level, the control sits on its first skill.
  const seen = new Set<string>()
  return (
    <ul className="gacha-skill-list">
      {list.map((s, i) => {
        const cap = levels && range ? skillCap(levels.game, s) : null
        const key = levels ? skillKey(levels.game, s) : ''
        const first = !seen.has(key)
        seen.add(key)
        return (
        <li key={i} className="gacha-skill">
          {s.icon && <span className="gacha-skill-icon"><img src={assetSrc(s.icon)} alt="" loading="lazy" /></span>}
          <div>
            <div className="gacha-skill-head">
              {s.kind && <small>{t(s.kind)}</small>}
              {levels && range && cap != null && first && (
                <LevelStepper level={skillLevel(levels.game, levels.unit, s)} min={range.min} max={cap} label={t('Level of {name}', { name: s.name })} onChange={(n) => levels.onLevel(s, n)} />
              )}
            </div>
            <strong>{s.name}</strong>
            {s.description && <p>{s.description}</p>}
          </div>
        </li>
        )
      })}
    </ul>
  )
}

export default function GachaUnitPage({ game, entry, loading, error, onLoad, onToggleWanted, onEdit, onBack, onModuleLevel, onSkillLevel, onUnitPatch }: Props) {
  const top = useRef<HTMLDivElement>(null)
  useEffect(() => { top.current?.scrollIntoView({ block: 'start' }) }, [entry.key])

  const info: GachaUnitInfo | undefined = entry.unit?.info
  const preset = presetOf(game)
  const lv = dupeLevel(game, entry)
  const st = entry.copies > 0 ? starState(game, entry) : null
  const scale = dupeScaleOf(game)[entry.kind]
  const current = entry.copies > 0 ? Math.min(entry.copies - 1 + scale.from, scale.max) : -1
  const weapon = entry.kind !== 'character'
  const dupeTitle = weapon
    ? (preset?.id === 'endfield' ? 'Potential' : preset?.id === 'hsr' ? 'Superimpositions' : preset?.id === 'zzz' ? 'Phases' : 'Refinements')
    : preset?.dupeTitle ?? 'Duplicates'
  const canLoad = hasUnitInfo(game.preset, entry.kind)
  // Talents get their own tab where the game keeps them apart (Arknights, Endfield).
  const apart = !weapon && !!preset?.tabs.talents
  const skills = info ? info.skills.filter((s) => !apart || !isTalent(s)) : []
  const talents = info && apart ? info.skills.filter(isTalent) : []

  const tabs: { id: Tab; label: string; n?: number }[] = [
    { id: 'summary', label: t('Summary') },
    ...(info ? [
      { id: 'skills' as Tab, label: t(weapon ? 'Effect' : preset?.tabs.skills ?? 'Skills'), n: skills.length },
      { id: 'talents' as Tab, label: t(preset?.tabs.talents ?? 'Talents'), n: talents.length },
      { id: 'dupes' as Tab, label: t(dupeTitle), n: info.dupes.length },
      { id: 'modules' as Tab, label: t('Modules'), n: info.modules?.length ?? 0 },
      { id: 'materials' as Tab, label: t('Materials'), n: info.materials?.length ?? 0 },
      { id: 'lore' as Tab, label: t(weapon ? 'Story' : preset?.tabs.story ?? 'Story'), n: info.lore.length },
    ].filter((x) => x.n > 0) : []),
    // No count: the gallery loads when the tab opens.
    ...(hasGallery(game, entry.kind) ? [{ id: 'gallery' as Tab, label: t('Gallery') }] : []),
  ]
  const [tab, setTab] = useState<Tab>('summary')
  const active = tabs.some((x) => x.id === tab) ? tab : 'summary'
  const [openLore, setOpenLore] = useState(0)

  // The art the data brought is the bigger one; the roster portrait is the fallback.
  const art = info?.portrait ? assetSrc(info.portrait) : entry.unit?.portrait ? assetSrc(entry.unit.portrait) : undefined
  const avatar = entry.unit?.portrait ? assetSrc(entry.unit.portrait) : art
  const wanted = !!entry.unit?.wanted

  // Every time it came out, with the pity for top pulls.
  const pulls = useMemo(() => {
    const pity = new Map(topsOf(game).map((x) => [x.pull.id, x.at]))
    const banners = new Map(game.banners.map((b) => [b.id, b]))
    return game.pulls
      .filter((p) => p.rarity > 0 && p.name && unitKey(p.name) === entry.key)
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((p) => ({ pull: p, at: pity.get(p.id), banner: banners.get(p.bannerId) }))
  }, [game, entry.key])
  const now = Date.now()
  const featured = bannersOf(game.events, entry.name)
  const past = featured.filter((e) => (e.startAt ?? 0) <= now)
  const next = featured.filter((e) => (e.startAt ?? 0) > now).at(-1)

  return (
    <div className={`gacha-unit-page ${rarityClass(game, entry.rarity)}`} ref={top}>
      <div className="gacha-unit-page-bar">
        <button type="button" className="ghost-btn compact" onClick={onBack}><ArrowLeftIcon size={14} />{kindsLabel(entry.kind, game)}</button>
        <span className="gacha-unit-spacer" />
        <button type="button" className={wanted ? 'icon-btn gacha-wanted on' : 'icon-btn gacha-wanted'} onClick={onToggleWanted} aria-pressed={wanted} title={wanted ? t('Wanted: on the planner and calendar') : t('Mark as wanted')} aria-label={t('Wanted')}><StarIcon size={15} /></button>
        <button type="button" className="icon-btn" onClick={onEdit} title={t('Edit')} aria-label={t('Edit')}><PencilIcon size={14} /></button>
        {info && <button type="button" className="secondary-btn compact" disabled={loading} onClick={onLoad}><SyncIcon size={13} />{loading ? t('Loading…') : t('Update')}</button>}
      </div>

      <header className="gacha-unit-hero">
        {art && <img className="gacha-unit-hero-bg" src={art} alt="" aria-hidden />}
        <span className="gacha-unit-avatar big" aria-hidden>
          {avatar ? <img src={avatar} alt="" /> : entry.name.slice(0, 2).toUpperCase()}
        </span>
        <div className="gacha-unit-hero-text">
          <h2>{entry.name}</h2>
          <div className="gacha-unit-hero-line">
            <span className="gacha-unit-stars">{rarityLabel(game, entry.rarity)}</span>
            <span>{kindLabel(entry.kind, game)}</span>
            {entry.unit?.level != null && <span>{t('Lv. {n}', { n: entry.unit.level })}</span>}
            {lv.label && <span className={lv.maxed ? 'gacha-unit-level maxed' : 'gacha-unit-level'}>{lv.label}</span>}
            <span className="gacha-unit-copies-n">{plural(entry.copies, '{n} copy', '{n} copies')}</span>
          </div>
          {info?.attributes.some((a) => a.kind === 'element' || a.kind === 'class') && (
            <div className="gacha-unit-hero-tags">
              {info.attributes.filter((a) => a.kind === 'element' || a.kind === 'class').map((a) => <span key={a.label} className={`gacha-attr-tag ${a.kind}`}>{a.value}</span>)}
            </div>
          )}
        </div>
      </header>

      <nav className="gacha-hero-tabs gacha-unit-tabs" role="tablist" aria-label={entry.name}>
        {tabs.map((x) => (
          <button key={x.id} type="button" role="tab" aria-selected={active === x.id} className={active === x.id ? 'on' : ''} onClick={() => setTab(x.id)}>
            {x.label}{x.n != null && <span className="seg-count">{x.n}</span>}
          </button>
        ))}
      </nav>

      <div className="gacha-unit-page-body">
        {active === 'summary' && (
          <div className="gacha-unit-summary">
            {info?.intro && <p className="gacha-unit-intro">{info.intro}</p>}
            {!info && (
              <div className="gacha-unit-empty">
                {!canLoad
                  ? <p className="hint">{t('No game data source for this kind of entry yet.')}</p>
                  : (
                    <>
                      <p className="hint">{weapon
                        ? t('Load the type, passive, what each refinement gives and the story from the game\'s data.')
                        : t('Load the element, class, skills, {dupes} and story from the game\'s data.', { dupes: t(dupeTitle) })}</p>
                      <button type="button" className="primary-btn" disabled={loading} onClick={onLoad}>{loading ? t('Loading…') : t('Load game data')}</button>
                    </>
                  )}
                {error && <p className="gacha-import-error">{error}</p>}
              </div>
            )}
            {info && (info.attributes.length > 0 || info.birthday) && (
              <section className="gacha-card">
                <h3 className="gacha-card-title">{t('Profile')}</h3>
                <dl className="gacha-unit-attrs">
                  {info.attributes.map((a) => (
                    <div key={a.label + a.value} className={`gacha-attr ${a.kind}`}>
                      <dt>{t(a.label)}</dt>
                      <dd>{a.value}</dd>
                    </div>
                  ))}
                  {info.birthday && (
                    <div className="gacha-attr">
                      <dt>{t('Birthday')}</dt>
                      <dd>{birthdayLabel(info.birthday)}</dd>
                    </div>
                  )}
                </dl>
              </section>
            )}
            {st && (
              <section className="gacha-card">
                <h3 className="gacha-card-title">{t('Stars')}</h3>
                <div className="gacha-stars-row">
                  <div className="gacha-stars-pick" role="radiogroup" aria-label={t('Stars')}>
                    {/* Stars below the rarity come with the character and can't be taken off. */}
                    {Array.from({ length: st.max }, (_, i) => i + 1).map((n) => (
                      <button key={n} type="button" role="radio" aria-checked={n === st.stars} disabled={n < st.from} className={n <= st.stars ? 'on' : ''} onClick={() => onUnitPatch({ stars: n > st.from ? n : undefined })} title={`${n}★`}>
                        <StarIcon size={16} />
                      </button>
                    ))}
                  </div>
                  <label className="gacha-shards">
                    {t(st.shard)}
                    <input type="number" min={0} value={st.shards} onChange={(e) => onUnitPatch({ shards: Math.max(0, Math.floor(Number(e.target.value)) || 0) || undefined })} />
                  </label>
                </div>
                {st.need ? (
                  <>
                    <div className="gacha-shard-bar" aria-hidden><span style={{ width: `${Math.min(100, (st.shards / st.need) * 100)}%` }} /></div>
                    <p className="hint">{st.shards >= st.need
                      ? t('Enough {shard} for {n}★.', { shard: t(st.shard), n: st.stars + 1 })
                      : t('{left} more {shard} for {n}★; {total} to reach {max}★.', { left: st.need - st.shards, shard: t(st.shard), n: st.stars + 1, total: shardsToTop(game, st), max: st.max })}</p>
                  </>
                ) : <p className="hint">{t('At the top: {n}★.', { n: st.max })}</p>}
              </section>
            )}
            <section className="gacha-card">
              <h3 className="gacha-card-title">{t('Your copies')}</h3>
              <p className="gacha-unit-mine">
                {plural(entry.copies, '{n} copy', '{n} copies')}
                {lv.label && ` · ${lv.label}`}
                {entry.firstDate && ` · ${t('First on {date}', { date: shortDate(new Date(entry.firstDate + 'T00:00')) })}`}
              </p>
              {entry.unit?.notes && <p className="gacha-unit-notes">{entry.unit.notes}</p>}
              {pulls.length > 0 ? (
                <ul className="gacha-unit-pulls">
                  {pulls.map(({ pull, at, banner }) => (
                    <li key={pull.id}>
                      <span className="gacha-log-date">{shortDate(new Date(pull.date + 'T00:00'))}</span>
                      <span>{banner ? t(banner.name) : ''}</span>
                      {at != null && <span className="gacha-pity-tag" title={t('Pity')}>{at}</span>}
                      {pull.lostFiftyFifty && <span className="gacha-top-fifty lost">{t('Lost')}</span>}
                      {pull.note && <small className="gacha-top-note">{pull.note}</small>}
                    </li>
                  ))}
                </ul>
              ) : <p className="hint">{t('No pulls of it in the log yet.')}</p>}
            </section>
            {(past.length > 0 || next) && (
              <section className="gacha-card">
                <h3 className="gacha-card-title">{t('Banners')}</h3>
                <p className="gacha-unit-reruns">
                  {past.length > 0 && <span>{plural(past.length, 'Featured on {n} banner in the calendar', 'Featured on {n} banners in the calendar')} · {t('last from {date}', { date: day(past[0].startAt) })}</span>}
                  {next && <span className="next">{t('Next: {date}', { date: day(next.startAt) })}</span>}
                </p>
              </section>
            )}
          </div>
        )}

        {active === 'skills' && <SkillList list={skills} levels={!weapon && entry.copies > 0 ? { game, unit: entry.unit, onLevel: onSkillLevel } : undefined} />}
        {active === 'talents' && <SkillList list={talents} />}

        {active === 'dupes' && info && (
          <ul className="gacha-skill-list">
            {info.dupes.map((d) => {
              const unlocked = d.level <= current
              return (
                <li key={d.level} className={unlocked ? 'gacha-skill unlocked' : 'gacha-skill locked'}>
                  <span className="gacha-skill-icon">{d.icon ? <img src={assetSrc(d.icon)} alt="" loading="lazy" /> : <b>{dupeText(game, entry.kind, d.level)}</b>}</span>
                  <div>
                    <small>{dupeText(game, entry.kind, d.level)}{unlocked ? ` · ${t('Unlocked')}` : ''}</small>
                    <strong>{d.name}</strong>
                    {d.description && <p>{d.description}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        )}

        {active === 'modules' && info?.modules && <ModuleList list={info.modules} owned={entry.unit?.modules ?? {}} onLevel={onModuleLevel} />}

        {active === 'materials' && info?.materials && (
          <ul className="gacha-materials">
            {info.materials.map((m) => (
              <li key={m.name}>
                <span className="gacha-skill-icon">{m.icon ? <img src={assetSrc(m.icon)} alt="" loading="lazy" /> : <b>{m.name.slice(0, 1)}</b>}</span>
                <span className="gacha-material-name">{m.name}</span>
                <strong>{m.count.toLocaleString(locale())}</strong>
              </li>
            ))}
            <li className="hint gacha-materials-note">{t('All levels added up, from the first to the last.')}</li>
          </ul>
        )}

        {active === 'gallery' && <GachaGallery game={game} name={entry.name} id={entry.unit?.sourceId} />}

        {active === 'lore' && info && (
          <div className="gacha-lore">
            {info.lore.map((l, i) => (
              <section key={i} className={openLore === i ? 'open' : ''}>
                <button type="button" className="gacha-lore-head" aria-expanded={openLore === i} onClick={() => setOpenLore(openLore === i ? -1 : i)}>{l.title ? t(l.title) : t('Story')}</button>
                {openLore === i && <p>{l.text}</p>}
              </section>
            ))}
          </div>
        )}
      </div>

      {info && (
        <p className="hint gacha-unit-source">
          {t('From {source}, {date}', { source: info.source, date: shortDate(new Date(info.fetchedAt)) })}
          {error && <span className="gacha-import-error"> · {error}</span>}
        </p>
      )}
    </div>
  )
}
