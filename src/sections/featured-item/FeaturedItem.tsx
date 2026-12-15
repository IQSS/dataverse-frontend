import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert } from '@iqss/dataverse-design-system'
import { CustomFeaturedItem } from '@/collection/domain/models/FeaturedItem'
import { useGetFeaturedItems } from '../collection/useGetFeaturedItems'
import { AppLoader } from '../shared/layout/app-loader/AppLoader'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { FeaturedItemView } from './featured-item-view/FeaturedItemView'
import { useCollection } from '../collection/useCollection'
import { useCollectionRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'

interface FeaturedItemProps {
  parentCollectionIdFromParams: string
  featuredItemId: string
}

export const FeaturedItem = ({
  parentCollectionIdFromParams,
  featuredItemId
}: FeaturedItemProps) => {
  const { collectionRepository } = useCollectionRepositories()
  const { setIsLoading } = useLoading()
  const { t } = useTranslation('featuredItem')

  const {
    featuredItems,
    isLoading: isLoadingFeaturedItems,
    error
  } = useGetFeaturedItems(collectionRepository, parentCollectionIdFromParams)

  const { collection, isLoading: isLoadingCollection } = useCollection(
    collectionRepository,
    parentCollectionIdFromParams
  )
  const featuredItemFoundById = featuredItems?.find(
    (featuredItem) => featuredItem.id === Number(featuredItemId)
  )
  useDocumentTitle(t('pageTitle'), {
    parentTitle: collection?.name,
    useRootFallback: true,
    enabled:
      !isLoadingFeaturedItems &&
      !isLoadingCollection &&
      !error &&
      Boolean(featuredItemFoundById) &&
      Boolean(collection)
  })

  useEffect(() => {
    if (!isLoadingFeaturedItems && !isLoadingCollection) {
      setIsLoading(false)
    }
  }, [isLoadingFeaturedItems, isLoadingCollection, setIsLoading])

  if (isLoadingFeaturedItems || isLoadingCollection) {
    return <AppLoader />
  }

  if (error || !featuredItems || !featuredItemFoundById || !collection) {
    return (
      <Alert variant="danger" dismissible={false}>
        {t('error')}
      </Alert>
    )
  }

  // TODO: Add in next iteration when we actually have featured items differentiated by type
  //   if (featuredItemFoundById.type !== FeaturedItemType.CUSTOM) {
  //     return (
  //       <Alert variant="danger" dismissible={false}>
  //         This page is only for custom featured items.
  //       </Alert>
  //     )
  //   }

  return (
    <FeaturedItemView
      featuredItem={featuredItemFoundById as CustomFeaturedItem}
      showBreadcrumbs
      collectionHierarchy={collection.hierarchy}
    />
  )
}
