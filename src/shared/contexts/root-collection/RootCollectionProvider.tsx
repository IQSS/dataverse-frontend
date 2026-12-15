import { createContext, PropsWithChildren, useContext, useEffect } from 'react'
import { Collection } from '@/collection/domain/models/Collection'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { useCollection } from '@/sections/collection/useCollection'
import { setDefaultInstallationName } from '@/shared/hooks/useDocumentTitle'

interface RootCollectionContextProps {
  rootCollection: Collection | undefined
  isLoadingRootCollection: boolean
  refreshRootCollection: () => void
  hasRootCollectionProvider: boolean
}

export const RootCollectionContext = createContext<RootCollectionContextProps>({
  rootCollection: undefined,
  isLoadingRootCollection: false,
  refreshRootCollection: () => undefined,
  hasRootCollectionProvider: false
})

interface RootCollectionProviderProps {
  collectionRepository: CollectionRepository
}

export function RootCollectionProvider({
  collectionRepository,
  children
}: PropsWithChildren<RootCollectionProviderProps>) {
  const {
    collection: rootCollection,
    isLoading: isLoadingRootCollection,
    refetchCollection: refreshRootCollection
  } = useCollection(collectionRepository)

  useEffect(() => {
    if (rootCollection?.name) {
      setDefaultInstallationName(rootCollection.name)
    }
  }, [rootCollection?.name])

  return (
    <RootCollectionContext.Provider
      value={{
        rootCollection,
        isLoadingRootCollection,
        refreshRootCollection,
        hasRootCollectionProvider: true
      }}>
      {children}
    </RootCollectionContext.Provider>
  )
}

export const useRootCollection = () => useContext(RootCollectionContext)
