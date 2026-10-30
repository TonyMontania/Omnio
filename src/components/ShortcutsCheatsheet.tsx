import { t } from '../i18n'

interface Props {
  setShortcutsOpen: (open: boolean) => void
}

// The keyboard-shortcut cheat sheet opened with `?`.
export default function ShortcutsCheatsheet({ setShortcutsOpen }: Props) {
  return (
    <div className="modal-overlay" onClick={() => setShortcutsOpen(false)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 620, width: '90vw' }}>
        <div className="modal-header">
          <h2>{t('Keyboard shortcuts')}</h2>
          <button type="button" className="panel-close" onClick={() => setShortcutsOpen(false)}>✕</button>
        </div>
        <div className="modal-body">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px 32px' }}>
            {[
              { section: t('Navigation'), rows: [
                ['Ctrl+K', t('Global search across every library')],
                ['Ctrl+F', t('Search inside the current library')],
                ['F5', t('Refresh the library from disk')],
                ['?', t('Show this cheatsheet')],
                [t('Esc'), t('Close any open modal, panel or detail view')],
              ]},
              { section: t('Editing'), rows: [
                ['Ctrl+Z', t('Undo the last change')],
                ['Ctrl+Shift+Z', t('Redo')],
                ['Ctrl+Y', t('Redo (alt)')],
              ]},
              { section: t('Selection'), rows: [
                ['Shift+click', t('Toggle multi-select on a card')],
                [t('Click'), t('When any card is selected, single click toggles too')],
              ]},
              { section: t('Detail views'), rows: [
                [t('Edit'), t('Opens the full editor pre-filled with the item')],
                [t('Duplicate'), t('Creates a "(Copy)" of the current item')],
              ]},
            ].map((g) => (
              <div key={g.section}>
                <h3 style={{ fontFamily: 'var(--font-mono)', fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-dim)', marginBottom: 8 }}>{g.section}</h3>
                <table style={{ width: '100%', fontSize: 13 }}>
                  <tbody>
                    {g.rows.map(([k, d]) => (
                      <tr key={k}>
                        <td style={{ padding: '4px 0', width: 130 }}>
                          <kbd style={{ background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 4, padding: '2px 6px', fontFamily: 'var(--font-mono)', fontSize: 11 }}>{k}</kbd>
                        </td>
                        <td style={{ padding: '4px 0', color: 'var(--text-dim)' }}>{d}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
