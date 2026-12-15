import { useMemo, useRef } from 'react'
import { FormProvider, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { Alert, Button, Card, Stack } from '@iqss/dataverse-design-system'
import { CollectionFormData, CollectionFormFacet } from '../types'
import {
  MetadataBlockInfo,
  MetadataField
} from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { SubmissionStatus, useSubmitCollection } from './useSubmitCollection'
import { TopFieldsSection } from './top-fields-section/TopFieldsSection'
import { SeparationLine } from '@/sections/shared/layout/SeparationLine/SeparationLine'
import { MetadataFieldsSection } from './metadata-fields-section/MetadataFieldsSection'
import { BrowseSearchFacetsSection } from './browse-search-facets-section/BrowseSearchFacetsSection'
import { EditCreateCollectionFormMode } from '../EditCreateCollectionForm'
import { RouteWithParams } from '@/sections/Route.enum'
import { useCollectionRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import styles from './CollectionForm.module.scss'
import { AllowedStorageDrivers } from '@/collection/domain/models/AllowedStorageDrivers'

export interface CollectionFormProps {
  mode: EditCreateCollectionFormMode
  collectionIdOrParentCollectionId: string
  defaultValues: CollectionFormData
  allMetadataBlocksInfo: MetadataBlockInfo[]
  allFacetableMetadataFields: MetadataField[]
  defaultCollectionFacets: CollectionFormFacet[]
  isEditingRootCollection: boolean
  canSelectStorageDriver: boolean
  allowedStorageDrivers: AllowedStorageDrivers
  inheritedOrDefaultStorageDriverName?: string
}

export const CollectionForm = ({
  mode,
  collectionIdOrParentCollectionId,
  defaultValues,
  allMetadataBlocksInfo,
  allFacetableMetadataFields,
  defaultCollectionFacets,
  isEditingRootCollection,
  canSelectStorageDriver,
  allowedStorageDrivers,
  inheritedOrDefaultStorageDriverName
}: CollectionFormProps) => {
  const { collectionRepository } = useCollectionRepositories()
  const formContainerRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation('shared')
  const navigate = useNavigate()
  const onCreateMode = mode === 'create'

  const form = useForm<CollectionFormData>({
    mode: 'onChange',
    defaultValues
  })

  const { submitForm, submitError, submissionStatus } = useSubmitCollection(
    mode,
    collectionIdOrParentCollectionId,
    collectionRepository,
    onSubmittedCollectionError,
    form.formState.dirtyFields,
    canSelectStorageDriver,
    isEditingRootCollection
  )

  function onSubmittedCollectionError() {
    if (formContainerRef.current) {
      formContainerRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  const handleCancel = () => {
    navigate(RouteWithParams.COLLECTIONS(collectionIdOrParentCollectionId))
  }

  const disableSubmitButton = useMemo(() => {
    return submissionStatus === SubmissionStatus.IsSubmitting || !form.formState.isDirty
  }, [submissionStatus, form.formState.isDirty])

  return (
    <div
      className={styles['form-container']}
      ref={formContainerRef}
      data-testid="collection-form-container">
      {submissionStatus === SubmissionStatus.Errored && (
        <Alert variant={'danger'} dismissible={false}>
          {submitError}
        </Alert>
      )}
      {submissionStatus === SubmissionStatus.SubmitComplete && (
        <Alert variant="success" dismissible={false}>
          {onCreateMode
            ? t('collectionForm.submitStatus.createSuccess')
            : t('collectionForm.submitStatus.editSuccess')}
        </Alert>
      )}
      <FormProvider {...form}>
        <form
          onSubmit={form.handleSubmit(submitForm)}
          noValidate={true}
          data-testid="collection-form">
          <TopFieldsSection
            isEditingRootCollection={isEditingRootCollection}
            canSelectStorageDriver={canSelectStorageDriver}
            allowedStorageDrivers={allowedStorageDrivers}
            inheritedOrDefaultStorageDriverName={inheritedOrDefaultStorageDriverName}
          />

          <SeparationLine />

          <Stack>
            <Card>
              <Card.Body>
                <MetadataFieldsSection
                  defaultValues={defaultValues}
                  allMetadataBlocksInfo={allMetadataBlocksInfo}
                  isEditingRootCollection={isEditingRootCollection}
                />
              </Card.Body>
            </Card>

            <Card>
              <Card.Body>
                <BrowseSearchFacetsSection
                  defaultCollectionFacets={defaultCollectionFacets}
                  allFacetableMetadataFields={allFacetableMetadataFields}
                  allMetadataBlocksInfo={allMetadataBlocksInfo}
                  isEditingRootCollection={isEditingRootCollection}
                />
              </Card.Body>
            </Card>
          </Stack>

          <Stack direction="horizontal" className="pt-3">
            <Button type="submit" disabled={disableSubmitButton}>
              {onCreateMode ? t('collectionForm.createCollection') : t('saveChanges')}
            </Button>
            <Button
              variant="secondary"
              type="button"
              onClick={handleCancel}
              disabled={submissionStatus === SubmissionStatus.IsSubmitting}>
              {t('cancel')}
            </Button>
          </Stack>
        </form>
      </FormProvider>
    </div>
  )
}
