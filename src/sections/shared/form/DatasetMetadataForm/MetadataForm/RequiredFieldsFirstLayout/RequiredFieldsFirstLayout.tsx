import { useTranslation } from 'react-i18next'
import { type DatasetTemplateInstruction } from '@/templates/domain/models/Template'
import { type RequiredFieldEntry } from './RequiredFieldsHelper'
import { RequiredFieldsSection } from './RequiredFieldsSection'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface RequiredFieldsFirstLayoutProps {
  requiredFields: RequiredFieldEntry[]
  datasetTemplateInstructions?: DatasetTemplateInstruction[]
}

export const RequiredFieldsFirstLayout = ({
  requiredFields,
  datasetTemplateInstructions
}: RequiredFieldsFirstLayoutProps) => {
  const { t } = useTranslation('shared', { keyPrefix: 'datasetMetadataForm.requiredFieldsFirst' })

  if (requiredFields.length === 0) return null

  return (
    <section
      className={styles['required-section']}
      aria-labelledby="required-fields-title"
      data-testid="required-fields-first-layout">
      <h2 id="required-fields-title" className="visually-hidden">
        {t('required.title')}
      </h2>
      <RequiredFieldsSection
        entries={requiredFields}
        datasetTemplateInstructions={datasetTemplateInstructions}
      />
    </section>
  )
}
