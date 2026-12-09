import { CollectionRepository } from '../../collection/domain/repositories/CollectionRepository'
import { CollectionMother } from '../../../tests/component/collection/domain/models/CollectionMother'
import { Collection } from '../../collection/domain/models/Collection'
import { FakerHelper } from '../../../tests/component/shared/FakerHelper'
import { CollectionDTO } from '../../collection/domain/useCases/DTOs/CollectionDTO'
import { CollectionFacet } from '../../collection/domain/models/CollectionFacet'
import { CollectionFacetMother } from '../../../tests/component/collection/domain/models/CollectionFacetMother'
import { CollectionUserPermissions } from '../../collection/domain/models/CollectionUserPermissions'
import { CollectionItemsPaginationInfo } from '@/collection/domain/models/CollectionItemsPaginationInfo'
import { CollectionItemSubset } from '@/collection/domain/models/CollectionItemSubset'
import { CollectionSearchCriteria } from '@/collection/domain/models/CollectionSearchCriteria'
import { CollectionItemsMother } from '../../../tests/component/collection/domain/models/CollectionItemsMother'
import { CollectionItemType } from '@/collection/domain/models/CollectionItemType'
import { FeaturedItem } from '@/collection/domain/models/FeaturedItem'
import { FeaturedItemsDTO } from '@/collection/domain/useCases/DTOs/FeaturedItemsDTO'
import { FeaturedItemMother } from '@tests/component/collection/domain/models/FeaturedItemMother'
import { MyDataCollectionItemSubset } from '@/collection/domain/models/MyDataCollectionItemSubset'
import { CollectionSummary } from '@/collection/domain/models/CollectionSummary'
import { LinkingObjectType } from '@/collection/domain/useCases/getCollectionsForLinking'
import { CollectionSummaryMother } from '@tests/component/collection/domain/models/CollectionSummaryMother'
import { CollectionLinks } from '@/collection/domain/models/CollectionLinks'
import { AllowedStorageDrivers } from '@/collection/domain/models/AllowedStorageDrivers'
import { StorageDriver } from '@/collection/domain/models/StorageDriver'

export class CollectionMockRepository implements CollectionRepository {
  getById(_id?: string): Promise<Collection> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(CollectionMother.createRealistic())
      }, FakerHelper.loadingTimout())
    })
  }

  create(_collection: CollectionDTO, _hostCollection?: string): Promise<number> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(1)
      }, FakerHelper.loadingTimout())
    })
  }

  delete(_collectionIdOrAlias: number | string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getFacets(_collectionIdOrAlias: number | string): Promise<CollectionFacet[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(CollectionFacetMother.createFacets())
      }, FakerHelper.loadingTimout())
    })
  }

  getUserPermissions(_collectionIdOrAlias: number | string): Promise<CollectionUserPermissions> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(CollectionMother.createUserPermissions())
      }, FakerHelper.loadingTimout())
    })
  }

  getItems(
    _collectionId: string,
    paginationInfo: CollectionItemsPaginationInfo,
    searchCriteria?: CollectionSearchCriteria
  ): Promise<CollectionItemSubset> {
    const numberOfCollections = Math.floor(paginationInfo.pageSize / 3)
    const numberOfDatasets = Math.floor(paginationInfo.pageSize / 3)
    const numberOfFiles = paginationInfo.pageSize - numberOfCollections - numberOfDatasets

    const items = CollectionItemsMother.createItems({
      numberOfCollections,
      numberOfDatasets,
      numberOfFiles
    })

    const facets = CollectionItemsMother.createItemsFacets()

    const isDefaultSelected =
      searchCriteria?.itemTypes?.length === 2 &&
      searchCriteria?.itemTypes?.includes(CollectionItemType.COLLECTION) &&
      searchCriteria?.itemTypes?.includes(CollectionItemType.DATASET)

    const filteredByTypeItems = items.filter((item) =>
      searchCriteria?.itemTypes?.includes(item.type)
    )

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          items: filteredByTypeItems,
          facets: facets,
          totalItemCount: isDefaultSelected ? 6 : 200, // This is a fake number, its big so we can always scroll to load more items for the story
          countPerObjectType: {
            collections: numberOfCollections,
            datasets: numberOfDatasets,
            files: numberOfFiles
          }
        })
      }, FakerHelper.loadingTimout())
    })
  }
  getMyDataItems(
    _roleIds: number[],
    collectionItemTypes: CollectionItemType[],
    _publicationStatuses: string[],
    paginationInfo?: CollectionItemsPaginationInfo,
    _searchText?: string,
    _otherUserName?: string
  ): Promise<MyDataCollectionItemSubset> {
    const limit = paginationInfo?.pageSize ?? 10
    const numberOfCollections = Math.floor(limit / 3)
    const numberOfDatasets = Math.floor(limit / 3)
    const numberOfFiles = limit - numberOfCollections - numberOfDatasets

    const items = CollectionItemsMother.createItems({
      numberOfCollections,
      numberOfDatasets,
      numberOfFiles,
      includeUserRoles: true
    })

    const publicationStatusCounts = CollectionItemsMother.createMyDataPublicationCounts()

    const isDefaultSelected =
      collectionItemTypes?.length === 2 &&
      collectionItemTypes?.includes(CollectionItemType.COLLECTION) &&
      collectionItemTypes?.includes(CollectionItemType.DATASET)

    const filteredByTypeItems = items.filter((item) => collectionItemTypes?.includes(item.type))

    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          items: filteredByTypeItems,
          publicationStatusCounts: publicationStatusCounts,
          totalItemCount: isDefaultSelected ? 6 : 200, // This is a fake number, its big so we can always scroll to load more items for the story
          countPerObjectType: {
            collections: numberOfCollections,
            datasets: numberOfDatasets,
            files: numberOfFiles
          }
        })
      }, FakerHelper.loadingTimout())
    })
  }
  publish(_persistentId: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  edit(_collectionIdOrAlias: string, _updatedCollection: CollectionDTO): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getFeaturedItems(_collectionIdOrAlias?: number | string): Promise<FeaturedItem[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([])
      })
    })
  }

  updateFeaturedItems(
    _collectionId: string,
    _featuredItemsDTO: FeaturedItemsDTO
  ): Promise<FeaturedItem[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(FeaturedItemMother.createFeaturedItems())
      }, FakerHelper.loadingTimout())
    })
  }

  deleteFeaturedItems(_collectionIdOrAlias: number | string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  deleteFeaturedItem(_featuredItemId: number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getForLinking(
    _objectType: LinkingObjectType,
    _id: number | string,
    searchTerm?: string
  ): Promise<CollectionSummary[]> {
    return new Promise((resolve) => {
      const items = CollectionSummaryMother.createManyRealistic(5)
      const filteredItems = items.filter((item) =>
        searchTerm ? item.displayName.includes(searchTerm) : true
      )
      setTimeout(() => {
        resolve(filteredItems)
      }, FakerHelper.loadingTimout())
    })
  }

  getForUnlinking(
    _objectType: LinkingObjectType,
    _id: number | string,
    searchTerm?: string
  ): Promise<CollectionSummary[]> {
    return new Promise((resolve) => {
      const items = CollectionSummaryMother.createManyRealistic(5)
      const filteredItems = items.filter((item) =>
        searchTerm ? item.displayName.includes(searchTerm) : true
      )
      setTimeout(() => {
        resolve(filteredItems)
      }, FakerHelper.loadingTimout())
    })
  }

  link(
    _linkedCollectionIdOrAlias: number | string,
    _linkingCollectionIdOrAlias: number | string
  ): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getLinks(_collectionIdOrAlias: number | string): Promise<CollectionLinks> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          linkedCollections: CollectionSummaryMother.createManyRealistic(2),
          collectionsLinkingToThis: CollectionSummaryMother.createManyRealistic(2),
          linkedDatasets: [
            { persistentId: 'doi:10.1234/linked1', title: 'Linked Dataset 1' },
            { persistentId: 'doi:10.1234/linked2', title: 'Linked Dataset 2' }
          ]
        })
      }, FakerHelper.loadingTimout())
    })
  }

  getAllowedStorageDrivers(_collectionIdOrAlias: number | string): Promise<AllowedStorageDrivers> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ S3: 'S3' })
      }, FakerHelper.loadingTimout())
    })
  }

  getStorageDriver(
    _collectionIdOrAlias: number | string,
    _getEffective?: boolean
  ): Promise<StorageDriver | undefined> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          name: 's3',
          type: 's3',
          label: 'S3',
          directUpload: true,
          directDownload: true,
          uploadOutOfBand: false
        })
      }, FakerHelper.loadingTimout())
    })
  }

  setStorageDriver(_collectionIdOrAlias: number | string, _driverLabel: string): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('Storage driver updated.')
      }, FakerHelper.loadingTimout())
    })
  }

  deleteStorageDriver(_collectionIdOrAlias: number | string): Promise<string> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve('Storage driver deleted.')
      }, FakerHelper.loadingTimout())
    })
  }
}
