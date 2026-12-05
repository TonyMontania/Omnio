import { useState, type Dispatch, type SetStateAction } from 'react'
import { type Settings } from '../app/settings'
import { t } from '../i18n'
import { SettingsGroup, SettingsRow, YesNo } from './SettingsLayout'

interface Props {
  settings: Settings
  setSettings: Dispatch<SetStateAction<Settings>>
}

const EXAMPLE = `/* Rounder covers */
.item-card img { border-radius: 14px; }`

export default function CustomCssSettings({ settings, setSettings }: Props) {
  const saved = settings.customCss ?? ''
  const [draft, setDraft] = useState(saved)
  const on = settings.customCssEnabled !== false
  const changed = draft !== saved

  return (
    <SettingsGroup
      title={t('Custom CSS')}
      description={t('Your own style rules, applied on top of the theme. Classes can change between versions, so a rule may need a touch-up after an update.')}
    >
      <SettingsRow
        label={t('Use my CSS')}
        hint={t('If something ends up hidden or broken, Ctrl+Shift+U turns your CSS off or on from anywhere.')}
        control={<YesNo value={on} onChange={(v) => setSettings((s) => ({ ...s, customCssEnabled: v }))} />}
      >
        <textarea
          className="custom-css-input"
          aria-label={t('Custom CSS')}
          spellCheck={false}
          rows={10}
          placeholder={EXAMPLE}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            // Tab indents instead of leaving the box.
            if (e.key !== 'Tab' || e.shiftKey) return
            e.preventDefault()
            const el = e.currentTarget
            const { selectionStart: a, selectionEnd: b } = el
            setDraft(draft.slice(0, a) + '  ' + draft.slice(b))
            requestAnimationFrame(() => { el.selectionStart = el.selectionEnd = a + 2 })
          }}
        />
        <div className="settings-actions" style={{ marginTop: 10 }}>
          <button type="button" className="primary-btn" disabled={!changed} onClick={() => setSettings((s) => ({ ...s, customCss: draft, customCssEnabled: true }))}>{t('Apply')}</button>
          {changed && <button type="button" className="ghost-btn" onClick={() => setDraft(saved)}>{t('Undo changes')}</button>}
        </div>
      </SettingsRow>
    </SettingsGroup>
  )
}
