// The Settings page: the section list on the side and the open section.
// On phones the list and each section are separate screens; the top
// bar's back arrow returns to the list.

import { Fragment, type ReactNode } from 'react'
import { t } from '../i18n'
import { ChevronIcon } from '../icons'
import { SETTINGS_SECTIONS, type SettingsTab } from './sections'

export default function SettingsPage({ tab, onTab, sectionOpen, isMobile, children }: { tab: SettingsTab; onTab: (id: SettingsTab) => void; sectionOpen: boolean; isMobile: boolean; children: ReactNode }) {
  return (
    <div className="settings-layout" data-mobile-view={sectionOpen ? 'section' : 'list'}>
      <aside className="settings-sidebar">
        {SETTINGS_SECTIONS.filter((s) => !(isMobile && s.id === 'shortcuts')).map((s, i, list) => (
          <Fragment key={s.id}>
            {(i === 0 || list[i - 1].group !== s.group) && <div className="settings-nav-group-label">{t(s.group)}</div>}
            <button className={tab === s.id ? 'settings-nav-btn active' : 'settings-nav-btn'} onClick={() => onTab(s.id)}>
              <span className="settings-nav-icon">{s.icon}</span>{t(s.label)}
              <span className="settings-nav-chevron"><ChevronIcon open={false} /></span>
            </button>
          </Fragment>
        ))}
      </aside>
      <div className="settings-main">
        <div className="settings-form">
          {children}
        </div>
      </div>
    </div>
  )
}
