import type { Dispatch, SetStateAction } from 'react'
import { type BrokenAsset } from '../app/brokenAssets'
import { plural, t } from '../i18n'

interface Props {
  brokenAssets: BrokenAsset[]
  setBrokenAssets: Dispatch<SetStateAction<BrokenAsset[]>>
  setBrokenAssetsOpen: (open: boolean) => void
  applyClearedRefLocally: (ref: { itemId: string; category: string; field: string }) => void
  setToast: (message: string) => void
}

// Lists image paths whose files are gone and clears them one by one or all at once.
export default function BrokenAssetsModal({ brokenAssets, setBrokenAssets, setBrokenAssetsOpen, applyClearedRefLocally, setToast }: Props) {
  return (
    <div className="modal-overlay" onClick={() => setBrokenAssetsOpen(false)}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720, width: '90vw', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
        <div className="modal-header">
          <h2>{t('Broken cover audit')}</h2>
          <button type="button" className="panel-close" onClick={() => setBrokenAssetsOpen(false)}>✕</button>
        </div>
        <div className="modal-body" style={{ overflowY: 'auto' }}>
          {brokenAssets.length === 0 ? (
            <p className="hint">{t('No broken references. Every asset path in your library resolves to a real file on disk.')}</p>
          ) : (
            <>
              <p className="hint">{plural(brokenAssets.length, '{n} reference point to a file that no longer exists. Click', '{n} references point to a file that no longer exists. Click')}{' '}<strong>{t('Clear')}</strong>{' '}{t('to blank the field — the item updates live, no reload needed. Then re-open the item and re-fetch cleanly.')}</p>
              <div className="settings-actions" style={{ marginBottom: 12 }}>
                <button type="button" className="secondary-btn" onClick={() => {
                  brokenAssets.forEach((b) => applyClearedRefLocally(b))
                  const n = brokenAssets.length
                  setBrokenAssets([])
                  setToast(plural(n, 'Cleared {n} reference', 'Cleared {n} references'))
                }}>{t('Clear all {brokenAssets}', { brokenAssets: brokenAssets.length })}</button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {brokenAssets.map((b, i) => (
                  <div key={`${b.itemId}-${b.field}-${i}`} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 12px', background: 'var(--surface-2)', borderRadius: 'var(--radius-sm)' }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600 }}>{b.itemTitle}</div>
                      <div className="hint" style={{ margin: 0, fontSize: 12 }}>
                        <code>{b.category}</code> · {b.field} · <code style={{ opacity: 0.7 }}>{b.rel}</code>
                      </div>
                    </div>
                    <button type="button" className="secondary-btn" onClick={() => {
                      applyClearedRefLocally(b)
                      setBrokenAssets((list) => list.filter((_, j) => j !== i))
                      setToast(t('Reference cleared'))
                    }}>{t('Clear')}</button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
