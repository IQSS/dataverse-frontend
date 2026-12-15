import { useRef, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import { Col, Row, Tabs } from '@iqss/dataverse-design-system'
import styles from './Dataset.module.scss'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { DatasetLabels } from './dataset-labels/DatasetLabels'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { DatasetSkeleton, TabsSkeleton } from './DatasetSkeleton'
import { NotFoundPage } from '../not-found-page/NotFoundPage'
import { useTranslation } from 'react-i18next'
import { DatasetMetadata } from './dataset-metadata/DatasetMetadata'
import { DatasetSummary } from './dataset-summary/DatasetSummary'
import { DatasetCitation } from './dataset-citation/DatasetCitation'
import { DatasetFiles } from './dataset-files/DatasetFiles'
import { DatasetActionButtons } from './dataset-action-buttons/DatasetActionButtons'
import { useDataset } from './DatasetContext'
import { useNotImplementedModal } from '../not-implemented/NotImplementedModalContext'
import { NotImplementedModal } from '../not-implemented/NotImplementedModal'
import { SeparationLine } from '../shared/layout/SeparationLine/SeparationLine'
import { BreadcrumbsGenerator } from '../shared/hierarchy/BreadcrumbsGenerator'
import { DatasetAlerts } from './dataset-alerts/DatasetAlerts'
import { DatasetFilesScrollable } from './dataset-files/DatasetFilesScrollable'
import useCheckPublishCompleted from './useCheckPublishCompleted'
import useUpdateDatasetAlerts from './useUpdateDatasetAlerts'
import {
  useDocumentTitle,
  getContainingCollectionName,
  setDefaultInstallationName
} from '../../shared/hooks/useDocumentTitle'
import { QueryParamKey, Route } from '../Route.enum'
import { MetadataBlockInfoRepository } from '../../metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { DatasetTerms } from '@/sections/dataset/dataset-terms/DatasetTerms'
import { DatasetVersions } from './dataset-versions/DatasetVersions'
import { ContactRepository } from '@/contact/domain/repositories/ContactRepository'
import { DatasetMetrics } from './dataset-metrics/DatasetMetrics'
import { DatasetPublishingStatus } from '@/dataset/domain/models/Dataset'
import { DataverseInfoRepository } from '@/info/domain/repositories/DataverseInfoRepository'
import { useAnonymized } from './anonymized/AnonymizedContext'
import { useDatasetRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { DatasetReviews } from './dataset-reviews/DatasetReviews'
import { AlertMessageKey } from '@/alert/domain/models/Alert'
import { DatasetNotAuthorized } from './dataset-not-authorized/DatasetNotAuthorized'
import { useSession } from '../session/SessionContext'
import { DatasetCurationStatusContext } from './dataset-curation-status/DatasetCurationStatusContext'
import { useLoadDatasetCurationStatus } from './dataset-curation-status/useLoadDatasetCurationStatus'

interface DatasetProps {
  metadataBlockInfoRepository: MetadataBlockInfoRepository
  contactRepository: ContactRepository
  dataverseInfoRepository: DataverseInfoRepository
  filesTabInfiniteScrollEnabled?: boolean
  publishInProgress?: boolean
  tab?: string
}

export function Dataset({
  metadataBlockInfoRepository,
  contactRepository,
  dataverseInfoRepository,
  filesTabInfiniteScrollEnabled,
  publishInProgress,
  tab = 'files'
}: DatasetProps) {
  const { datasetRepository } = useDatasetRepositories()
  const { setIsLoading } = useLoading()
  const { dataset, isLoading: isDatasetLoading, isNotAuthorized } = useDataset()
  const { t } = useTranslation('dataset')
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { hideModal, isModalOpen } = useNotImplementedModal()
  const publishCompleted = useCheckPublishCompleted(publishInProgress, dataset, datasetRepository)
  const [activeTab, setActiveTab] = useState<string>(tab)
  const termsTabRef = useRef<HTMLDivElement>(null)
  const { anonymizedView } = useAnonymized()
  const { user } = useSession()
  const curationStatus = useLoadDatasetCurationStatus({
    datasetRepository,
    dataset,
    isAuthenticated: user !== null
  })
  useUpdateDatasetAlerts({
    dataset,
    publishInProgress
  })
  const rootCollectionName = dataset?.hierarchy.toArray()[0]?.name
  useEffect(() => {
    if (rootCollectionName) {
      setDefaultInstallationName(rootCollectionName)
    }
  }, [rootCollectionName])

  const isDatasetNotAuthorized =
    isNotAuthorized ||
    Boolean(dataset?.alerts.some((alert) => alert.messageKey === AlertMessageKey.NOT_AUTHORIZED))
  const isViewingDataset = !isDatasetLoading && !isDatasetNotAuthorized && Boolean(dataset)
  const parentCollectionName =
    dataset?.hierarchy.parent?.name || getContainingCollectionName(dataset?.hierarchy)
  useDocumentTitle(dataset?.version.title, {
    parentTitle: parentCollectionName,
    useRootFallback: true,
    enabled: isViewingDataset
  })

  useEffect(() => {
    if (publishInProgress && publishCompleted && dataset) {
      toast.success(t('publishedAlert'))
      navigate(`${Route.DATASETS}?${QueryParamKey.PERSISTENT_ID}=${dataset.persistentId}`, {
        state: {},
        replace: true
      })
    }
  }, [publishInProgress, publishCompleted, dataset, navigate, t])

  useEffect(() => {
    setIsLoading(isDatasetLoading)
  }, [isDatasetLoading, setIsLoading])

  if (isDatasetLoading && !dataset) {
    return <DatasetSkeleton />
  }

  if (
    isNotAuthorized ||
    dataset?.alerts.some((alert) => alert.messageKey === AlertMessageKey.NOT_AUTHORIZED)
  ) {
    return <DatasetNotAuthorized />
  }

  if (!dataset) {
    return <NotFoundPage dvObjectNotFoundType="dataset" />
  }

  const isCurrentVersionDeaccessioned =
    dataset.version.publishingStatus === DatasetPublishingStatus.DEACCESSIONED

  const handleCustomTermsClick = () => {
    setActiveTab('terms')
    const newParams = new URLSearchParams(searchParams)
    newParams.set('tab', 'terms')
    // Update and reload to show the terms tab
    navigate(`?${newParams.toString()}`, { replace: true })
    navigate(0)
  }

  const handleTabSelect = (key: string | null) => {
    if (key) {
      setActiveTab(key)
    }
  }

  const currentVersionNumber = dataset.version.number.toSearchParam()
  const canUpdateDataset = dataset.permissions.canUpdateDataset
  const termsTabTitle = canUpdateDataset ? t('termsTabTitle') : t('termsTabTitleReadOnly')

  return (
    <DatasetCurationStatusContext.Provider value={curationStatus}>
      <NotImplementedModal show={isModalOpen} handleClose={hideModal} />

      <BreadcrumbsGenerator hierarchy={dataset.hierarchy} />
      <article>
        <div className={styles.container}>
          <Row>
            <Col>
              <DatasetAlerts />
            </Col>
          </Row>
        </div>
        <header className={styles.header}>
          <h1>{dataset.version.title}</h1>
          <DatasetLabels
            labels={dataset.version.labels}
            curationStatusLabel={curationStatus.currentStatus?.label}
          />
        </header>
        <div className={styles.container}>
          <Row>
            <Col lg={9} className="mb-4">
              <DatasetCitation
                thumbnail={dataset.thumbnail}
                version={dataset.version}
                datasetId={dataset.persistentId}
              />
              <DatasetSummary
                summaryFields={dataset.summaryFields}
                license={dataset.license}
                datasetType={dataset.datasetType}
                onCustomTermsClick={handleCustomTermsClick}
                metadataBlockInfoRepository={metadataBlockInfoRepository}
              />
            </Col>
            <Col lg={3}>
              <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
              {(!isCurrentVersionDeaccessioned || canUpdateDataset) && (
                <DatasetMetrics data-testid="dataset-metrics" datasetId={dataset.persistentId} />
              )}
              <DatasetReviews datasetId={dataset.persistentId} />
            </Col>
          </Row>

          {publishInProgress || isDatasetLoading ? (
            <TabsSkeleton />
          ) : isCurrentVersionDeaccessioned && !canUpdateDataset ? (
            <Tabs defaultActiveKey="versions" onSelect={handleTabSelect}>
              <Tabs.Tab eventKey="versions" title={t('Versions')}>
                <div className={styles['tab-container']}>
                  <DatasetVersions
                    datasetId={dataset.persistentId}
                    currentVersionNumber={currentVersionNumber}
                    canUpdateDataset={canUpdateDataset}
                    isInView
                    key={dataset.internalVersionNumber}
                  />
                </div>
              </Tabs.Tab>
            </Tabs>
          ) : (
            <Tabs defaultActiveKey={activeTab} onSelect={handleTabSelect}>
              <Tabs.Tab eventKey="files" title={t('filesTabTitle')}>
                <div className={styles['tab-container']}>
                  {filesTabInfiniteScrollEnabled ? (
                    <DatasetFilesScrollable
                      datasetPersistentId={dataset.persistentId}
                      datasetVersion={dataset.version}
                      canUpdateDataset={canUpdateDataset}
                      key={dataset.version.publishingStatus}
                    />
                  ) : (
                    <DatasetFiles
                      datasetPersistentId={dataset.persistentId}
                      datasetVersion={dataset.version}
                    />
                  )}
                </div>
              </Tabs.Tab>

              <Tabs.Tab eventKey="metadata" title={t('metadataTabTitle')}>
                <div className={styles['tab-container']}>
                  <DatasetMetadata
                    dataset={dataset}
                    anonymizedView={anonymizedView}
                    metadataBlockInfoRepository={metadataBlockInfoRepository}
                    dataverseInfoRepository={dataverseInfoRepository}
                  />
                </div>
              </Tabs.Tab>

              <Tabs.Tab eventKey="terms" title={termsTabTitle}>
                <div ref={termsTabRef} className={styles['tab-container']}>
                  <DatasetTerms
                    license={dataset.license}
                    termsOfUse={dataset.termsOfUse}
                    datasetPersistentId={dataset.persistentId}
                    datasetVersion={dataset.version}
                    canUpdateDataset={canUpdateDataset}
                  />
                </div>
              </Tabs.Tab>

              <Tabs.Tab eventKey="versions" title={t('Versions')}>
                <div className={styles['tab-container']}>
                  <DatasetVersions
                    datasetId={dataset.persistentId}
                    currentVersionNumber={currentVersionNumber}
                    canUpdateDataset={canUpdateDataset}
                    isInView={activeTab === 'versions'}
                    key={dataset.internalVersionNumber}
                  />
                </div>
              </Tabs.Tab>
            </Tabs>
          )}

          <SeparationLine />
        </div>
      </article>
    </DatasetCurationStatusContext.Provider>
  )
}
