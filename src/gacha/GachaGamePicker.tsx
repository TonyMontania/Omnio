// The game's name in the header opens the list of games, so the top bar
// stays clear however many games there are. Each game shows once, with
// how many accounts and pulls it has.

import { useEffect, useRef, useState } from 'react'
import { ChevronIcon, PlusIcon } from '../icons'
import { plural, t } from '../i18n'
import { assetSrc } from '../types'
import type { GameGroup } from './accounts'

interface Props {
  groups: GameGroup[]
  current: string
  title: string
  onChoose: (group: GameGroup) => void
  onNew: () => void
}

const pullsOf = (g: GameGroup) => g.accounts.reduce((n, a) => n + a.pulls.reduce((m, p) => m + (p.baseline || p.bannerStart ? 0 : p.count), 0), 0)

export default function GachaGamePicker({ groups, current, title, onChoose, onNew }: Props) {
  // Where the list opens, under the name: placed on the window, since the header clips what overflows it.
  const [at, setAt] = useState<{ top: number; left: number } | null>(null)
  const open = at != null
  const box = useRef<HTMLDivElement>(null)
  const toggle = () => {
    const r = box.current?.getBoundingClientRect()
    setAt(open || !r ? null : { top: r.bottom + 6, left: r.left })
  }
  useEffect(() => {
    if (!open) return
    const shut = () => setAt(null)
    const close = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) shut() }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shut() }
    const scrolled = (e: Event) => { if (!(e.target instanceof Node && box.current?.contains(e.target))) shut() }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', esc)
    window.addEventListener('scroll', scrolled, true)
    window.addEventListener('resize', shut)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', esc)
      window.removeEventListener('scroll', scrolled, true)
      window.removeEventListener('resize', shut)
    }
  }, [open])

  return (
    <div className="gacha-picker" ref={box}>
      <button type="button" className="gacha-picker-toggle" aria-haspopup="listbox" aria-expanded={open} onClick={toggle} title={t('Change game')}>
        <h2>{title}</h2>
        <span className="gacha-picker-pill">
          {groups.length > 1 ? plural(groups.length, '{n} game', '{n} games') : t('Change game')}
          <ChevronIcon open />
        </span>
      </button>
      {open && (
        <div className="gacha-picker-menu" role="listbox" style={{ top: at.top, left: at.left }}>
          {groups.map((g) => (
            <button
              key={g.key}
              type="button"
              role="option"
              aria-selected={g.key === current}
              className={g.key === current ? 'gacha-picker-item on' : 'gacha-picker-item'}
              style={{ ['--game' as string]: g.main.color ?? 'var(--accent)' }}
              onClick={() => { onChoose(g); setAt(null) }}
            >
              <span className="gacha-picker-art" aria-hidden>
                {g.main.cover ? <img src={assetSrc(g.main.cover)} alt="" /> : g.main.title.slice(0, 1).toUpperCase()}
              </span>
              <span className="gacha-picker-text">
                <strong>{g.main.title}</strong>
                <small>
                  {plural(pullsOf(g), '{n} pull', '{n} pulls')}
                  {g.accounts.length > 1 && ` · ${plural(g.accounts.length, '{n} account', '{n} accounts')}`}
                </small>
              </span>
            </button>
          ))}
          <button type="button" className="gacha-picker-item add" onClick={() => { onNew(); setAt(null) }}>
            <span className="gacha-picker-art" aria-hidden><PlusIcon size={16} /></span>
            <span className="gacha-picker-text"><strong>{t('Add game')}</strong></span>
          </button>
        </div>
      )}
    </div>
  )
}
