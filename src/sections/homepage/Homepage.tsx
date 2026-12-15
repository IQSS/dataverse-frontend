import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { DataverseHubRepository } from '@/dataverse-hub/domain/repositories/DataverseHubRepository'
import { SearchRepository } from '@/search/domain/repositories/SearchRepository'
import { useGetSearchServices } from '@/search/domain/hooks/useGetSearchServices'
import { useCollection } from '../collection/useCollection'
import { useRootCollection } from '@/shared/contexts/root-collection/RootCollectionProvider'
import { useDocumentTitle, setDefaultInstallationName } from '../../shared/hooks/useDocumentTitle'
import { FeaturedItems } from '../collection/featured-items/FeaturedItems'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { AppLoader } from '../shared/layout/app-loader/AppLoader'
import { SearchInput } from './search-input/SearchInput'
import { Metrics } from './metrics/Metrics'
import { Usage } from './usage/Usage'
import styles from './Homepage.module.scss'
import { useCollectionRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'

interface HomepageProps {
  dataverseHubRepository: DataverseHubRepository
  searchRepository: SearchRepository
}

export const Homepage = ({ dataverseHubRepository, searchRepository }: HomepageProps) => {
  const { collectionRepository } = useCollectionRepositories()
  const { rootCollection, isLoadingRootCollection, hasRootCollectionProvider } = useRootCollection()
  const { collection: fallbackCollection, isLoading: isLoadingFallbackCollection } = useCollection(
    collectionRepository,
    undefined,
    !hasRootCollectionProvider
  )
  const collection = hasRootCollectionProvider ? rootCollection : fallbackCollection
  const isLoadingCollection = hasRootCollectionProvider
    ? isLoadingRootCollection
    : isLoadingFallbackCollection
  useEffect(() => {
    if (!hasRootCollectionProvider && collection?.name) {
      setDefaultInstallationName(collection.name)
    }
  }, [hasRootCollectionProvider, collection?.name])
  useDocumentTitle(collection?.name, { enabled: !isLoadingCollection && Boolean(collection) })
  const { searchServices, isLoadingSearchServices } = useGetSearchServices({
    searchRepository,
    autoFetch: true
  })
  const { setIsLoading } = useLoading()
  const { t } = useTranslation('homepage')

  useEffect(() => {
    if (!isLoadingCollection && !isLoadingSearchServices) {
      setIsLoading(false)
    }
  }, [setIsLoading, isLoadingCollection, isLoadingSearchServices])

  if (isLoadingCollection || isLoadingSearchServices) {
    return <AppLoader />
  }

  return (
    <section className={styles['section-wrapper']}>
      <div className={styles['usage-wrapper']}>
        <Usage collectionId={collection?.id as string} />
      </div>

      <div className={styles['middle-search-cta-wrapper']}>
        <SearchInput searchServices={searchServices} />
        <Link to="/collections" className="btn btn-secondary">
          {t('browseCollections')}
        </Link>
      </div>

      {collection && (
        <>
          <div className={styles['featured-items-wrapper']}>
            <FeaturedItems collectionId={collection.id} withLoadingSkeleton={true} />
          </div>
        </>
      )}

      <div className={styles['metrics-wrapper']}>
        <Metrics dataverseHubRepository={dataverseHubRepository} />
      </div>
    </section>
  )
}

export default Homepage
