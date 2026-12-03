// Saves a gacha game's summary as one PNG, like the Arcade chart export:
// the totals, where the top pulls landed on the pity scale, and the most
// recent top pulls. It can be saved as a file or copied to the clipboard.

import { useMemo, useState } from 'react'
import type { GachaGame } from '../types/gacha'
import { locale, t } from '../i18n'
import { beforeSoft, fiftyFifty, pityHistogram, topsOf, totalPulls } from './stats'
import { currencyOf } from './planner'

interface Props {
  game: GachaGame
  onClose: () => void
}

const W = 720
const PAD = 28
const FONT = '"Inter", "Segoe UI", system-ui, sans-serif'
const RARITY: Record<number, string> = { 6: '#ff8a5c', 5: '#f5b942', 4: '#b48cff', 3: '#6fa8ff' }

function rounded(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

function render(game: GachaGame, dark: boolean, recent: number): HTMLCanvasElement {
  const tops = topsOf(game)
  const shown = [...tops].reverse().slice(0, recent)
  const pulls = totalPulls(game)
  const cur = currencyOf(game)
  const perPull = game.plan?.perPull ?? cur.cost
  const soft = beforeSoft(tops)
  const avg = tops.length ? Math.round(tops.reduce((n, x) => n + x.at, 0) / tops.length) : undefined
  const fifty = fiftyFifty(game)
  const hist = pityHistogram(tops)

  const bg = dark ? '#16171d' : '#fbfbfd'
  const ink = dark ? '#f2f2f5' : '#1d1d22'
  const soft2 = dark ? '#9a9aa6' : '#6b6b76'
  const line = dark ? '#2b2c35' : '#e4e4ea'
  const accent = game.color ?? '#7aa2ff'

  const stats: [string, string][] = [
    [pulls.toLocaleString(locale()), t('pulls')],
    [(pulls * perPull).toLocaleString(locale()), t(cur.currency)],
    [String(tops.length), t('top pulls')],
  ]
  if (avg != null) stats.push([String(avg), t('average pity')])
  if (soft.of > 0) stats.push([`${Math.round((soft.n / soft.of) * 100)}%`, t('before soft pity')])
  if (fifty.total > 0) stats.push([`${fifty.won}/${fifty.total}`, t('50/50 won')])

  const ROW = 34
  const histH = tops.length ? 150 : 0
  const listH = shown.length ? 34 + Math.ceil(shown.length / 2) * ROW : 0
  const height = PAD + 54 + 78 + (histH ? histH + 24 : 0) + listH + PAD + 14

  const scale = 2
  const canvas = document.createElement('canvas')
  canvas.width = W * scale
  canvas.height = height * scale
  const ctx = canvas.getContext('2d')!
  ctx.scale(scale, scale)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, W, height)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, W, 5)

  // Title
  let y = PAD
  ctx.textBaseline = 'alphabetic'
  ctx.textAlign = 'left'
  ctx.fillStyle = ink
  ctx.font = `700 24px ${FONT}`
  ctx.fillText(game.title, PAD, y + 24)
  ctx.fillStyle = soft2
  ctx.font = `13px ${FONT}`
  ctx.fillText(new Date().toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' }), PAD, y + 44)
  y += 54

  // Totals
  const cellW = (W - PAD * 2) / stats.length
  stats.forEach(([v, label], i) => {
    const x = PAD + i * cellW
    ctx.fillStyle = ink
    ctx.font = `700 22px ${FONT}`
    ctx.fillText(v, x, y + 34)
    ctx.fillStyle = soft2
    ctx.font = `12px ${FONT}`
    ctx.fillText(label, x, y + 54)
  })
  y += 78

  // Histogram
  if (histH) {
    ctx.fillStyle = soft2
    ctx.font = `600 12px ${FONT}`
    ctx.fillText(t('Where your top pulls landed').toUpperCase(), PAD, y + 12)
    const top = y + 24, base = y + histH - 16
    const max = Math.max(1, ...hist.map((b) => b.n))
    const colW = (W - PAD * 2) / hist.length
    hist.forEach((b, i) => {
      const x = PAD + i * colW + 4
      const h = ((base - top - 14) * b.n) / max
      if (b.n > 0) {
        ctx.fillStyle = accent
        rounded(ctx, x, base - h, colW - 8, h, 4)
        ctx.fill()
        ctx.fillStyle = ink
        ctx.font = `600 11px ${FONT}`
        ctx.textAlign = 'center'
        ctx.fillText(String(b.n), x + (colW - 8) / 2, base - h - 4)
      }
      ctx.fillStyle = soft2
      ctx.font = `11px ${FONT}`
      ctx.textAlign = 'center'
      ctx.fillText(String(b.to), x + (colW - 8) / 2, base + 14)
    })
    ctx.textAlign = 'left'
    ctx.strokeStyle = line
    ctx.beginPath(); ctx.moveTo(PAD, base + 0.5); ctx.lineTo(W - PAD, base + 0.5); ctx.stroke()
    y += histH + 24
  }

  // Recent top pulls, two columns
  if (shown.length) {
    ctx.fillStyle = soft2
    ctx.font = `600 12px ${FONT}`
    ctx.fillText(t('Recent top pulls').toUpperCase(), PAD, y + 12)
    y += 26
    const colW = (W - PAD * 2 - 16) / 2
    shown.forEach(({ pull, at }, i) => {
      const x = PAD + (i % 2) * (colW + 16)
      const ry = y + Math.floor(i / 2) * ROW
      ctx.fillStyle = RARITY[Math.min(pull.rarity, 6)] ?? accent
      ctx.beginPath(); ctx.arc(x + 6, ry + 13, 5, 0, Math.PI * 2); ctx.fill()
      ctx.fillStyle = ink
      ctx.font = `600 14px ${FONT}`
      let name = pull.name || t('Unnamed')
      while (ctx.measureText(name).width > colW - 110 && name.length > 3) name = name.slice(0, -2)
      if (name !== (pull.name || t('Unnamed'))) name = name.trimEnd() + '…'
      ctx.fillText(name, x + 18, ry + 18)
      ctx.textAlign = 'right'
      ctx.font = `600 13px ${FONT}`
      ctx.fillText(String(at), x + colW, ry + 18)
      ctx.fillStyle = soft2
      ctx.font = `12px ${FONT}`
      ctx.fillText(new Date(pull.date + 'T00:00').toLocaleDateString(locale(), { day: 'numeric', month: 'short' }), x + colW - 34, ry + 18)
      ctx.textAlign = 'left'
    })
  }

  ctx.fillStyle = soft2
  ctx.font = `11px ${FONT}`
  ctx.textAlign = 'right'
  ctx.fillText('Omnio', W - PAD, height - 14)
  return canvas
}

/** Whether the app's current theme is a dark one, from its background. */
function appIsDark(): boolean {
  const m = getComputedStyle(document.querySelector('.app') ?? document.body).backgroundColor.match(/\d+/g)
  if (!m || m.length < 3) return true
  const [r, g, b] = m.map(Number)
  return (r * 299 + g * 587 + b * 114) / 1000 < 128
}

export default function GachaShareModal({ game, onClose }: Props) {
  const [dark, setDark] = useState(appIsDark)
  const [recent, setRecent] = useState(10)
  const [copied, setCopied] = useState(false)
  const canvas = useMemo(() => { try { return render(game, dark, recent) } catch { return null } }, [game, dark, recent])
  const url = useMemo(() => canvas?.toDataURL('image/png') ?? null, [canvas])

  const save = () => {
    if (!url) return
    const a = document.createElement('a')
    a.href = url
    a.download = `${game.title.replace(/[\\/:*?"<>|]/g, '')} ${new Date().toISOString().slice(0, 10)}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }
  const copy = () => {
    canvas?.toBlob((blob) => {
      if (!blob) return
      navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
        .then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600) })
        .catch(() => { /* the clipboard refused; Save still works */ })
    }, 'image/png')
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel arcade-export-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{t('Save the summary as an image')}</h2>
          <button type="button" className="panel-close" onClick={onClose} aria-label={t('Close')}>✕</button>
        </div>
        <div className="modal-body">
          <div className="arcade-export-options">
            <label className="arcade-cell-check">
              <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
              {t('Dark background')}
            </label>
            <label className="arcade-cell-check">
              {t('Recent top pulls')}
              <select value={recent} onChange={(e) => setRecent(Number(e.target.value))}>
                {[0, 6, 10, 20].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
          </div>
          <div className="arcade-export-preview">
            {url ? <img src={url} alt={t('Summary preview')} /> : <p className="hint">{t('Drawing…')}</p>}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="ghost-btn" onClick={onClose}>{t('Cancel')}</button>
          <button type="button" className="secondary-btn" disabled={!canvas} onClick={copy}>{copied ? t('Copied') : t('Copy')}</button>
          <button type="button" className="primary-btn" disabled={!url} onClick={save}>{t('Save PNG')}</button>
        </div>
      </div>
    </div>
  )
}
