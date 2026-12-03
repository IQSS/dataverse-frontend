import cn from 'classnames'
import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FieldErrors, FormProvider, useForm } from 'react-hook-form'
import { useSession } from '@/sections/session/SessionContext'
import { Alert, Button, Tooltip } from '@iqss/dataverse-design-system'
import { type MetadataBlockInfo } from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { type DatasetMetadataFormValues } from '../MetadataFieldsHelper'
import { type DatasetMetadataFormMode } from '..'
import { SubmissionStatus, useSubmitDataset } from '../useSubmitDataset'
import { MetadataBlocksAccordion } from './MetadataBlocksAccordion'
import { RequiredFieldsFirstLayout } from './RequiredFieldsFirstLayout/RequiredFieldsFirstLayout'
import { RequiredFieldsCounter } from './RequiredFieldsFirstLayout/RequiredFieldsCounter'
import { RequiredFieldsHelper } from './RequiredFieldsFirstLayout/RequiredFieldsHelper'
import { RequiredFieldText } from '../../RequiredFieldText/RequiredFieldText'
import { QueryParamKey, Route, RouteWithParams } from '@/sections/Route.enum'
import { SeparationLine } from '@/sections/shared/layout/SeparationLine/SeparationLine'
import { usePrefillFieldsWithUserData } from './usePrefillFieldsWithUserData'
import { revealFirstInvalidField } from './revealFormField'
import { DatasetTemplateInstruction } from '@/templates/domain/models/Template'
import { useDatasetRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import styles from './index.module.scss'

type CreateLayout = 'simple' | 'full'

const CREATE_LAYOUT_STORAGE_KEY = 'dataverse.createDataset.layout'

const readStoredCreateLayout = (): CreateLayout => {
  try {
    return window.localStorage.getItem(CREATE_LAYOUT_STORAGE_KEY) === 'full' ? 'full' : 'simple'
  } catch {
    return 'simple'
  }
}

const storeCreateLayout = (layout: CreateLayout) => {
  try {
    window.localStorage.setItem(CREATE_LAYOUT_STORAGE_KEY, layout)
  } catch {
    return
  }
}

interface FormProps {
  mode: DatasetMetadataFormMode
  collectionId: string
  formDefaultValues: DatasetMetadataFormValues
  metadataBlocksInfo: MetadataBlockInfo[]
  datasetPersistentID?: string
  datasetLastUpdateTime?: string
  datasetTemplateInstructions?: DatasetTemplateInstruction[]
  datasetTypeName?: DatasetType['name']
}

export const MetadataForm = ({
  mode,
  collectionId,
  formDefaultValues,
  metadataBlocksInfo,
  datasetPersistentID,
  datasetLastUpdateTime,
  datasetTemplateInstructions,
  datasetTypeName
}: FormProps) => {
  const { datasetRepository } = useDatasetRepositories()
  const { user } = useSession()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation('shared')

  const viewedVersion = searchParams.get(QueryParamKey.VERSION)

  const formContainerRef = useRef<HTMLDivElement>(null)

  const [createLayout, setCreateLayout] = useState<CreateLayout>(readStoredCreateLayout)

  const changeCreateLayout = (layout: CreateLayout) => {
    setCreateLayout(layout)
    storeCreateLayout(layout)
  }

  const onCreateMode = mode === 'create'
  const onEditMode = mode === 'edit'

  const form = useForm({ mode: 'onChange', defaultValues: formDefaultValues })
  const { setValue } = form

  const { submissionStatus, submitError, submitForm } = useSubmitDataset(
    mode,
    collectionId,
    datasetRepository,
    onSubmitDatasetError,
    datasetPersistentID,
    datasetLastUpdateTime,
    datasetTypeName
  )

  usePrefillFieldsWithUserData({ mode, user, formDefaultValues, setValue })

  const requiredFields = useMemo(
    () => (onCreateMode ? RequiredFieldsHelper.collectRequiredFields(metadataBlocksInfo) : []),
    [onCreateMode, metadataBlocksInfo]
  )

  const handleCancel = () => {
    if (onEditMode && datasetPersistentID) {
      const returnSearchParams = new URLSearchParams({
        [QueryParamKey.PERSISTENT_ID]: datasetPersistentID
      })

      if (viewedVersion) {
        returnSearchParams.set(QueryParamKey.VERSION, viewedVersion)
      }

      navigate(`${Route.DATASETS}?${returnSearchParams.toString()}`)
      return
    }
    navigate(RouteWithParams.COLLECTIONS(collectionId))
  }

  const onInvalidSubmit = (errors: FieldErrors<DatasetMetadataFormValues>) => {
    if (!formContainerRef.current) return
    // Open any folded section hiding the first field with an error, then scroll to it and focus it
    revealFirstInvalidField(formContainerRef.current, errors)
  }

  function onSubmitDatasetError() {
    if (formContainerRef.current) {
      formContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const disableSubmitButton = submissionStatus === SubmissionStatus.IsSubmitting

  const preventEnterSubmit = (e: React.KeyboardEvent<HTMLFormElement | HTMLButtonElement>) => {
    // When pressing Enter, only submit the form  if the user is focused on the submit button itself
    if (e.key !== 'Enter') return

    const isButton = e.target instanceof HTMLButtonElement
    const isButtonTypeSubmit = isButton ? (e.target as HTMLButtonElement).type === 'submit' : false

    if (!isButton && !isButtonTypeSubmit) e.preventDefault()
  }

  return (
    <section
      className={styles['form-container']}
      ref={formContainerRef}
      data-testid="metadata-form">
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(submitForm, onInvalidSubmit)}
          onKeyDown={preventEnterSubmit}
          noValidate={true}>
          <div className={styles['top-buttons-container']}>
            <RequiredFieldText />
            {onCreateMode && (
              <div
                className={styles['layout-toggle']}
                role="group"
                aria-label={t('datasetMetadataForm.layoutToggle.label')}>
                {(['simple', 'full'] as const).map((layout) => (
                  <Tooltip
                    key={layout}
                    placement="top"
                    maxWidth={260}
                    overlay={t(`datasetMetadataForm.layoutToggle.${layout}Tooltip`)}>
                    <Button
                      type="button"
                      size="sm"
                      variant={createLayout === layout ? 'primary' : 'secondary'}
                      aria-pressed={createLayout === layout}
                      onClick={() => changeCreateLayout(layout)}>
                      {t(`datasetMetadataForm.layoutToggle.${layout}`)}
                    </Button>
                  </Tooltip>
                ))}
              </div>
            )}
          </div>

          {submissionStatus === SubmissionStatus.Errored && (
            <Alert
              variant={'danger'}
              customHeading={t('datasetMetadataForm.validationAlert.title')}
              dismissible={false}>
              {submitError}
            </Alert>
          )}

          {submissionStatus === SubmissionStatus.SubmitComplete && (
            <Alert variant="success" dismissible={false}>
              {t('datasetMetadataForm.status.success')}
            </Alert>
          )}

          {metadataBlocksInfo.length > 0 &&
            (onCreateMode && createLayout === 'simple' ? (
              <RequiredFieldsFirstLayout
                requiredFields={requiredFields}
                datasetTemplateInstructions={datasetTemplateInstructions}
              />
            ) : (
              <MetadataBlocksAccordion
                metadataBlocksInfo={metadataBlocksInfo}
                datasetTemplateInstructions={datasetTemplateInstructions}
              />
            ))}

          <SeparationLine />

          {onCreateMode && (
            <Alert
              variant={'info'}
              customHeading={t('datasetMetadataForm.metadataTip.title')}
              dismissible={false}>
              {t('datasetMetadataForm.metadataTip.content')}
            </Alert>
          )}
          <div
            className={cn(
              styles['bottom-buttons-container'],
              onCreateMode && styles['bottom-buttons-container-sticky']
            )}>
            {onCreateMode && <RequiredFieldsCounter requiredFields={requiredFields} />}
            <div className={styles['bottom-buttons']}>
              <Button type="submit" disabled={disableSubmitButton}>
                {onCreateMode ? t('datasetMetadataForm.saveDataset') : t('saveChanges')}
              </Button>
              <Button
                withSpacing
                variant="secondary"
                type="button"
                onClick={handleCancel}
                disabled={submissionStatus === SubmissionStatus.IsSubmitting}>
                {t('cancel')}
              </Button>
            </div>
          </div>
        </form>
      </FormProvider>
    </section>
  )
}
