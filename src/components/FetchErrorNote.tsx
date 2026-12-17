// A metadata source's error as three plain lines: what happened, why,
// and what to do, with the original text folded away for bug reports.

import { explainFetchError } from '../utils/fetchErrors'
import { t } from '../i18n'

export default function FetchErrorNote({ error, source }: { error: unknown; source: string }) {
  const e = explainFetchError(error, source)
  return (
    <div className="fetch-error" role="alert">
      <p className="fetch-error-title">{e.title}</p>
      <p className="fetch-error-why">{e.why}</p>
      <p className="fetch-error-fix">{e.fix}</p>
      {e.detail && (
        <details className="fetch-error-detail">
          <summary>{t('Details')}</summary>
          <code>{e.detail}</code>
        </details>
      )}
    </div>
  )
}
