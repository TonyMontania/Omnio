// The "Getting started" card at the top of Home: a few first steps that
// tick themselves off, each with a button that takes you there.

import { CheckIcon, XIcon } from '../icons'
import { t } from '../i18n'
import type { GuideStep, GuideStepId } from './guideSteps'

export type GuideActions = {
  quickAdd: () => void
  importList: () => void
  openTitle?: () => void
  editHome: () => void
  openBackups: () => void
  openSync: () => void
}

const TEXT: Record<GuideStepId, { title: string; hint: string }> = {
  add: { title: t('Add your first title'), hint: t('Type a name with Quick add, or bring your list over from another app.') },
  fetch: { title: t('Fill in a title from the web'), hint: t('Open a title and, in its editor, search an online source to bring in the cover, synopsis, dates and more.') },
  rate: { title: t('Rate something'), hint: t('Give a score to something you finished. Stats and Home use it.') },
  home: { title: t('Make Home yours'), hint: t('Pick, move and resize the widgets on this page.') },
  backup: { title: t('Turn on automatic backups'), hint: t('Choose a folder and how often, and Omnio saves a copy on its own.') },
  sync: { title: t('Sync with your PC'), hint: t('Keep the library on your phone and your PC the same, and backed up there.') },
}

export default function GettingStarted({ steps, actions, onHide }: { steps: GuideStep[]; actions: GuideActions; onHide: () => void }) {
  const buttons = (id: GuideStepId) => {
    switch (id) {
      case 'add': return <>
        <button type="button" className="ghost-btn" onClick={actions.quickAdd}>{t('Quick add')}</button>
        <button type="button" className="ghost-btn" onClick={actions.importList}>{t('Import')}</button>
      </>
      case 'fetch':
      case 'rate': return actions.openTitle ? <button type="button" className="ghost-btn" onClick={actions.openTitle}>{t('Open a title')}</button> : null
      case 'home': return <button type="button" className="ghost-btn" onClick={actions.editHome}>{t('Edit layout')}</button>
      case 'backup': return <button type="button" className="ghost-btn" onClick={actions.openBackups}>{t('Open backups')}</button>
      case 'sync': return <button type="button" className="ghost-btn" onClick={actions.openSync}>{t('Open sync')}</button>
    }
  }

  return (
    <section className="getting-started" aria-labelledby="getting-started-title">
      <header>
        <h2 id="getting-started-title">{t('Getting started')}</h2>
        <button type="button" className="icon-btn" onClick={onHide} aria-label={t('Hide the getting started guide')} title={t('Hide. You can bring it back from Settings → Maintenance & about.')}>
          <XIcon size={14} />
        </button>
      </header>
      <ol>
        {steps.map((s) => (
          <li key={s.id} className={s.done ? 'done' : undefined}>
            <span className="getting-started-mark" aria-hidden>{s.done ? <CheckIcon size={12} /> : null}</span>
            <span className="getting-started-text">
              <b>{TEXT[s.id].title}</b>
              {s.done ? <span className="sr-only">{t('(done)')}</span> : <span>{TEXT[s.id].hint}</span>}
            </span>
            {!s.done && <span className="getting-started-actions">{buttons(s.id)}</span>}
          </li>
        ))}
      </ol>
    </section>
  )
}
