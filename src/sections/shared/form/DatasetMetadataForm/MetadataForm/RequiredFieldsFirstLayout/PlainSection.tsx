import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { FoldToggle } from './FoldToggle'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface PlainSectionProps {
  id: string
  title: string
  summary?: ReactNode
  preview?: ReactNode
  /** When set, the section's fields start hidden behind a Show / Hide toggle */
  foldable?: boolean
  children: ReactNode
  'data-testid'?: string
}

/**
 * A section of the Create Dataset form with a plain heading instead of an accordion header: the
 * title, a short summary beside it and, optionally, a preview line underneath. A foldable section
 * keeps its fields hidden until the depositor asks to see them.
 */
export const PlainSection = ({
  id,
  title,
  summary,
  preview,
  foldable = false,
  children,
  'data-testid': dataTestId
}: PlainSectionProps) => {
  const { t } = useTranslation('shared', { keyPrefix: 'datasetMetadataForm.requiredFieldsFirst' })
  const [open, setOpen] = useState(!foldable)
  const fieldsId = `${id}-fields`

  return (
    <section id={id} className={styles['plain-section']} data-testid={dataTestId}>
      <div className={styles['plain-heading']}>
        <h2 className={styles['plain-title']}>
          <span className={styles['section-title']}>{title}</span>
          {summary && (
            <>
              {' '}
              <span className={styles['plain-summary']}>{summary}</span>
            </>
          )}
        </h2>
        {foldable && (
          <FoldToggle
            controlsId={fieldsId}
            open={open}
            showLabel={t('folded.show')}
            hideLabel={t('folded.hide')}
            onToggle={() => setOpen((current) => !current)}
            data-testid={`${id}-toggle`}
          />
        )}
      </div>
      {preview && <p className={styles['plain-preview']}>{preview}</p>}
      <div
        id={fieldsId}
        hidden={!open}
        data-folded-fields={foldable ? '' : undefined}
        data-open={open}>
        {children}
      </div>
    </section>
  )
}
