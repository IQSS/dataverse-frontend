import { useCallback, useEffect, useRef, useState } from 'react'
import { useBeforeUnload, useBlocker, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Tabs } from '@iqss/dataverse-design-system'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import {
  DatasetNonNumericVersionSearchParam,
  DatasetPublishingStatus
} from '@/dataset/domain/models/Dataset'
import { AlertMessageKey } from '@/alert/domain/models/Alert'
import { useLoading } from '@/shared/contexts/loading/LoadingContext'
import { useDataset } from '../dataset/DatasetContext'
import { DatasetNotAuthorized } from '../dataset/dataset-not-authorized/DatasetNotAuthorized'
import { useSession } from '../session/SessionContext'
import { NotFoundPage } from '../not-found-page/NotFoundPage'
import { AppLoader } from '../shared/layout/app-loader/AppLoader'
import { BreadcrumbsGenerator } from '../shared/hierarchy/BreadcrumbsGenerator'
import { ConfirmLeaveModal } from '../edit-dataset-terms/confirm-leave-modal/ConfirmLeaveModal'
import { QueryParamKey, Route } from '../Route.enum'
import { DatasetThumbnailManager } from './DatasetThumbnailManager'
import { DatasetWidgets } from './DatasetWidgets'

type ThumbnailTab = 'thumbnail' | 'widgets'

interface DatasetThumbnailsAndWidgetsProps {
  datasetRepository: DatasetRepository
  backendUrl: string
}

export function DatasetThumbnailsAndWidgets({
  datasetRepository,
  backendUrl
}: DatasetThumbnailsAndWidgetsProps) {
  const { dataset, isLoading, isNotAuthorized } = useDataset()
  const { user, isLoadingUser } = useSession()
  const waitingForUser = isLoadingUser && !user
  const { setIsLoading } = useLoading()
  const { t } = useTranslation(['dataset-thumbnails-and-widgets', 'dataset', 'files'])
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<ThumbnailTab>('thumbnail')
  const [pendingTab, setPendingTab] = useState<ThumbnailTab | null>(null)
  const [saving, setSaving] = useState(false)
  const dirty = useRef(false)
  const shouldBlockNavigation = useCallback(() => dirty.current, [])
  const navigationBlocker = useBlocker(shouldBlockNavigation)

  const reportDirty = useCallback((value: boolean) => {
    dirty.current = value
    if (!value) setPendingTab(null)
  }, [])

  useEffect(
    () => setIsLoading(isLoading || waitingForUser),
    [isLoading, waitingForUser, setIsLoading]
  )

  useEffect(() => {
    dirty.current = false
    setPendingTab(null)
    setActiveTab('thumbnail')
  }, [dataset?.id])

  useEffect(() => {
    if (saving && navigationBlocker.state === 'blocked') navigationBlocker.reset()
  }, [saving, navigationBlocker])

  useBeforeUnload(
    useCallback((event: BeforeUnloadEvent) => {
      if (!dirty.current) return
      event.preventDefault()
      event.returnValue = ''
    }, [])
  )

  if (isLoading || waitingForUser) return <AppLoader />
  if (isNotAuthorized || !user) return <DatasetNotAuthorized />
  if (!dataset) return <NotFoundPage dvObjectNotFoundType="dataset" />
  if (
    dataset.alerts.some((alert) => alert.messageKey === AlertMessageKey.NOT_AUTHORIZED) ||
    !dataset.permissions.canUpdateDataset
  ) {
    return <DatasetNotAuthorized />
  }

  const returnToDataset = () => {
    reportDirty(false)
    const params = new URLSearchParams({
      [QueryParamKey.PERSISTENT_ID]: dataset.persistentId,
      [QueryParamKey.VERSION]:
        dataset.version.publishingStatus === DatasetPublishingStatus.DRAFT
          ? DatasetNonNumericVersionSearchParam.DRAFT
          : dataset.version.number.toSearchParam()
    })
    navigate(`${Route.DATASETS}?${params.toString()}`)
  }

  const selectTab = (key: string | null) => {
    if (saving || key === activeTab || (key !== 'thumbnail' && key !== 'widgets')) return
    if (dirty.current) setPendingTab(key)
    else setActiveTab(key)
  }

  const keepEditing = () => {
    setPendingTab(null)
    if (navigationBlocker.state === 'blocked') navigationBlocker.reset()
  }

  const discardAndLeave = () => {
    reportDirty(false)
    if (navigationBlocker.state === 'blocked') navigationBlocker.proceed()
    else if (pendingTab) setActiveTab(pendingTab)
  }

  return (
    <section>
      <BreadcrumbsGenerator
        hierarchy={dataset.hierarchy}
        withActionItem
        actionItemText={t('title')}
      />
      <h1>{t('title')}</h1>
      <p className="lead">{dataset.version.title}</p>
      <Tabs activeKey={activeTab} onSelect={selectTab}>
        <Tabs.Tab eventKey="thumbnail" title={t('tabs.thumbnail')} disabled={saving}>
          {activeTab === 'thumbnail' && (
            <div className="py-4">
              <DatasetThumbnailManager
                datasetId={dataset.id}
                datasetRepository={datasetRepository}
                isLocked={dataset.checkIsLockedFromEdits(user.persistentId)}
                onSaved={returnToDataset}
                onCancel={returnToDataset}
                onDirtyChange={reportDirty}
                onSavingChange={setSaving}
              />
            </div>
          )}
        </Tabs.Tab>
        <Tabs.Tab eventKey="widgets" title={t('tabs.widgets')} disabled={saving}>
          {activeTab === 'widgets' && (
            <div className="py-4">
              <DatasetWidgets
                persistentId={dataset.persistentId}
                hasPublishedVersion={dataset.version.someDatasetVersionHasBeenReleased}
                backendUrl={backendUrl}
                onDone={returnToDataset}
                disabled={saving}
              />
            </div>
          )}
        </Tabs.Tab>
      </Tabs>
      <ConfirmLeaveModal
        show={!saving && (pendingTab !== null || navigationBlocker.state === 'blocked')}
        onStay={keepEditing}
        onLeave={discardAndLeave}
      />
    </section>
  )
}
