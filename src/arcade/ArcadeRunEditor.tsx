// Add-a-run form + list of existing runs for a single arcade game.
// Fields adapt to what the game tracks — a game without a grid still
// shows character/difficulty inputs so score-only entries work.

import { useState } from 'react'
import type { ArcadeGame, Run, RunFlag } from '../types/arcade'
import { RUN_FLAG_OPTIONS } from '../types/arcade'
import { locale, t } from '../i18n'
import RunVideo from './RunVideo'
import { cleanVideoUrl } from './videoLinks'
import { matchColumn, matchRow, readReplay, ReplayError } from './touhouReplay'

interface Props {
  game: ArcadeGame
  onAdd: (run: Omit<Run, 'id'>) => void
  onRemove: (runId: string) => void
  onUpdate: (runId: string, patch: Partial<Run>) => void
  /** Character and difficulty to start the form with (a clicked cell). */
  preset?: { character: string; difficulty: string }
}

function toNumber(s: string): number | undefined {
  if (!s.trim()) return undefined
  const n = Number(s)
  return Number.isFinite(n) ? n : undefined
}

export default function ArcadeRunEditor({ game, onAdd, onRemove, onUpdate, preset }: Props) {
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10))
  const [character, setCharacter] = useState(preset?.character ?? '')
  const [difficulty, setDifficulty] = useState(preset?.difficulty ?? '')
  const [score, setScore] = useState('')
  const [credits, setCredits] = useState('')
  const [misses, setMisses] = useState('')
  const [bombs, setBombs] = useState('')
  const [lives, setLives] = useState('')
  const [flags, setFlags] = useState<RunFlag[]>([])
  const [notes, setNotes] = useState('')
  const [video, setVideo] = useState('')
  const [replayFile, setReplayFile] = useState<string | undefined>()
  const [replayNotes, setReplayNotes] = useState<string[]>([])
  const [replayError, setReplayError] = useState<string | null>(null)
  const badVideo = video.trim() !== '' && !cleanVideoUrl(video)

  const characters = game.grid?.characters ?? []
  const difficulties = game.grid?.difficulties ?? []
  const flagOptions = game.grid?.trackedFlags ?? RUN_FLAG_OPTIONS.map((o) => o.value)

  // Fills the form from a Touhou replay; anything it can't place is left for you to pick.
  const loadReplay = async (file: File) => {
    setReplayError(null); setReplayNotes([])
    try {
      const r = readReplay(await file.arrayBuffer())
      const notesOut: string[] = []
      const abbr = game.abbreviation?.trim()
      if (r.game && abbr && r.game.toLowerCase() !== abbr.toLowerCase()) notesOut.push(t('This replay is from {replayGame}, and this game is {game}.', { replayGame: r.game, game: abbr }))
      const col = characters.length > 0 ? matchColumn(r.character, characters) : r.character
      const row = difficulties.length > 0 ? matchRow(r.difficulty, difficulties) : r.difficulty
      if (r.character && !col) notesOut.push(t('Pick the character: the replay says {value}.', { value: r.character }))
      if (r.difficulty && !row) notesOut.push(t('Pick the difficulty: the replay says {value}.', { value: r.difficulty }))
      if (r.date) setDate(r.date)
      setCharacter(col ?? '')
      setDifficulty(row ?? '')
      setScore(r.score != null ? String(r.score) : '')
      setMisses(r.misses != null ? String(r.misses) : '')
      setBombs(r.bombs != null ? String(r.bombs) : '')
      if (r.cleared && flagOptions.includes('1cc')) setFlags((prev) => (prev.includes('1cc') ? prev : [...prev, '1cc']))
      if (!r.cleared && r.stage) setNotes(/^\d+$/.test(r.stage) ? t('Reached stage {stage}', { stage: r.stage }) : r.stage)
      setReplayFile(file.name)
      setReplayNotes(notesOut)
    } catch (e) {
      const code = e instanceof ReplayError ? e.message : ''
      setReplayError(code.startsWith('unsupported:')
        ? t('Replays from {game} can\'t be read yet.', { game: code.slice('unsupported:'.length) })
        : code === 'no-info' ? t('This replay has no info block to read.') : t('That file isn\'t a Touhou replay.'))
    }
  }

  const toggleFlag = (f: RunFlag) =>
    setFlags((prev) => prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f])

  const submit = () => {
    if (!date || badVideo) return
    onAdd({
      date,
      character: character || undefined,
      difficulty: difficulty || undefined,
      score: toNumber(score),
      credits: toNumber(credits),
      misses: toNumber(misses),
      bombs: toNumber(bombs),
      startLives: toNumber(lives),
      flags,
      notes: notes.trim() || undefined,
      videoUrl: cleanVideoUrl(video),
      replayFile,
    })
    // Reset all but date so quick successive runs stay ergonomic.
    setCharacter(''); setDifficulty(''); setScore('')
    setCredits(''); setMisses(''); setBombs(''); setLives('')
    setFlags([]); setNotes(''); setVideo('')
    setReplayFile(undefined); setReplayNotes([]); setReplayError(null)
  }

  return (
    <div className="arcade-run-editor">
      <div className="arcade-run-form">
        <div className="arcade-replay-load">
          <input type="file" accept=".rpy" id={`replay-${game.id}`} style={{ display: 'none' }} onChange={(e) => { const f = e.target.files?.[0]; if (f) void loadReplay(f); e.target.value = '' }} />
          <label htmlFor={`replay-${game.id}`} className="secondary-btn">{t('Fill from a replay (.rpy)')}</label>
          {replayFile && <span className="hint">{t('From {file}', { file: replayFile })}</span>}
          {!replayFile && <span className="hint">{t('Touhou replays: score, character, difficulty and date fill in by themselves.')}</span>}
        </div>
        {replayError && <p className="save-files-error">{replayError}</p>}
        {replayNotes.map((n) => <p key={n} className="hint">{n}</p>)}
        <div className="field-row">
          <div className="field-group">
            <label>{t('Date')}</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="field-group">
            <label>{t('Character')}</label>
            {characters.length > 0
              ? <select value={character} onChange={(e) => setCharacter(e.target.value)}>
                  <option value="">—</option>
                  {characters.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              : <input value={character} onChange={(e) => setCharacter(e.target.value)} placeholder={t('Optional')} />}
          </div>
          <div className="field-group">
            <label>{t('Difficulty')}</label>
            {difficulties.length > 0
              ? <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  <option value="">—</option>
                  {difficulties.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              : <input value={difficulty} onChange={(e) => setDifficulty(e.target.value)} placeholder={t('Optional')} />}
          </div>
        </div>
        <div className="field-row">
          <div className="field-group">
            <label>{t('Score')}</label>
            <input value={score} onChange={(e) => setScore(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder={t('e.g. 1200000000')} />
          </div>
          <div className="field-group">
            <label>{t('Credits')}</label>
            <input value={credits} onChange={(e) => setCredits(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder={t('1 for 1cc')} />
          </div>
          <div className="field-group">
            <label>{t('Misses')}</label>
            <input value={misses} onChange={(e) => setMisses(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="0-9" />
          </div>
          <div className="field-group">
            <label>{t('Bombs')}</label>
            <input value={bombs} onChange={(e) => setBombs(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="0-9" />
          </div>
          <div className="field-group">
            <label>{t('Starting lives')}</label>
            <input value={lives} onChange={(e) => setLives(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="0-9" />
          </div>
        </div>
        <div className="field-group">
          <label>{t('Flags')}</label>
          <div className="arcade-flag-row">
            {RUN_FLAG_OPTIONS.filter((o) => flagOptions.includes(o.value)).map((o) => (
              <button
                key={o.value}
                type="button"
                className={flags.includes(o.value) ? 'pill active' : 'pill'}
                onClick={() => toggleFlag(o.value)}
                title={o.label}
              >{o.short}</button>
            ))}
          </div>
        </div>
        <div className="field-group">
          <label>{t('Notes')}</label>
          <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={t('Optional')} />
        </div>
        <div className="field-group">
          <label>{t('Video')}</label>
          <input value={video} onChange={(e) => setVideo(e.target.value)} placeholder={t('YouTube or any other link (optional)')} aria-invalid={badVideo} />
          {badVideo && <p className="hint">{t('That doesn\'t look like a web link.')}</p>}
        </div>
        <div>
          <button type="button" className="primary-btn" disabled={badVideo} onClick={submit}>{t('Log run')}</button>
        </div>
      </div>

      {game.runs.length > 0 && (
        <table className="arcade-run-table">
          <thead>
            <tr>
              <th>{t('Date')}</th>
              <th>{t('Character')}</th>
              <th>{t('Difficulty')}</th>
              <th>{t('Score')}</th>
              <th>{t('Credits')}</th>
              <th>{t('Misses')}</th>
              <th>{t('Bombs')}</th>
              <th>{t('Flags')}</th>
              <th>{t('Notes')}</th>
              <th>{t('Video')}</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {[...game.runs].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')).map((r) => (
              <tr key={r.id}>
                <td>{r.date}</td>
                <td>{r.character ?? '—'}</td>
                <td>{r.difficulty ?? '—'}</td>
                <td>{r.score?.toLocaleString(locale()) ?? '—'}</td>
                <td>{r.credits ?? '—'}</td>
                <td>{r.misses ?? '—'}</td>
                <td>{r.bombs ?? '—'}</td>
                <td>
                  {r.flags.map((f) => {
                    const opt = RUN_FLAG_OPTIONS.find((o) => o.value === f)
                    return <span key={f} className="arcade-flag-tag" title={opt?.label}>{opt?.short ?? f}</span>
                  })}
                </td>
                <td>{r.notes ?? ''}{r.replayFile && <span className="hint arcade-run-replay">{r.replayFile}</span>}</td>
                <td><RunVideo url={r.videoUrl} onSave={(url) => onUpdate(r.id, { videoUrl: url })} /></td>
                <td><button type="button" className="track-remove" onClick={() => onRemove(r.id)}>✕</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
