import { useEffect, useState, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert } from '@iqss/dataverse-design-system'
import { type MetadataBlockInfoRepository } from '../../metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { SeparationLine } from '../shared/layout/SeparationLine/SeparationLine'
import { HostCollectionForm } from './HostCollectionForm/HostCollectionForm'
import { NotImplementedModal } from '../not-implemented/NotImplementedModal'
import { useNotImplementedModal } from '../not-implemented/NotImplementedModalContext'
import { DatasetMetadataForm } from '../shared/form/DatasetMetadataForm'
import { useGetCollectionUserPermissions } from '../../shared/hooks/useGetCollectionUserPermissions'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { BreadcrumbsGenerator } from '../shared/hierarchy/BreadcrumbsGenerator'
import { useCollection } from '../collection/useCollection'
import { NotFoundPage } from '../not-found-page/NotFoundPage'
import { CreateDatasetSkeleton } from './CreateDatasetSkeleton'
import { useGetTemplatesByCollectionId } from '@/templates/domain/hooks/useGetTemplatesByCollectionId'
import { type Template } from '@/templates/domain/models/Template'
import { DatasetTemplateSelect } from './dataset-template-select/DatasetTemplateSelect'
import { TemplateRepository } from '@/templates/domain/repositories/TemplateRepository'
import { useCollectionRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import { DatasetTypeSelect } from './dataset-type-select/DatasetTypeSelect'
import { useCollectionInputLevels } from './useCollectionInputLevels'
import { type CreateDatasetLayoutOptions } from '../shared/form/DatasetMetadataForm/MetadataForm/RequiredFieldsFirstLayout/layoutOptions'

interface CreateDatasetProps {
  templateRepository: TemplateRepository
  metadataBlockInfoRepository: MetadataBlockInfoRepository
  collectionId: string
  /** Which of the layouts under discussion in #1168 to show; the default is the proposed one */
  layoutOptions?: CreateDatasetLayoutOptions
}

export function CreateDataset({
  templateRepository,
  metadataBlockInfoRepository,
  collectionId,
  layoutOptions
}: CreateDatasetProps) {
  const { collectionRepository } = useCollectionRepositories()
  const { t } = useTranslation('createDataset')
  const { isModalOpen, hideModal } = useNotImplementedModal()
  const { setIsLoading } = useLoading()
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null)
  const [selectedType, setSelectedType] = useState<DatasetType | null>(null)

  const { collection, isLoading: isLoadingCollection } = useCollection(
    collectionRepository,
    collectionId
  )

  // The fields the collection (or the ancestor it inherits them from) requires, so the form can ask for them
  const { inputLevels: collectionInputLevels, isLoading: isLoadingCollectionInputLevels } =
    useCollectionInputLevels({ collectionRepository, collection })

  const datasetTypes = useMemo(
    () => collection?.allowedDatasetTypes ?? [],
    [collection?.allowedDatasetTypes]
  )

  const { collectionUserPermissions, isLoading: isLoadingCollectionUserPermissions } =
    useGetCollectionUserPermissions({
      collectionIdOrAlias: collectionId,
      collectionRepository: collectionRepository
    })

  const canUserAddDataset = Boolean(collectionUserPermissions?.canAddDataset)

  const { datasetTemplates, isLoadingDatasetTemplates } = useGetTemplatesByCollectionId({
    templateRepository,
    collectionIdOrAlias: collectionId
  })

  const handleDatasetTemplateChange = (selectedTemplateId: string) => {
    const template: Template | null =
      datasetTemplates.find((template) => template.id.toString() === selectedTemplateId) || null
    setSelectedTemplate(template)
  }

  const handleDatasetTypeChange = (selectedTypeId: string) => {
    const type: DatasetType | null =
      datasetTypes.find((type) => type.id === Number(selectedTypeId)) ||
      /* istanbul ignore next */ null

    setSelectedType(type)
  }

  const isLoadingData =
    isLoadingCollectionUserPermissions ||
    isLoadingCollection ||
    isLoadingCollectionInputLevels ||
    isLoadingDatasetTemplates

  useEffect(() => {
    setIsLoading(isLoadingData)
  }, [isLoadingData, setIsLoading])

  // When dataset types are loaded we set the default one to DATASET if available, otherwise use the first one
  useEffect(() => {
    if (datasetTypes.length > 0) {
      const defaultType: DatasetType | null =
        datasetTypes.find((type) => type.name === 'dataset') || datasetTypes[0]

      setSelectedType(defaultType)
    }
  }, [datasetTypes])

  // When dataset templates are loaded we set the default one if any
  useEffect(() => {
    if (datasetTemplates.length > 0) {
      const defaultTemplate: Template | null =
        datasetTemplates.find((template) => template.isDefault) || null

      setSelectedTemplate(defaultTemplate)
    }
  }, [datasetTemplates])

  if (!isLoadingCollection && !collection) {
    return <NotFoundPage dvObjectNotFoundType="collection" />
  }

  if (isLoadingData || !collection) {
    return <CreateDatasetSkeleton />
  }

  // We use the template id and dataset type id as key to force remounting the form when the template or type changes
  const formKey = `${selectedType ? selectedType.id : 'no-type'}--${
    selectedTemplate ? selectedTemplate.id : 'no-template'
  }`

  if (collectionUserPermissions && !canUserAddDataset) {
    return (
      <div className="pt-4" data-testid="not-allowed-to-create-dataset-alert">
        <Alert variant="danger" dismissible={false}>
          {t('notAllowedToCreateDataset')}
        </Alert>
      </div>
    )
  }

  return (
    <>
      <NotImplementedModal show={isModalOpen} handleClose={hideModal} />
      <section>
        <BreadcrumbsGenerator
          hierarchy={collection?.hierarchy}
          withActionItem
          actionItemText={t('pageTitle')}
        />
        <header>
          <h1>{t('pageTitle')}</h1>
        </header>
        <SeparationLine />
        <HostCollectionForm collectionId={collection.id} />

        {datasetTemplates.length > 0 && (
          <DatasetTemplateSelect
            datasetTemplates={datasetTemplates}
            onChange={handleDatasetTemplateChange}
          />
        )}

        {datasetTypes.length > 0 && selectedType && (
          <>
            {datasetTypes.length === 1 ? (
              <div className="mb-3">
                <div className="form-row">
                  <div className="col-sm-3">
                    <label className="form-label">{t('datasetType.label')}</label>
                  </div>
                  <div className="col-sm-12">
                    <div className="alert alert-info mb-2">
                      <div>
                        <strong>{selectedType.displayName}</strong>
                      </div>
                      <div className="small text-muted">{selectedType.description}</div>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <DatasetTypeSelect
                datasetTypes={datasetTypes}
                onChange={handleDatasetTypeChange}
                selectedType={selectedType}
              />
            )}
          </>
        )}

        <DatasetMetadataForm
          mode="create"
          collectionId={collectionId}
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          datasetTemplate={selectedTemplate ?? undefined}
          datasetTypeName={selectedType ? selectedType.name : undefined}
          collectionInputLevels={collectionInputLevels}
          layoutOptions={layoutOptions}
          key={formKey}
        />
      </section>
    </>
  )
}
