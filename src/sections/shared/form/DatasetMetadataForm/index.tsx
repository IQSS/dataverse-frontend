import { useEffect } from 'react'
import { useLoading } from '../../../../shared/contexts/loading/LoadingContext'
import { useGetMetadataBlocksInfo } from './useGetMetadataBlocksInfo'
import { MetadataBlockInfoRepository } from '../../../../metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { MetadataFieldsHelper } from './MetadataFieldsHelper'
import { MetadataFormSkeleton } from './MetadataForm/MetadataFormSkeleton'
import { MetadataForm } from './MetadataForm'
import { DatasetMetadataBlocks } from '../../../../dataset/domain/models/Dataset'
import { Alert } from '@iqss/dataverse-design-system'
import { Template } from '@/templates/domain/models/Template'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import { CollectionInputLevel } from '@/collection/domain/models/CollectionInputLevel'
import { type CreateDatasetLayoutOptions } from './MetadataForm/RequiredFieldsFirstLayout/layoutOptions'

type DatasetMetadataFormProps =
  | {
      mode: 'create'
      collectionId: string
      datasetPersistentID?: never
      metadataBlockInfoRepository: MetadataBlockInfoRepository
      datasetMetadaBlocksCurrentValues?: never
      datasetLastUpdateTime?: never
      datasetTemplate?: Template
      datasetTypeName?: DatasetType['name']
      collectionInputLevels?: CollectionInputLevel[]
      layoutOptions?: CreateDatasetLayoutOptions
    }
  | {
      mode: 'edit'
      collectionId: string
      datasetPersistentID: string
      metadataBlockInfoRepository: MetadataBlockInfoRepository
      datasetMetadaBlocksCurrentValues: DatasetMetadataBlocks
      datasetLastUpdateTime?: string
      datasetTemplate?: never
      datasetTypeName?: DatasetType['name']
      collectionInputLevels?: never
      layoutOptions?: never
    }

export type DatasetMetadataFormMode = 'create' | 'edit'

export const DatasetMetadataForm = ({
  mode,
  collectionId,
  datasetPersistentID,
  metadataBlockInfoRepository,
  datasetMetadaBlocksCurrentValues,
  datasetLastUpdateTime,
  datasetTemplate,
  datasetTypeName,
  collectionInputLevels,
  layoutOptions
}: DatasetMetadataFormProps) => {
  const { setIsLoading } = useLoading()

  const {
    metadataBlocksInfo: metadataBlocksInfoForDisplayOnCreate,
    isLoading: isLoadingMetadataBlocksInfoForDisplayOnCreate,
    error: errorLoadingMetadataBlocksInfoForDisplayOnCreate
  } = useGetMetadataBlocksInfo({
    mode: 'create',
    collectionId,
    metadataBlockInfoRepository,
    datasetTypeName
  })

  const {
    metadataBlocksInfo: metadataBlocksInfoForDisplayOnEdit,
    isLoading: isLoadingMetadataBlocksInfoForDisplayOnEdit,
    error: errorLoadingMetadataBlocksInfoForDisplayOnEdit
  } = useGetMetadataBlocksInfo({
    mode: 'edit',
    collectionId,
    metadataBlockInfoRepository,
    datasetTypeName
  })

  const isLoadingData =
    isLoadingMetadataBlocksInfoForDisplayOnCreate || isLoadingMetadataBlocksInfoForDisplayOnEdit

  const errorLoadingData =
    errorLoadingMetadataBlocksInfoForDisplayOnCreate ||
    errorLoadingMetadataBlocksInfoForDisplayOnEdit

  useEffect(() => {
    setIsLoading(isLoadingData)
  }, [isLoadingData, setIsLoading])

  if (isLoadingData) {
    return <MetadataFormSkeleton onEditMode={mode === 'edit'} />
  }

  if (errorLoadingData) {
    return (
      <Alert variant="danger" dismissible={false}>
        {errorLoadingData}
      </Alert>
    )
  }

  const metadataBlocksInfo = MetadataFieldsHelper.defineMetadataBlockInfo(
    mode,
    metadataBlocksInfoForDisplayOnCreate,
    metadataBlocksInfoForDisplayOnEdit,
    datasetMetadaBlocksCurrentValues,
    datasetTemplate?.datasetMetadataBlocks,
    collectionInputLevels
  )

  const formDefaultValues = MetadataFieldsHelper.getFormDefaultValues(metadataBlocksInfo)

  return (
    <MetadataForm
      mode={mode}
      collectionId={collectionId}
      formDefaultValues={formDefaultValues}
      metadataBlocksInfo={metadataBlocksInfo}
      datasetPersistentID={datasetPersistentID}
      datasetLastUpdateTime={datasetLastUpdateTime}
      datasetTemplateInstructions={datasetTemplate?.instructions}
      datasetTypeName={datasetTypeName}
      layoutOptions={layoutOptions}
    />
  )
}
