import { useTranslation } from 'react-i18next'
import cn from 'classnames'
import { ProgressBar } from '@iqss/dataverse-design-system'
import { type RequiredFieldEntry } from './RequiredFieldsHelper'
import { useRequiredFieldsStatus } from './useRequiredFieldsStatus'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface RequiredFieldsCounterProps {
  requiredFields: RequiredFieldEntry[]
  onGoToField: (controlName: string) => void
  /** 'remaining': how many required fields are still empty. 'bar': how many are filled, with a progress bar. */
  progress?: 'remaining' | 'bar'
}

/**
 * The small counter next to the Save button: how many required fields are still empty, with a link
 * that jumps to the next one. It can also show the progress as "3 of 5 filled" with a bar.
 */
export const RequiredFieldsCounter = ({
  requiredFields,
  onGoToField,
  progress = 'remaining'
}: RequiredFieldsCounterProps) => {
  const { t } = useTranslation('shared', {
    keyPrefix: 'datasetMetadataForm.requiredFieldsFirst.counter'
  })
  const { totalCount, emptyCount, allFilled, nextEmptyControlName } =
    useRequiredFieldsStatus(requiredFields)

  if (requiredFields.length === 0) return null

  const goToNextLink = (
    <button
      type="button"
      className={styles['counter-link']}
      onClick={() => nextEmptyControlName && onGoToField(nextEmptyControlName)}>
      {t('goToNext')}
    </button>
  )

  if (progress === 'bar') {
    const filledCount = totalCount - emptyCount
    const percentage = Math.round((filledCount / totalCount) * 100)

    return (
      <div
        className={cn(styles['progress-counter'], allFilled && styles['progress-counter-done'])}
        role="status"
        data-testid="required-fields-counter">
        <div className={styles['progress-counter-text']}>
          <span>
            {allFilled
              ? t('allFilledOfTotal', { count: totalCount })
              : t('filledOfTotal', { filled: filledCount, total: totalCount })}
          </span>
          {!allFilled && goToNextLink}
        </div>
        <ProgressBar now={percentage} aria-label={t('progress')} />
      </div>
    )
  }

  return (
    <div
      className={cn(styles.counter, allFilled ? styles['counter-done'] : styles['counter-pending'])}
      role="status"
      data-testid="required-fields-counter">
      {allFilled ? (
        t('allFilled')
      ) : (
        <>
          <span>{t('stillEmpty', { count: emptyCount })}</span>
          {goToNextLink}
        </>
      )}
    </div>
  )
}
