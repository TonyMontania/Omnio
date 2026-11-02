import { HomeIcon, PlusIcon, SearchIcon, StackIcon } from '../icons'
import { t } from '../i18n'

interface Props {
  homeActive: boolean
  onHome: () => void
  onLibraries: () => void
  onSearch: () => void
  onAdd: () => void
}

// Bottom bar of the phone layout: Home, Libraries (every library and
// section, which the sidebar lists on wider screens), search and quick add.
export default function MobileNav({ homeActive, onHome, onLibraries, onSearch, onAdd }: Props) {
  return (
    <nav className="mobile-nav" aria-label={t('Navigation')}>
      <button type="button" className={homeActive ? 'on' : ''} onClick={onHome}>
        <HomeIcon /><span>{t('Home')}</span>
      </button>
      <button type="button" className={homeActive ? '' : 'on'} onClick={onLibraries}>
        <StackIcon /><span>{t('Libraries')}</span>
      </button>
      <button type="button" onClick={onSearch}>
        <SearchIcon /><span>{t('Search')}</span>
      </button>
      <button type="button" className="mobile-nav-add" onClick={onAdd}>
        <PlusIcon /><span>{t('Add')}</span>
      </button>
    </nav>
  )
}
