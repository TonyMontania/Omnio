import type { Dispatch, SetStateAction } from 'react'
import ItemCard from '../ItemCard'
import { markSquareCover } from '../app/groupCovers'
import { groupItems, sortFolders, type FolderSort, type GroupBy, type Layout, type SortBy } from '../app/library'
import { type Settings } from '../app/settings'
import { type Category } from '../categories'
import { plural, t } from '../i18n'
import { CategoryIcon, FolderIcon } from '../icons'
import { thumbSrc, type AnyItem, type Collection, type MusicArtist } from '../types'
import { type CategoryId } from '../types/items'
import { getUniversalStatusOptions, patchItemStatus } from '../utils/statusUniversal'
import { limitGroups, type ProgressiveList } from '../utils/useProgressiveList'
import DiaryView from '../views/DiaryView'
import KanbanView from '../views/KanbanView'
import TimelineView from '../views/TimelineView'

interface Props {
  activeCategory: CategoryId
  current: Category | undefined
  settings: Settings
  setItems: Dispatch<SetStateAction<AnyItem[]>>
  itemsInCategory: AnyItem[]
  visibleItems: AnyItem[]
  musicArtists: MusicArtist[]
  musicList: AnyItem[]
  categoryCollections: Collection[]
  activeCollection: Collection | null
  setActiveCollectionId: (id: string | null) => void
  showFolderListing: boolean
  subView: 'items' | 'groups' | 'artists'
  layout: Layout
  classicLayout: 'list' | 'grid' | 'compact'
  groupBy: GroupBy
  sortBy: SortBy
  setSortBy: (sort: SortBy) => void
  folderSort: FolderSort
  search: string
  deleteMode: boolean
  selectedIds: Set<string>
  progressiveList: ProgressiveList
  openAddPanel: () => void
  openEditPanel: (item: AnyItem) => void
  resetListControls: () => void
  handleDelete: (item: AnyItem) => void
  toggleItemFavorite: (item: AnyItem) => void
  toggleSelect: (id: string) => void
  setDraggedId: (id: string | null) => void
  handleReorder: (targetId: string) => void
  handleReorderCategory: (targetId: string) => void
  setCtxMenu: (menu: { item: AnyItem; x: number; y: number } | null) => void
  handleDeleteCollection: (id: string) => void
  openCollectionEditModal: (c: Collection) => void
  setViewingArtist: (artist: MusicArtist | null) => void
  handleDeleteArtist: (id: string) => void
}

// A library's main area: groups, artists, or the item cards in the chosen layout.
export default function LibraryView({ activeCategory, current, settings, setItems, itemsInCategory, visibleItems, musicArtists, musicList, categoryCollections, activeCollection, setActiveCollectionId, showFolderListing, subView, layout, classicLayout, groupBy, sortBy, setSortBy, folderSort, search, deleteMode, selectedIds, progressiveList, openAddPanel, openEditPanel, resetListControls, handleDelete, toggleItemFavorite, toggleSelect, setDraggedId, handleReorder, handleReorderCategory, setCtxMenu, handleDeleteCollection, openCollectionEditModal, setViewingArtist, handleDeleteArtist }: Props) {
  return (
    <>
      {subView === 'artists' ? (
        <div className="content-scroll">
          <div className={`folder-grid folder-grid-${classicLayout}`}>
            {musicArtists.length === 0 && <p className="empty">{t('No artists yet.')}</p>}
            {sortFolders(
              musicArtists.filter((a) => !search.trim() || a.name.toLowerCase().includes(search.trim().toLowerCase())),
              folderSort,
              (a) => musicList.filter((m) => m.artist === a.name).length,
            ).map((a) => {
              const n = musicList.filter((m) => m.artist === a.name).length
              const line = [`${n} ${n === 1 ? 'release' : 'releases'}`, a.genres?.[0], a.origin].filter(Boolean).join(' · ')
              return (
                <div key={a.id} className="folder-card artist-card" onClick={() => setViewingArtist(a)}>
                  <button className="delete" onClick={(e) => { e.stopPropagation(); handleDeleteArtist(a.id) }}>✕</button>
                  <div className="folder-art circle">
                    {a.photo
                      ? <img className="folder-photo" src={thumbSrc(a.photo)} alt={a.name} loading="lazy" />
                      : <div className="folder-photo placeholder">{a.name.slice(0, 1).toUpperCase()}</div>}
                  </div>
                  <h3 title={a.name}>{a.name}</h3>
                  <span className="folder-count" title={line}>{line}</span>
                </div>
              )
            })}
          </div>
        </div>
      ) : showFolderListing ? (
        <div className="content-scroll">
          <div className={`folder-grid folder-grid-${classicLayout} groups`}>
            {categoryCollections.length === 0 && <p className="empty">{t('You haven\'t created any groups here yet.')}</p>}
            {sortFolders(
              categoryCollections.filter((c) => !search.trim() || c.name.toLowerCase().includes(search.trim().toLowerCase())),
              folderSort,
              (c) => c.itemIds.length,
            ).map((c) => (
              <div key={c.id} className="folder-card" onClick={() => { setActiveCollectionId(c.id); resetListControls(); setSortBy('custom') }}>
                <button className="folder-edit" onClick={(e) => { e.stopPropagation(); openCollectionEditModal(c) }} title={t('Edit group')}>✎</button>
                <button className="delete" onClick={(e) => { e.stopPropagation(); handleDeleteCollection(c.id) }}>✕</button>
                <div className={c.cover ? 'folder-art logo' : 'folder-art'}>
                  {c.cover && <img className="folder-backdrop" src={thumbSrc(c.cover)} alt="" aria-hidden loading="lazy" />}
                  {c.cover
                    ? <img className="folder-photo" src={thumbSrc(c.cover)} alt={c.name} loading="lazy" onLoad={markSquareCover} />
                    : <span className="folder-icon"><FolderIcon /></span>}
                </div>
                <h3 title={c.name}>{c.name}</h3>
                <span className="folder-count">{plural(c.itemIds.length, '{n} item', '{n} items')}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="content-scroll">
          {sortBy === 'custom' && <p className="hint drag-hint">{t('Drag cards to reorder them.')}</p>}
          {deleteMode && <p className="hint drag-hint" style={{ color: 'var(--danger)' }}>{t('Delete mode — click the red ✕ on any card to remove it.')}</p>}

          {layout === 'kanban' ? (
            getUniversalStatusOptions(activeCategory).length === 0 ? (
              <p className="hint">{t('This library doesn\'t have a status enum, so the Kanban view isn\'t available. Switch to Grid or List.')}</p>
            ) : (
              <KanbanView
                items={visibleItems}
                categoryId={activeCategory}
                onOpen={openEditPanel}
                onSetStatus={(id, status) => {
                  setItems((prev) => prev.map((it) => {
                    if (it.id !== id) return it
                    return { ...it, ...patchItemStatus(it.categoryId, status) }
                  }))
                }}
              />
            )
          ) : layout === 'timeline' ? (
            <TimelineView items={visibleItems} onOpen={openEditPanel} />
          ) : layout === 'diary' ? (
            <DiaryView items={visibleItems} onOpen={openEditPanel} />
          ) : (() => {
            if (groupBy === 'none') {
              return (
                <div className={`${layout === 'grid' ? 'list grid' : layout === 'compact' ? 'list compact' : 'list'}${deleteMode ? ' delete-mode' : ''}`}>
                  {visibleItems.length === 0 && (
                    itemsInCategory.length === 0 ? (
                      <div className="empty-state">
                        <div className="empty-state-icon"><CategoryIcon id={activeCategory} /></div>
                        <h3>{t('Your {label} library is empty', { label: current?.label.toLowerCase() })}</h3>
                        <p>{t('Add your first {singular} to start tracking.', { singular: current?.singular ?? 'item' })}</p>
                        <button className="add-btn" onClick={openAddPanel}>{t('+ Add {singular}', { singular: current?.singular ?? 'item' })}</button>
                      </div>
                    ) : (
                      <div className="empty-state small">
                        <p>{t('No items match your filters.')}</p>
                        <button className="secondary-btn" onClick={() => { resetListControls() }}>{t('Clear filters')}</button>
                      </div>
                    )
                  )}
                  {visibleItems.slice(0, progressiveList.limit).map((item) => {
                    const libraryCustomFields = settings.libraryCustomFields?.[item.categoryId] ?? []
                    const libraryCustomFieldsShown: Record<string, boolean> = {}
                    for (const f of libraryCustomFields) if (f.showOnCard) libraryCustomFieldsShown[f.id] = true
                    return (
                      <ItemCard
                        key={item.id}
                        item={item}
                        layout={layout as 'list' | 'grid' | 'compact'}
                        onOpen={openEditPanel}
                        onDelete={handleDelete} onToggleFavorite={toggleItemFavorite}
                        onToggleSelect={toggleSelect}
                        selected={selectedIds.has(item.id)}
                        selectionActive={selectedIds.size > 0}
                        draggableEnabled={sortBy === 'custom'}
                        onDragStartItem={setDraggedId}
                        onDropItem={activeCollection ? handleReorder : handleReorderCategory}
                        gameFields={settings.gameFields}
                        musicFields={settings.musicFields}
                        mangaFields={settings.mangaFields}
                        movieFields={settings.movieFields}
                        animeFields={settings.animeFields}
                        seriesFields={settings.seriesFields}
                        bookFields={settings.bookFields}
                        vnFields={settings.vnFields}
                        libraryCustomFields={libraryCustomFields}
                        libraryCustomFieldsShown={libraryCustomFieldsShown}
                        onContextMenu={(it, x, y) => setCtxMenu({ item: it, x, y })}
                      />
                    )
                  })}
                  {progressiveList.hasMore && <div ref={progressiveList.sentinelRef} className="list-sentinel" aria-hidden />}
                </div>
              )
            }
            const groups = groupItems(visibleItems, groupBy, activeCategory)
            return (
              <div className="library-groups">
                {limitGroups(groups, progressiveList.limit).map(({ key, label, list, total }) => (
                  <section key={key} className="library-group">
                    <header className="library-group-header">
                      <span className="library-group-label">{label}</span>
                      <span className="library-group-count">{total}</span>
                    </header>
                    <div className={`${layout === 'grid' ? 'list grid' : layout === 'compact' ? 'list compact' : 'list'}${deleteMode ? ' delete-mode' : ''}`}>
                      {list.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          layout={layout as 'list' | 'grid' | 'compact'}
                          onOpen={openEditPanel}
                          onDelete={handleDelete} onToggleFavorite={toggleItemFavorite}
                          onToggleSelect={toggleSelect}
                          selected={selectedIds.has(item.id)}
                          selectionActive={selectedIds.size > 0}
                          draggableEnabled={false}
                          gameFields={settings.gameFields}
                          musicFields={settings.musicFields}
                          mangaFields={settings.mangaFields}
                          movieFields={settings.movieFields}
                          animeFields={settings.animeFields}
                          seriesFields={settings.seriesFields}
                          bookFields={settings.bookFields}
                          vnFields={settings.vnFields}
                          onContextMenu={(it, x, y) => setCtxMenu({ item: it, x, y })}
                        />
                      ))}
                    </div>
                  </section>
                ))}
                {progressiveList.hasMore && <div ref={progressiveList.sentinelRef} className="list-sentinel" aria-hidden />}
              </div>
            )
          })()}
          </div>
        </>
      )}
    </>
  )
}
