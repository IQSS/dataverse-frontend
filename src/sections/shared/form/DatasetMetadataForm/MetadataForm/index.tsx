import { useRef } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { FieldErrors, FormProvider, useForm } from 'react-hook-form'
import { useSession } from '@/sections/session/SessionContext'
import { Accordion, Alert, Button } from '@iqss/dataverse-design-system'
import { type MetadataBlockInfo } from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { type DatasetMetadataFormValues } from '../MetadataFieldsHelper'
import { type DatasetMetadataFormMode } from '..'
import { SubmissionStatus, useSubmitDataset } from '../useSubmitDataset'
import { MetadataBlockFormFields } from './MetadataBlockFormFields'
import { RequiredFieldText } from '../../RequiredFieldText/RequiredFieldText'
import { QueryParamKey, Route, RouteWithParams } from '@/sections/Route.enum'
import { SeparationLine } from '@/sections/shared/layout/SeparationLine/SeparationLine'
import { usePrefillFieldsWithUserData } from './usePrefillFieldsWithUserData'
import { DatasetTemplateInstruction } from '@/templates/domain/models/Template'
import { useDatasetRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import styles from './index.module.scss'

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

  const accordionRef = useRef<HTMLDivElement>(null)
  const formContainerRef = useRef<HTMLDivElement>(null)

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
    if (!accordionRef.current) return
    /*
    Get the first metadata block accordion item with an error, and if it's collapsed, open it
    Only for the case when accordion is closed, otherwise focus is already handled by react-hook-form
    */
    const firstMetadataBlockNameWithError = Object.keys(errors)[0]

    const accordionItemsButtons: HTMLButtonElement[] = Array.from(
      accordionRef.current.querySelectorAll('button.accordion-button')
    )

    accordionItemsButtons.forEach((button) => {
      const parentItem = button.closest('.accordion-item')
      const itemBlockName = parentItem?.id.split('-').pop()
      const buttonIsCollapsed = button.classList.contains('collapsed')

      if (itemBlockName === firstMetadataBlockNameWithError && buttonIsCollapsed) {
        button.click()

        setTimeout(
          /* istanbul ignore next */ () => {
            const focusedElement = document.activeElement
            focusedElement?.scrollIntoView({ behavior: 'smooth', block: 'center' })
          },
          800
        )
      }
    })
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
            {onEditMode && (
              <div>
                <Button type="submit" disabled={disableSubmitButton}>
                  {t('saveChanges')}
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

          {metadataBlocksInfo.length > 0 && (
            <Accordion defaultActiveKey="0" ref={accordionRef}>
              {metadataBlocksInfo.map((metadataBlock, index) => (
                <Accordion.Item
                  eventKey={index.toString()}
                  id={`metadata-block-item-${metadataBlock.name}`}
                  key={metadataBlock.id}>
                  <Accordion.Header>{metadataBlock.displayName}</Accordion.Header>
                  <Accordion.Body>
                    <MetadataBlockFormFields
                      metadataBlock={metadataBlock}
                      datasetTemplateInstructions={datasetTemplateInstructions}
                      showReplicationDataPrefixButton={onCreateMode}
                    />
                  </Accordion.Body>
                </Accordion.Item>
              ))}
            </Accordion>
          )}

          <SeparationLine />

          {onCreateMode && (
            <Alert
              variant={'info'}
              customHeading={t('datasetMetadataForm.metadataTip.title')}
              dismissible={false}>
              {t('datasetMetadataForm.metadataTip.content')}
            </Alert>
          )}
          <div className={styles['bottom-buttons-container']}>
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
        </form>
      </FormProvider>
    </section>
  )
}
