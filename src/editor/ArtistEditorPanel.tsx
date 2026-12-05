import { lazy, Suspense } from 'react'
import type { ChangeEvent, Dispatch, RefObject, SetStateAction } from 'react'
import ArtistAutofill from '../components/editors/ArtistAutofill'
import BandMembersEditor from '../components/editors/BandMembersEditor'
import type { ArtistProfile } from '../utils/artistProfile'
import ConcertLogEditor from '../components/editors/ConcertLogEditor'
import TagEditor from '../components/editors/TagEditor'
import { t, tk } from '../i18n'
import { useIsMobile } from '../hooks/useIsMobile'
import MobileEditorBar from '../mobile/MobileEditorBar'
import { BAND_STATUS_OPTIONS, type BandStatus, type BandMember, type ConcertEntry } from '../types'
import { imageDropHandlers } from '../utils/files'

const ArtistImagePicker = lazy(() => import('../ArtistImagePicker'))

export type ArtistEditorTab = 'overview' | 'details' | 'members' | 'concerts'

interface Props {
  editingArtistId: string | null
  artistEditorTab: ArtistEditorTab
  setArtistEditorTab: Dispatch<SetStateAction<ArtistEditorTab>>
  artistNameField: string
  setArtistNameField: Dispatch<SetStateAction<string>>
  artistPhotoField: string
  setArtistPhotoField: Dispatch<SetStateAction<string>>
  artistBannerField: string
  setArtistBannerField: Dispatch<SetStateAction<string>>
  artistImageSearch: 'photo' | 'banner' | null
  setArtistImageSearch: Dispatch<SetStateAction<'photo' | 'banner' | null>>
  artistOrigin: string
  setArtistOrigin: Dispatch<SetStateAction<string>>
  artistBandStatus: BandStatus | ''
  setArtistBandStatus: Dispatch<SetStateAction<BandStatus | ''>>
  artistGenres: string[]
  setArtistGenres: Dispatch<SetStateAction<string[]>>
  artistActiveFrom: string
  setArtistActiveFrom: Dispatch<SetStateAction<string>>
  artistActiveTo: string
  setArtistActiveTo: Dispatch<SetStateAction<string>>
  artistLabels: string[]
  setArtistLabels: Dispatch<SetStateAction<string[]>>
  artistMembers: BandMember[]
  setArtistMembers: Dispatch<SetStateAction<BandMember[]>>
  artistConcerts: ConcertEntry[]
  setArtistConcerts: Dispatch<SetStateAction<ConcertEntry[]>>
  artistPhotoFileInputRef: RefObject<HTMLInputElement>
  artistBannerFileInputRef: RefObject<HTMLInputElement>
  handleArtistPhotoFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  handleArtistBannerFile: (e: ChangeEvent<HTMLInputElement>) => Promise<void>
  closeArtistPanel: () => void
  handleSaveArtistEdit: () => Promise<void>
  handleDeleteArtist: (id: string) => void
  setlistFmKey?: string
}

// Add / edit panel for a music artist: photo, banner, details, members and concerts.
const ARTIST_TAB_LABELS = { overview: tk('Overview'), details: tk('Details'), members: tk('Members'), concerts: tk('Concerts') }

export default function ArtistEditorPanel({ editingArtistId, artistEditorTab, setArtistEditorTab, artistNameField, setArtistNameField, artistPhotoField, setArtistPhotoField, artistBannerField, setArtistBannerField, artistImageSearch, setArtistImageSearch, artistOrigin, setArtistOrigin, artistBandStatus, setArtistBandStatus, artistGenres, setArtistGenres, artistActiveFrom, setArtistActiveFrom, artistActiveTo, setArtistActiveTo, artistLabels, setArtistLabels, artistMembers, setArtistMembers, artistConcerts, setArtistConcerts, artistPhotoFileInputRef, artistBannerFileInputRef, handleArtistPhotoFile, handleArtistBannerFile, closeArtistPanel, handleSaveArtistEdit, handleDeleteArtist, setlistFmKey }: Props) {
  const isMobile = useIsMobile()
  const autofill = (
    <ArtistAutofill
      name={artistNameField}
      current={{ origin: artistOrigin, bandStatus: artistBandStatus, activeFrom: artistActiveFrom, activeTo: artistActiveTo, genres: artistGenres, labels: artistLabels, members: artistMembers }}
      onApply={(p: ArtistProfile) => {
        if (p.origin) setArtistOrigin(p.origin)
        if (p.bandStatus) setArtistBandStatus(p.bandStatus)
        if (p.activeFrom) setArtistActiveFrom(p.activeFrom)
        if (p.activeTo) setArtistActiveTo(p.activeTo)
        if (p.genres) setArtistGenres(p.genres)
        if (p.labels) setArtistLabels(p.labels)
        if (p.members) setArtistMembers(p.members)
      }}
    />
  )
  return (
    // No overlay-click dismiss — matches other editors; Esc still closes.
    <div className="modal-overlay">
      <div className="modal-panel artist-editor-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 720, width: '94vw', maxHeight: '88vh' }}>
        {isMobile ? (
          <MobileEditorBar
            title={t('Edit Artist')}
            onBack={closeArtistPanel}
            onSave={handleSaveArtistEdit}
            actions={[{ label: t('Delete'), danger: true, onClick: () => { const id = editingArtistId!; closeArtistPanel(); handleDeleteArtist(id) } }]}
          />
        ) : (
          <div className="modal-header">
            <h2>{t('Edit Artist')}</h2>
            <button type="button" className="panel-close" onClick={closeArtistPanel} aria-label={t('Close')}>✕</button>
          </div>
        )}
        <div className="editor-tabs-bar" role="tablist">
          {(['overview', 'details', 'members', 'concerts'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              className={artistEditorTab === tab ? 'editor-tab active' : 'editor-tab'}
              onClick={() => setArtistEditorTab(tab)}
            >{t(ARTIST_TAB_LABELS[tab])}</button>
          ))}
        </div>
        <div className="modal-body">
          <div className="form">
            {artistEditorTab === 'overview' && (
              <>
                <div className="field-group">
                  <label>{t('Name')}</label>
                  <input value={artistNameField} onChange={(e) => setArtistNameField(e.target.value)} />
                </div>
                {autofill}
                <div className="field-group image-drop" {...imageDropHandlers(setArtistPhotoField)}>
                  <label>{t('Photo')}</label>
                  <input
                    placeholder={artistPhotoField.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL · drop here to upload')}
                    value={artistPhotoField.startsWith('data:') ? '' : artistPhotoField}
                    onChange={(e) => setArtistPhotoField(e.target.value)}
                  />
                  <div className="upload-row">
                    <button type="button" className="upload-btn" onClick={() => artistPhotoFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                    <button type="button" className="upload-btn" onClick={() => setArtistImageSearch('photo')}>{t('Search online')}</button>
                    {artistPhotoField && <button type="button" className="upload-btn clear" onClick={() => setArtistPhotoField('')}>{t('Clear')}</button>}
                  </div>
                  <input type="file" accept="image/*" ref={artistPhotoFileInputRef} style={{ display: 'none' }} onChange={handleArtistPhotoFile} />
                </div>
                <div className="field-group image-drop" {...imageDropHandlers(setArtistBannerField)}>
                  <label>{t('Banner image')}</label>
                  <input
                    placeholder={artistBannerField.startsWith('data:') ? t('Image uploaded from your PC') : t('Image URL · drop here to upload')}
                    value={artistBannerField.startsWith('data:') ? '' : artistBannerField}
                    onChange={(e) => setArtistBannerField(e.target.value)}
                  />
                  <div className="upload-row">
                    <button type="button" className="upload-btn" onClick={() => artistBannerFileInputRef.current?.click()}>{t('Upload from PC')}</button>
                    <button type="button" className="upload-btn" onClick={() => setArtistImageSearch('banner')}>{t('Search online')}</button>
                    {artistBannerField && <button type="button" className="upload-btn clear" onClick={() => setArtistBannerField('')}>{t('Clear')}</button>}
                  </div>
                  <input type="file" accept="image/*" ref={artistBannerFileInputRef} style={{ display: 'none' }} onChange={handleArtistBannerFile} />
                </div>
                {artistImageSearch && (
                  <Suspense fallback={null}>
                    <ArtistImagePicker
                      artistName={artistNameField.trim()}
                      target={artistImageSearch}
                      onPick={artistImageSearch === 'photo' ? setArtistPhotoField : setArtistBannerField}
                      onClose={() => setArtistImageSearch(null)}
                    />
                  </Suspense>
                )}
              </>
            )}
            {artistEditorTab === 'details' && (
              <>
                <div className="field-group">
                  <label>{t('Origin')}</label>
                  <input value={artistOrigin} onChange={(e) => setArtistOrigin(e.target.value)} placeholder={t('e.g. London, England')} />
                </div>
                <div className="field-row">
                  <div className="field-group">
                    <label>{t('Status')}</label>
                    <select value={artistBandStatus} onChange={(e) => setArtistBandStatus(e.target.value as BandStatus | '')}>
                      <option value="">{t('Unspecified')}</option>
                      {BAND_STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                    </select>
                  </div>
                  <div className="field-group">
                    <label>{t('Years active')}</label>
                    <div className="field-row">
                      <input value={artistActiveFrom} onChange={(e) => setArtistActiveFrom(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder={t('From')} />
                      <input value={artistActiveTo} onChange={(e) => setArtistActiveTo(e.target.value.replace(/\D/g, '').slice(0, 4))} inputMode="numeric" placeholder={t('To')} />
                    </div>
                  </div>
                </div>
                <TagEditor
                  label={t('Genres')}
                  placeholder={t('Add genre')}
                  tags={artistGenres}
                  onAdd={(g) => setArtistGenres((prev) => prev.includes(g) ? prev : [...prev, g])}
                  onRemove={(i) => setArtistGenres((prev) => prev.filter((_, idx) => idx !== i))}
                />
                <TagEditor
                  label={t('Labels')}
                  placeholder={t('Add record label')}
                  tags={artistLabels}
                  onAdd={(l) => setArtistLabels((prev) => prev.includes(l) ? prev : [...prev, l])}
                  onRemove={(i) => setArtistLabels((prev) => prev.filter((_, idx) => idx !== i))}
                />
              </>
            )}
            {artistEditorTab === 'members' && (
              <>
              {artistMembers.length === 0 && autofill}
              <div className="field-group">
                <label>{t('Members')}</label>
                <BandMembersEditor members={artistMembers} onChange={setArtistMembers} />
              </div>
              </>
            )}
            {artistEditorTab === 'concerts' && (
              <ConcertLogEditor entries={artistConcerts} onChange={setArtistConcerts} artistName={artistNameField} setlistFmKey={setlistFmKey} />
            )}
          </div>
        </div>
        {!isMobile && <div className="modal-footer">
          <button type="button" className="danger-btn" onClick={() => { const id = editingArtistId!; closeArtistPanel(); handleDeleteArtist(id) }} style={{ marginRight: 'auto' }}>{t('Delete')}</button>
          <button type="button" className="ghost-btn" onClick={closeArtistPanel}>{t('Cancel')}</button>
          <button type="button" className="primary-btn" onClick={handleSaveArtistEdit}>{t('Save changes')}</button>
        </div>}
      </div>
    </div>
  )
}
