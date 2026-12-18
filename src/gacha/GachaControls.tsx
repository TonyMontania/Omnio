import type { ReactNode, RefObject } from 'react'
import { usePopover } from '../hooks/usePopover'
import { CheckIcon, MoreIcon } from '../icons'
import { t } from '../i18n'
import { filterCount, GACHA_FIELDS, NO_FILTERS, type GachaField, type RosterFilters } from './fields'
import { ROSTER_SORTS, type RosterSort } from './roster'

const touchOnly = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches

interface MenuItem { label: string; icon?: ReactNode; onClick: () => void; danger?: boolean }

interface Props {
  search: string
  onSearch: (v: string) => void
  searchRef?: RefObject<HTMLInputElement>
  placeholder: string
  filters?: {
    value: RosterFilters
    onChange: (f: RosterFilters) => void
    rarities: { value: number; label: string }[]
    elements: string[]
    classes: string[]
  }
  sort?: { value: RosterSort; onChange: (s: RosterSort) => void; label: (s: RosterSort) => string }
  hidden: Set<GachaField>
  onToggleField: (f: GachaField) => void
  fieldsFor: 'card' | 'hero'
  menu: MenuItem[]
  addLabel: string
  onAdd: () => void
}

const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])

export default function GachaControls(p: Props) {
  const filters = usePopover()
  const view = usePopover()
  const more = usePopover()
  const f = p.filters
  const active = f ? filterCount(f.value) : 0
  const fields = GACHA_FIELDS.filter((x) => x[p.fieldsFor])

  return (
    <div className="ctl">
      <label className="search-box">
        <span aria-hidden>⌕</span>
        <input ref={p.searchRef} value={p.search} onChange={(e) => p.onSearch(e.target.value)} placeholder={touchOnly ? t('Search') : t('Search (Ctrl+F)')} aria-label={p.placeholder} />
        {p.search && <button type="button" aria-label={t('Clear search')} onClick={() => p.onSearch('')}>×</button>}
      </label>

      {f && (
        <div className="ctl-filters">
          <div className="filters-wrap" ref={filters.ref}>
            <button type="button" className={active > 0 ? 'filters-btn active' : 'filters-btn'} onClick={() => filters.setOpen((o) => !o)}>
              {t('Filters{value}', { value: active > 0 ? ` ${t('({activeCount})', { activeCount: active })}` : '' })}
            </button>
            {filters.open && (
              <div className="filters-menu">
                <div className="filters-section">
                  <span className="filters-label">{t('Show')}</span>
                  <div className="dropdown-pills">
                    {([['all', t('All')], ['owned', t('Owned')], ['missing', t('Not owned')]] as const).map(([k, label]) => (
                      <button key={k} type="button" className={f.value.show === k ? 'pill active' : 'pill'} onClick={() => f.onChange({ ...f.value, show: k })}>{label}</button>
                    ))}
                  </div>
                </div>
                <div className="filters-section">
                  <span className="filters-label">{t('Rarity')}</span>
                  <div className="dropdown-pills">
                    {f.rarities.map((r) => (
                      <button key={r.value} type="button" className={f.value.rarities.includes(r.value) ? 'pill active' : 'pill'} onClick={() => f.onChange({ ...f.value, rarities: toggle(f.value.rarities, r.value) })}>{r.label}</button>
                    ))}
                  </div>
                </div>
                {f.elements.length > 0 && (
                  <div className="filters-section">
                    <span className="filters-label">{t('Element')}</span>
                    <div className="dropdown-pills">
                      {f.elements.map((v) => <button key={v} type="button" className={f.value.elements.includes(v) ? 'pill active' : 'pill'} onClick={() => f.onChange({ ...f.value, elements: toggle(f.value.elements, v) })}>{v}</button>)}
                    </div>
                  </div>
                )}
                {f.classes.length > 0 && (
                  <div className="filters-section">
                    <span className="filters-label">{t('Class')}</span>
                    <div className="dropdown-pills">
                      {f.classes.map((v) => <button key={v} type="button" className={f.value.classes.includes(v) ? 'pill active' : 'pill'} onClick={() => f.onChange({ ...f.value, classes: toggle(f.value.classes, v) })}>{v}</button>)}
                    </div>
                  </div>
                )}
                {active > 0 && <button type="button" className="clear-filters" onClick={() => f.onChange(NO_FILTERS)}>{t('Clear filters')}</button>}
              </div>
            )}
          </div>
        </div>
      )}

      <div className="pop-wrap" ref={view.ref}>
        <button type="button" className={`icon-btn${view.open ? ' on' : ''}`} aria-label={t('View options')} aria-expanded={view.open} title={p.sort ? t('Sort and what to show') : t('What to show')} onClick={() => view.setOpen((v) => !v)}>⚙</button>
        {view.open && (
          <div className="pop" role="dialog" aria-label={t('View options')}>
            {p.sort && (
              <>
                <div className="pop-label">{t('Sort by')}</div>
                <div className="pop-list">
                  {ROSTER_SORTS.map((s) => <button type="button" key={s} className={p.sort!.value === s ? 'on' : ''} onClick={() => p.sort!.onChange(s)}>{p.sort!.label(s)}</button>)}
                </div>
              </>
            )}
            <div className="pop-label">{p.fieldsFor === 'card' ? t('Show on the cards') : t('Show at the top')}</div>
            <div className="pop-list">
              {fields.map((x) => (
                <button type="button" key={x.id} className={p.hidden.has(x.id) ? '' : 'on'} aria-pressed={!p.hidden.has(x.id)} onClick={() => p.onToggleField(x.id)}>
                  <span className="pop-icon" aria-hidden>{p.hidden.has(x.id) ? null : <CheckIcon size={13} />}</span>{t(x.label)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="pop-wrap" ref={more.ref}>
        <button type="button" className={`icon-btn${more.open ? ' on' : ''}`} aria-label={t('More')} aria-expanded={more.open} onClick={() => more.setOpen((v) => !v)}><MoreIcon /></button>
        {more.open && (
          <div className="pop" role="menu" aria-label={t('More')}>
            <div className="pop-list">
              {p.menu.map((m) => (
                <button type="button" role="menuitem" key={m.label} className={m.danger ? 'danger' : ''} onClick={() => { more.setOpen(false); m.onClick() }}>
                  <span className="pop-icon" aria-hidden>{m.icon}</span>{m.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <button type="button" className="add-btn" onClick={p.onAdd}>{p.addLabel}</button>
    </div>
  )
}
