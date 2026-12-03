import { useTranslation } from 'react-i18next'
import cn from 'classnames'
import { type RequiredFieldEntry } from './RequiredFieldsHelper'
import { useRequiredFieldsStatus } from './useRequiredFieldsStatus'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface RequiredFieldsCounterProps {
  requiredFields: RequiredFieldEntry[]
}

/**
 * The small progress indicator next to the Save button: how many required fields are filled in.
 */
export const RequiredFieldsCounter = ({ requiredFields }: RequiredFieldsCounterProps) => {
  const { t } = useTranslation('shared', {
    keyPrefix: 'datasetMetadataForm.requiredFieldsFirst.counter'
  })
  const { totalCount, emptyCount, allFilled } = useRequiredFieldsStatus(requiredFields)

  if (requiredFields.length === 0) return null

  const filledCount = totalCount - emptyCount

  return (
    <div
      className={cn(styles.counter, allFilled && styles['counter-done'])}
      role="status"
      data-testid="required-fields-counter">
      <div
        className={styles['counter-bar']}
        role="progressbar"
        aria-label={t('progressLabel')}
        aria-valuemin={0}
        aria-valuemax={totalCount}
        aria-valuenow={filledCount}>
        <div
          className={styles['counter-bar-fill']}
          style={{ width: `${(filledCount / totalCount) * 100}%` }}
        />
      </div>
      <span className={styles['counter-text']}>
        {allFilled
          ? `\u2713 ${t('allFilled')}`
          : t('progress', { filled: filledCount, total: totalCount })}
      </span>
    </div>
  )
}
