import { t } from '../../i18n'
import PcgwSavePaths from '../../components/editors/PcgwSavePaths'
import FetchWindow from './FetchWindow'

interface Props {
  gameTitle: string
  pcgwPage?: string
  onPageMatched: (pageName: string | undefined) => void
  onClose: () => void
}

export default function PcgwFetcher({ gameTitle, pcgwPage, onPageMatched, onClose }: Props) {
  return (
    <FetchWindow title={t('PCGamingWiki')} onClose={onClose}>
      {!gameTitle.trim()
        ? <p className="hint">{t('Give the game a title first')}</p>
        : <PcgwSavePaths gameTitle={gameTitle} pcgwPage={pcgwPage} onPageMatched={onPageMatched} autoSearch />}
    </FetchWindow>
  )
}
