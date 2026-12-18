import { locale, t, tk } from '../i18n'
import type { GachaMaterial, GachaMaterialGroup } from '../types/gacha'
import { assetSrc } from '../types'

const GROUPS: GachaMaterialGroup[] = ['ascension', 'level', 'skills']

const SKILLS_LABEL: Record<string, string> = {
  genshin: tk('Talents'), hsr: tk('Traces'), arknights: tk('Skills and masteries'), endfield: tk('Skills and talents'), wuwa: tk('Skills and forte'),
}
const ASCENSION_LABEL: Record<string, string> = { arknights: tk('Elite promotion'), endfield: tk('Elite promotion'), zzz: tk('Promotion') }

function groupLabel(group: GachaMaterialGroup, preset?: string): string {
  if (group === 'level') return t('Level up')
  if (group === 'skills') return t(SKILLS_LABEL[preset ?? ''] ?? tk('Skills'))
  return t(ASCENSION_LABEL[preset ?? ''] ?? tk('Ascension'))
}

function Items({ list }: { list: GachaMaterial[] }) {
  return (
    <ul className="gacha-materials">
      {list.map((m) => (
        <li key={m.name}>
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
