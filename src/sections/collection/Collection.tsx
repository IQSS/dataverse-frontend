import { useEffect } from 'react'
import { ButtonGroup, Col, Row } from '@iqss/dataverse-design-system'
import { useCollection } from './useCollection'
import { useScrollTop } from '../../shared/hooks/useScrollTop'
import { useDocumentTitle, setDefaultInstallationName } from '../../shared/hooks/useDocumentTitle'
import { useGetCollectionUserPermissions } from '../../shared/hooks/useGetCollectionUserPermissions'
import { type UseCollectionQueryParamsReturnType } from './useGetCollectionQueryParams'
import { useHistoryTracker } from '@/router/HistoryTrackerProvider'
import { BreadcrumbsGenerator } from '../shared/hierarchy/BreadcrumbsGenerator'
import AddDataActionsButton from '../shared/add-data-actions/AddDataActionsButton'
import { CollectionItemsPanel } from './collection-items-panel/CollectionItemsPanel'
import { CollectionInfo } from './CollectionInfo'
import { CollectionSkeleton } from './CollectionSkeleton'
import { CreatedAlert } from './CreatedAlert'
import { PublishCollectionButton } from './publish-collection/PublishCollectionButton'
import { AccountCreatedAlert } from './AccountCreatedAlert'
import { ShareCollectionButton } from './share-collection-button/ShareCollectionButton'
import { ContactButton } from '@/sections/shared/contact/ContactButton'
import { EditCollectionDropdown } from './edit-collection-dropdown/EditCollectionDropdown'
import { FeaturedItems } from './featured-items/FeaturedItems'
import { Route } from '../Route.enum'
import { CollectionHelper } from './CollectionHelper'
import { ContactRepository } from '@/contact/domain/repositories/ContactRepository'
import { NotFoundPage } from '../not-found-page/NotFoundPage'
import { LinkCollectionDropdown } from './link-collection-dropdown/LinkCollectionDropdown'
import { useSession } from '../session/SessionContext'
import { useRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import styles from './Collection.module.scss'

interface CollectionProps {
  collectionIdFromParams: string | undefined
  created: boolean
  collectionQueryParams: UseCollectionQueryParamsReturnType
  accountCreated: boolean
  infiniteScrollEnabled?: boolean
  contactRepository: ContactRepository
}

export function Collection({
  collectionIdFromParams,
  created,
  collectionQueryParams,
  contactRepository,
  accountCreated
}: CollectionProps) {
  const { collectionRepository } = useRepositories()
  useScrollTop()
  const { previousPath } = useHistoryTracker()
  const previousPathIsHomepage = previousPath === Route.HOME
  const { user } = useSession()
  const {
    collection,
    isLoading: isLoadingCollection,
    refetchCollection
  } = useCollection(collectionRepository, collectionIdFromParams)
  useDocumentTitle(collection?.name, {
    enabled: !isLoadingCollection && Boolean(collection)
  })
  useEffect(() => {
    const rootName = collection?.hierarchy.toArray()[0]?.name || collection?.name
    if (rootName) {
      setDefaultInstallationName(rootName)
    }
  }, [collection])
  const { collectionUserPermissions } = useGetCollectionUserPermissions({
    collectionIdOrAlias: collectionIdFromParams,
    collectionRepository
  })
  const canUserAddCollection = Boolean(collectionUserPermissions?.canAddCollection)
  const canUserEditCollection = Boolean(collectionUserPermissions?.canEditCollection)
  const canUserAddDataset = Boolean(collectionUserPermissions?.canAddDataset)
  const canUserPublishCollection = Boolean(collectionUserPermissions?.canPublishCollection)
  const canUserDeleteCollection = Boolean(collectionUserPermissions?.canDeleteCollection)

  const showAddDataActions = canUserAddCollection || canUserAddDataset

  if (isLoadingCollection) {
    return <CollectionSkeleton />
  }

  if (!isLoadingCollection && !collection) {
    return <NotFoundPage dvObjectNotFoundType="collection" />
  }

  return (
    <Row>
      <Col>
        {!collection ? (
          <CollectionSkeleton />
        ) : (
          <>
            <BreadcrumbsGenerator hierarchy={collection.hierarchy} />
            <CollectionInfo collection={collection} />

            {created && <CreatedAlert />}

            {accountCreated && <AccountCreatedAlert />}

            {previousPathIsHomepage &&
            /* istanbul ignore next */ CollectionHelper.isRootCollection(
              collection.hierarchy
            ) ? /* istanbul ignore next */ null : (
              <FeaturedItems
                collectionId={collection.id}
                className={styles['featured-items-spacing']}
                withLoadingSkeleton={false}
              />
            )}

            <div className={styles['metrics-actions-container']}>
              <div className={styles.metrics}></div>
              <div className={styles['right-content']}>
                <ContactButton
                  toContactName={collection.name}
                  contactObjectType="collection"
                  id={collection.id}
                  contactRepository={contactRepository}
                />

                <ShareCollectionButton />

                {(canUserPublishCollection || canUserEditCollection) && (
                  <ButtonGroup>
                    {!collection?.isReleased && canUserPublishCollection && (
                      <PublishCollectionButton
                        repository={collectionRepository}
                        collectionId={collection.id}
                        refetchCollection={refetchCollection}
                      />
                    )}

                    {user?.superuser &&
                      !CollectionHelper.isRootCollection(collection.hierarchy) && (
                        <LinkCollectionDropdown
                          collectionId={collection.id}
                          collectionName={collection.name}
                        />
                      )}

                    {canUserEditCollection && (
                      <EditCollectionDropdown
                        collection={collection}
                        canUserDeleteCollection={canUserDeleteCollection}
                      />
                    )}
                  </ButtonGroup>
                )}
              </div>
            </div>

            <CollectionItemsPanel
              key={collection.id}
              collectionId={collection.id}
              collectionQueryParams={collectionQueryParams}
              addDataSlot={
                showAddDataActions ? (
                  <AddDataActionsButton
                    collectionId={collection.id}
                    canAddCollection={canUserAddCollection}
                    canAddDataset={canUserAddDataset}
                  />
                ) : null
              }
            />
          </>
        )}
      </Col>
    </Row>
  )
}
