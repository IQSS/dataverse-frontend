import { useTranslation } from 'react-i18next'
import { type CreateDatasetLayoutOptions } from './layoutOptions'

export interface Wording {
  requiredTitle: string
  prefilledTitle: string
  prefilledSummary: (count: number) => string
  optionalTitle: string
  showFold: (count: number) => string
  hideFold: string
  namesLabel: string
  foldedCount: (count: number) => string
}

/**
 * The words that name the sections and the fold markers, in the set the layout asks for. The
 * 'optional' set is the one the pull request uses; the others are alternatives under discussion.
 */
export const useWording = (wording: CreateDatasetLayoutOptions['wording']): Wording => {
  const { t } = useTranslation('shared', {
    keyPrefix: `datasetMetadataForm.requiredFieldsFirst.wording.${wording}`
  })

  return {
    requiredTitle: t('requiredTitle'),
    prefilledTitle: t('prefilledTitle'),
    prefilledSummary: (count) => t('prefilledSummary', { count }),
    optionalTitle: t('optionalTitle'),
    showFold: (count) => t('showFold', { count }),
    hideFold: t('hideFold'),
    namesLabel: t('namesLabel'),
    foldedCount: (count) => t('foldedCount', { count })
  }
}
