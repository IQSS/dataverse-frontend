import { useMemo, useState } from 'react'
import { getCollectionItems } from '@/collection/domain/useCases/getCollectionItems'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import {
  CollectionItem,
  CollectionItemsFacet,
  CollectionItemSubset,
  CountPerObjectType
} from '@/collection/domain/models/CollectionItemSubset'
import { CollectionItemsPaginationInfo } from '@/collection/domain/models/CollectionItemsPaginationInfo'
import { CollectionSearchCriteria } from '@/collection/domain/models/CollectionSearchCriteria'
import { CollectionItemsQueryParams } from '@/collection/domain/models/CollectionItemsQueryParams'

export const NO_COLLECTION_ITEMS = 0

type UseGetAccumulatedItemsReturnType = {
  isLoadingItems: boolean
  accumulatedItems: CollectionItem[]
  facets: CollectionItemsFacet[]
  countPerObjectType?: CountPerObjectType
  totalAvailable: number | undefined
  hasNextPage: boolean
  error: string | null
  loadMore: (
    paginationInfo: CollectionItemsPaginationInfo,
    criteria: CollectionSearchCriteria,
    resetAccumulated?: boolean
  ) => Promise<number | undefined>
  isEmptyItems: boolean
  areItemsAvailable: boolean
  accumulatedCount: number
}

type UseGetAccumulatedItemsParams = {
  collectionRepository: CollectionRepository
  collectionId: string
}

export const useGetAccumulatedItems = ({
  collectionRepository,
  collectionId
}: UseGetAccumulatedItemsParams): UseGetAccumulatedItemsReturnType => {
  const [isLoadingItems, setIsLoadingItems] = useState(false)
  const [accumulatedItems, setAccumulatedItems] = useState<CollectionItem[]>([])
  const [facets, setFacets] = useState<CollectionItemsFacet[]>([])
  const [countPerObjectType, setCountPerObjectType] = useState<CountPerObjectType | undefined>(
    undefined
  )

  const [hasNextPage, setHasNextPage] = useState<boolean>(true)
  const [totalAvailable, setTotalAvailable] = useState<number | undefined>(undefined)
  const [error, setError] = useState<string | null>(null)

  const isEmptyItems = useMemo(() => totalAvailable === NO_COLLECTION_ITEMS, [totalAvailable])
  const areItemsAvailable = useMemo(() => {
    return typeof totalAvailable === 'number' && totalAvailable > NO_COLLECTION_ITEMS && !error
  }, [totalAvailable, error])
  const accumulatedCount = useMemo(() => accumulatedItems.length, [accumulatedItems])

  const loadMore = async (
    pagination: CollectionItemsPaginationInfo,
    searchCriteria: CollectionSearchCriteria,
    resetAccumulated = false
  ): Promise<number | undefined> => {
    setIsLoadingItems(true)

    const searchServiceFromSessionStorage: string | undefined =
      sessionStorage.getItem(CollectionItemsQueryParams.SEARCH_SERVICE) ?? undefined

    const shouldRequestTypeCounts = pagination.page === 1

    try {
      const { items, facets, totalItemCount, countPerObjectType } = await loadNextItems(
        collectionRepository,
        collectionId,
        pagination,
        searchCriteria,
        searchServiceFromSessionStorage,
        shouldRequestTypeCounts
      )

      const newAccumulatedItems = !resetAccumulated ? [...accumulatedItems, ...items] : items

      setAccumulatedItems(newAccumulatedItems)

      setFacets(facets)

      if (shouldRequestTypeCounts || countPerObjectType !== undefined) {
        setCountPerObjectType(countPerObjectType)
      }

      setTotalAvailable(totalItemCount)

      const isNextPage = !resetAccumulated
        ? newAccumulatedItems.length < totalItemCount
        : items.length < totalItemCount

      setHasNextPage(isNextPage)

      if (!isNextPage) {
        setIsLoadingItems(false)

        // External search is not working properly for pagination or types, for now we remove the ext search service selected once the user loads all pages.
        if (searchServiceFromSessionStorage) {
          sessionStorage.removeItem(CollectionItemsQueryParams.SEARCH_SERVICE)
        }
      }

      return totalItemCount
    } catch (err) {
      const errorMessage =
        err instanceof Error && err.message
          ? err.message
          : 'Something went wrong getting the collection items'
      setError(errorMessage)
    } finally {
      setIsLoadingItems(false)
    }
  }

  return {
    isLoadingItems,
    accumulatedItems,
    facets,
    countPerObjectType,
    totalAvailable,
    hasNextPage,
    error,
    loadMore,
    isEmptyItems,
    areItemsAvailable,
    accumulatedCount
  }
}

async function loadNextItems(
  collectionRepository: CollectionRepository,
  collectionId: string,
  paginationInfo: CollectionItemsPaginationInfo,
  searchCriteria: CollectionSearchCriteria,
  searchService?: string,
  showTypeCounts?: boolean
): Promise<CollectionItemSubset> {
  return getCollectionItems(
    collectionRepository,
    collectionId,
    paginationInfo,
    searchCriteria,
    searchService,
    showTypeCounts
  ).catch((err: Error) => {
    throw new Error(err.message)
  })
}
