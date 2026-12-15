import { useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Col, Form, Tabs } from '@iqss/dataverse-design-system'
import { MetadataBlockInfoRepository } from '../../metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { useDataset } from '../dataset/DatasetContext'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { useDocumentTitle, getContainingCollectionName } from '../../shared/hooks/useDocumentTitle'
import { HostCollection } from './HostCollection'
import { BreadcrumbsGenerator } from '../shared/hierarchy/BreadcrumbsGenerator'
import { SeparationLine } from '../shared/layout/SeparationLine/SeparationLine'
import { DatasetMetadataForm } from '../shared/form/DatasetMetadataForm'
import { EditDatasetMetadataSkeleton } from './EditDatasetMetadataSkeleton'
import { UpwardHierarchyNode } from '../../shared/hierarchy/domain/models/UpwardHierarchyNode'
import { NotFoundPage } from '../not-found-page/NotFoundPage'
import styles from './EditDatasetMetadata.module.scss'

interface EditDatasetMetadataProps {
  metadataBlockInfoRepository: MetadataBlockInfoRepository
}

export const EditDatasetMetadata = ({ metadataBlockInfoRepository }: EditDatasetMetadataProps) => {
  const { t } = useTranslation('editDatasetMetadata')
  const { dataset, isLoading } = useDataset()
  const { setIsLoading } = useLoading()
  const parentCollectionName =
    dataset?.hierarchy.parent?.name || getContainingCollectionName(dataset?.hierarchy)
  useDocumentTitle(dataset?.version.title, {
    parentTitle: parentCollectionName,
    useRootFallback: true,
    enabled: !isLoading && Boolean(dataset)
  })

  useEffect(() => {
    setIsLoading(isLoading)
  }, [isLoading, setIsLoading])

  const datasetParentCollection: UpwardHierarchyNode = useMemo(
    () =>
      dataset?.hierarchy
        .toArray()
        .filter((item) => item.type === 'collection')
        .at(-1) as UpwardHierarchyNode,
    [dataset]
  )

  if (isLoading) {
    return <EditDatasetMetadataSkeleton />
  }

  if (!dataset) {
    return <NotFoundPage dvObjectNotFoundType="dataset" />
  }

  return (
    <>
      <BreadcrumbsGenerator
        hierarchy={dataset?.hierarchy}
        withActionItem
        actionItemText={t('breadcrumbActionItem')}
      />
      <Alert variant="info" customHeading={t('infoAlert.heading')}>
        {t('infoAlert.text')}
      </Alert>
      <HostCollection collectionName={datasetParentCollection?.name} />
      <Form.Group>
        <Form.Group.Label column sm={3}>
          {t('datasetType.label')}
        </Form.Group.Label>
        <Col sm={9}>
          <Form.Group.Input
            readOnly
            defaultValue={dataset.datasetType}
            className="text-capitalize"
          />
        </Col>
      </Form.Group>
      <SeparationLine />
      <Tabs defaultActiveKey="metadata">
        <Tabs.Tab eventKey="metadata" title={t('metadata')}>
          <div className={styles['tab-container']}>
            <DatasetMetadataForm
              mode="edit"
              collectionId={datasetParentCollection?.id}
              metadataBlockInfoRepository={metadataBlockInfoRepository}
              datasetPersistentID={dataset.persistentId}
              datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
              datasetLastUpdateTime={dataset.version.lastUpdateTime}
              datasetTypeName={dataset.datasetType}
            />
          </div>
        </Tabs.Tab>
      </Tabs>
    </>
  )
}
