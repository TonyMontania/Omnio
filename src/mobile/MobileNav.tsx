import { HomeIcon, MenuIcon, PlusIcon, SearchIcon } from '../icons'
import { t } from '../i18n'

interface Props {
  homeActive: boolean
  menuOpen: boolean
  onHome: () => void
  onMenu: () => void
  onSearch: () => void
  onAdd: () => void
}

// Bottom bar of the phone layout: Home, the menu (libraries and every
// other section), search and quick add — what the sidebar holds on wider
// screens, within thumb reach.
export default function MobileNav({ homeActive, menuOpen, onHome, onMenu, onSearch, onAdd }: Props) {
  return (
    <nav className="mobile-nav" aria-label={t('Navigation')}>
      <button type="button" className={homeActive && !menuOpen ? 'on' : ''} onClick={onHome}>
        <HomeIcon /><span>{t('Home')}</span>
      </button>
      <button type="button" className={menuOpen ? 'on' : ''} aria-expanded={menuOpen} onClick={onMenu}>
        <MenuIcon /><span>{t('Libraries')}</span>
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
