import { useCallback, useEffect, useRef, useState } from 'react'
import { ReadError } from '@iqss/dataverse-client-javascript'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { Collection } from '@/collection/domain/models/Collection'
import { getCollectionById } from '@/collection/domain/useCases/getCollectionById'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { getGuestbooksByCollectionId } from '@/guestbooks/domain/useCases/getGuestbooksByCollectionId'
import { JSDataverseReadErrorHandler } from '@/shared/helpers/JSDataverseReadErrorHandler'

interface UseGetGuestbooksByCollectionIdProps {
  guestbookRepository: GuestbookRepository
  collectionRepository?: CollectionRepository
  collectionIdOrAlias?: number | string
  autoFetch?: boolean
  includeStats?: boolean
  includeInherited?: boolean
}

export const useGetGuestbooksByCollectionId = ({
  guestbookRepository,
  collectionRepository,
  collectionIdOrAlias,
  autoFetch = true,
  includeStats = false,
  includeInherited = false
}: UseGetGuestbooksByCollectionIdProps) => {
  const [guestbooks, setGuestbooks] = useState<Guestbook[]>([])
  const [isLoadingGuestbooksByCollectionId, setIsLoadingGuestbooksByCollectionId] =
    useState<boolean>(autoFetch)
  const [errorGetGuestbooksByCollectionId, setErrorGetGuestbooksByCollectionId] = useState<
    string | null
  >(null)
  const latestRequestId = useRef(0)

  const fetchGuestbooksByCollectionId = useCallback(async () => {
    const requestId = ++latestRequestId.current
    if (collectionIdOrAlias === undefined) {
      setGuestbooks([])
      setIsLoadingGuestbooksByCollectionId(false)
      setErrorGetGuestbooksByCollectionId(null)
      return
    }

    setIsLoadingGuestbooksByCollectionId(true)
    setErrorGetGuestbooksByCollectionId(null)

    try {
      let includeParentGuestbooks = includeInherited
      let collection: Collection | undefined
      if (includeInherited && collectionRepository) {
        collection = await getCollectionById(collectionRepository, String(collectionIdOrAlias))
        includeParentGuestbooks = collection.guestbookRoot !== true
        if (requestId !== latestRequestId.current) {
          return
        }
      }

      const fetchedGuestbooks = await getGuestbooksByCollectionId(
        guestbookRepository,
        collectionIdOrAlias,
        includeStats,
        includeParentGuestbooks
      )
      if (requestId !== latestRequestId.current) {
        return
      }
      let availableGuestbooks = Array.isArray(fetchedGuestbooks) ? fetchedGuestbooks : []
      if (
        includeParentGuestbooks &&
        collection?.guestbookRoot === false &&
        collectionRepository &&
        availableGuestbooks.some((guestbook) => guestbook.dataverseId !== collection.numericId)
      ) {
        let ancestor = collection.hierarchy.parent
        if (ancestor?.parent) {
          const allowedCollectionIds = new Set([collection.numericId])
          while (ancestor?.parent) {
            const ancestorCollection = await getCollectionById(collectionRepository, ancestor.id)
            if (requestId !== latestRequestId.current) {
              return
            }
            allowedCollectionIds.add(ancestorCollection.numericId)
            if (ancestorCollection.guestbookRoot === true) {
              availableGuestbooks = availableGuestbooks.filter((guestbook) =>
                allowedCollectionIds.has(guestbook.dataverseId)
              )
              break
            }
            ancestor = ancestor.parent
          }
        }
      }
      setGuestbooks(availableGuestbooks)
    } catch (err) {
      if (requestId !== latestRequestId.current) {
        return
      }
      setGuestbooks([])
      if (err instanceof ReadError) {
        const error = new JSDataverseReadErrorHandler(err)
        const formattedError =
          error.getReasonWithoutStatusCode() ?? /* istanbul ignore next */ error.getErrorMessage()
        setErrorGetGuestbooksByCollectionId(formattedError)
      } else {
        setErrorGetGuestbooksByCollectionId(
          'Something went wrong getting guestbooks by collection id. Try again later.'
        )
      }
    } finally {
      if (requestId === latestRequestId.current) {
        setIsLoadingGuestbooksByCollectionId(false)
      }
    }
  }, [
    collectionIdOrAlias,
    collectionRepository,
    guestbookRepository,
    includeInherited,
    includeStats
  ])

  useEffect(() => {
    if (autoFetch) {
      void fetchGuestbooksByCollectionId()
    }
    return () => {
      latestRequestId.current += 1
    }
  }, [autoFetch, fetchGuestbooksByCollectionId])

  return {
    guestbooks,
    isLoadingGuestbooksByCollectionId,
    errorGetGuestbooksByCollectionId,
    fetchGuestbooksByCollectionId
  }
}
