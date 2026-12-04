// Catalog of the collection as a PDF: choose the library, what goes in
// and the layout, then the system print dialog saves it ("Save as PDF").

import { useMemo, useState } from 'react'
import type { Collection, Item } from '../types'
import { CATEGORIES } from '../categories'
import { plural, t } from '../i18n'
import { buildCatalogHtml, catalogItems, type CatalogFilter, type CatalogLayout } from '../utils/pdfCatalog'

interface Props {
  items: Item[]
  collections: Collection[]
  onClose: () => void
}

/** Prints html from a hidden frame once its pictures have loaded. */
function printHtml(html: string): Promise<void> {
  return new Promise((resolve) => {
    const frame = document.createElement('iframe')
    frame.setAttribute('aria-hidden', 'true')
    frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'
    frame.srcdoc = html
    frame.onload = async () => {
      const doc = frame.contentDocument
      const win = frame.contentWindow
      if (!doc || !win) { frame.remove(); resolve(); return }
      await Promise.all([...doc.images].map((img) => (img.complete ? null : new Promise((r) => { img.onload = r; img.onerror = r }))))
      win.focus()
      win.print()
      // print() returns once the dialog closes; give it a moment before cleanup.
      setTimeout(() => { frame.remove(); resolve() }, 1000)
    }
    document.body.appendChild(frame)
  })
}

export default function CatalogPdfModal({ items, collections, onClose }: Props) {
  const libraries = useMemo(() => CATEGORIES.filter((c) => items.some((i) => i.categoryId === c.id)), [items])
  const [library, setLibrary] = useState('all')
  const [list, setList] = useState('')
  const [filter, setFilter] = useState<CatalogFilter>('owned')
  const [layout, setLayout] = useState<CatalogLayout>('inventory')
  const [title, setTitle] = useState(t('My collection'))
  const [printing, setPrinting] = useState(false)

  const lists = useMemo(() => collections.filter((c) => library === 'all' || c.categoryId === library), [collections, library])
  const chosen = useMemo(() => {
    const ids = list ? new Set(collections.find((c) => c.id === list)?.itemIds ?? []) : null
    const scoped = items.filter((i) => (library === 'all' || i.categoryId === library) && (!ids || ids.has(i.id)))
    return catalogItems(scoped, filter)
  }, [items, collections, library, list, filter])

  const scopeLabel = [
    library === 'all' ? t('All libraries') : CATEGORIES.find((c) => c.id === library)?.label ?? '',
    list ? collections.find((c) => c.id === list)?.name ?? '' : '',
    filter === 'owned' ? t('What you own') : filter === 'physical' ? t('Physical copies') : '',
  ].filter(Boolean).join(' · ')

  const save = async () => {
    setPrinting(true)
    await printHtml(buildCatalogHtml(chosen, { title: title.trim() || t('My collection'), layout, scopeLabel }))
    setPrinting(false)
  }

  const filters: [CatalogFilter, string][] = [['owned', t('What you own')], ['physical', t('Physical copies')], ['all', t('Everything')]]
  const layouts: [CatalogLayout, string][] = [['inventory', t('Inventory')], ['gallery', t('Gallery')]]

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel catalog-pdf-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('PDF catalog')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body catalog-pdf-body">
          <label>
            {t('Title')}
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <div className="catalog-pdf-row">
            <label>
              {t('Library')}
              <select value={library} onChange={(e) => { setLibrary(e.target.value); setList('') }}>
                <option value="all">{t('All libraries')}</option>
                {libraries.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
              </select>
            </label>
            {lists.length > 0 && (
              <label>
                {t('List')}
                <select value={list} onChange={(e) => setList(e.target.value)}>
                  <option value="">{t('No list')}</option>
                  {lists.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
            )}
          </div>
          <div className="catalog-pdf-field">
            <span>{t('Include')}</span>
            <div className="pills">
              {filters.map(([v, label]) => <button key={v} type="button" className={filter === v ? 'pill active' : 'pill'} onClick={() => setFilter(v)}>{label}</button>)}
            </div>
          </div>
          <div className="catalog-pdf-field">
            <span>{t('Layout')}</span>
            <div className="pills">
              {layouts.map(([v, label]) => <button key={v} type="button" className={layout === v ? 'pill active' : 'pill'} onClick={() => setLayout(v)}>{label}</button>)}
            </div>
          </div>
          <p className="hint">
            {layout === 'inventory'
              ? t('A table with the cover, format, condition, when you bought each copy and what you paid, with totals at the end. Useful for insurance.')
              : t('A grid of covers with their titles, to show the collection.')}
            {' '}{t('Choose "Save as PDF" in the print dialog.')}
          </p>
          <p className="catalog-pdf-count">{plural(chosen.length, '{n} title', '{n} titles')}</p>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" disabled={chosen.length === 0 || printing} onClick={save}>{printing ? t('Preparing…') : t('Save as PDF')}</button>
        </div>
      </div>
    </div>
  )
}
