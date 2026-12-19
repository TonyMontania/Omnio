import { locale, t, tk } from '../i18n'
import type { GachaMaterial, GachaMaterialGroup } from '../types/gacha'
import { assetSrc } from '../types'

const GROUPS: GachaMaterialGroup[] = ['ascension', 'level', 'skills', 'mastery']

const CURRENCY = new Set(['mora', 'credit', 'shell credit', 'denny', 't-creds', 'lmd'])

/** Currency first, then the game's own inventory order when it has one, else the rarest first. */
export function sortMaterials(list: GachaMaterial[]): GachaMaterial[] {
  const rank = (m: GachaMaterial) => (CURRENCY.has(m.name.toLowerCase()) ? 0 : 1)
  return list
    .map((m, i) => ({ m, i }))
    .sort((a, b) => rank(a.m) - rank(b.m)
      || (a.m.order ?? Infinity) - (b.m.order ?? Infinity) || 0
      || (b.m.rarity ?? 0) - (a.m.rarity ?? 0)
      || a.i - b.i)
    .map((x) => x.m)
}

const SKILLS_LABEL: Record<string, string> = {
  genshin: tk('Talents'), hsr: tk('Traces'), arknights: tk('Skills and masteries'), endfield: tk('Skills and talents'), wuwa: tk('Skills and forte'),
}
const ASCENSION_LABEL: Record<string, string> = { arknights: tk('Elite promotion'), endfield: tk('Elite promotion'), zzz: tk('Promotion') }

function groupLabel(group: GachaMaterialGroup, preset?: string): string {
  if (group === 'level') return t('Level up')
  if (group === 'mastery') return t('Masteries')
  if (group === 'skills' && preset === 'arknights') return t('Skill levels')
  if (group === 'skills') return t(SKILLS_LABEL[preset ?? ''] ?? tk('Skills'))
  return t(ASCENSION_LABEL[preset ?? ''] ?? tk('Ascension'))
}

function Items({ list }: { list: GachaMaterial[] }) {
  return (
    <ul className="gacha-materials">
      {sortMaterials(list).map((m) => (
        <li key={m.name} className={m.rarity ? `tier-${Math.min(6, m.rarity)}` : undefined}>
          <span className="gacha-skill-icon">{m.icon ? <img src={assetSrc(m.icon)} alt="" loading="lazy" /> : <b>{m.name.slice(0, 1)}</b>}</span>
          <span className="gacha-material-name">{m.name}</span>
          <strong>{m.count.toLocaleString(locale())}</strong>
        </li>
      ))}
    </ul>
  )
}

export default function MaterialList({ list, preset }: { list: GachaMaterial[]; preset?: string }) {
  const grouped = list.some((m) => m.group)
  return (
    <div className="gacha-material-groups">
      {grouped
        ? GROUPS.map((g) => {
          const items = list.filter((m) => (m.group ?? 'ascension') === g)
          if (!items.length) return null
          return (
            <section key={g} className="gacha-material-group">
              <h4>{groupLabel(g, preset)}</h4>
              <Items list={items} />
            </section>
          )
        })
        : <Items list={list} />}
      <p className="hint gacha-materials-note">{t('All levels added up, from the first to the last.')}</p>
    </div>
  )
}
