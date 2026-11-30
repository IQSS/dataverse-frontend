import { useCallback, useEffect, useRef, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Alert, Button, Modal } from '@iqss/dataverse-design-system'
import { type NavigateFunction, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { GuestbookDTO } from '@/guestbooks/domain/useCases/DTOs/GuestbookDTO'
import { getGuestbookResponsesByGuestbookId } from '@/guestbooks/domain/useCases/getGuestbookResponsesByGuestbookId'
import { RouteWithParams } from '@/sections/Route.enum'
import { useCollection } from '@/sections/collection/useCollection'
import { NotFoundPage } from '@/sections/not-found-page/NotFoundPage'
import { BreadcrumbsGenerator } from '@/sections/shared/hierarchy/BreadcrumbsGenerator'
import { useLoading } from '@/shared/contexts/loading/LoadingContext'
import { useGetGuestbookById } from '@/sections/dataset/dataset-guestbook/useGetGuestbookById'
import { useGuestbookRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { GuestbookSkeleton } from '../GuestbookSkeleton'
import { GuestbookForm } from '../guestbook-form/GuestbookForm'
import { useEditGuestbook } from './useEditGuestbook'

interface EditGuestbookProps {
  collectionId: string
  guestbookId: number
  collectionRepository: CollectionRepository
}

export const EditGuestbook = (props: EditGuestbookProps) => (
  <EditGuestbookPage key={`${props.collectionId}:${props.guestbookId}`} {...props} />
)

const EditGuestbookPage = ({
  collectionId,
  guestbookId,
  collectionRepository
}: EditGuestbookProps) => {
  const { t } = useTranslation('guestbooks')
  const { t: tShared } = useTranslation('shared')
  const navigate: NavigateFunction = useNavigate()
  const { guestbookRepository } = useGuestbookRepositories()
  const { setIsLoading } = useLoading()
  const { collection, isLoading } = useCollection(collectionRepository, collectionId)
  const { guestbook, isLoadingGuestbook, errorGetGuestbook } = useGetGuestbookById({
    guestbookRepository,
    guestbookId
  })
  const [hasResponses, setHasResponses] = useState(false)
  const [isCheckingResponses, setIsCheckingResponses] = useState(true)
  const [errorCheckingResponses, setErrorCheckingResponses] = useState(false)
  const [pendingGuestbookDTO, setPendingGuestbookDTO] = useState<GuestbookDTO | null>(null)
  const isActive = useRef(true)
  const isSubmitting = useRef(true)
  const guestbooksGuideUrl =
    'https://guides.dataverse.org/en/latest/user/dataverse-management.html#dataset-guestbooks'
  const navigateToGuestbooks = () => navigate(RouteWithParams.GUESTBOOKS(collectionId))
  const { isEditingGuestbook, errorEditingGuestbook, handleEditGuestbook } = useEditGuestbook({
    guestbookRepository,
    onSuccessfulEdit: () => {
      if (isActive.current) {
        toast.success(t('alerts.updated'))
        navigateToGuestbooks()
      }
    }
  })
  const isLoadingData = isLoading || isLoadingGuestbook

  const checkForResponses = useCallback(async () => {
    const { guestbookResponses, totalGuestbookResponseCount } =
      await getGuestbookResponsesByGuestbookId(guestbookRepository, guestbookId, 1, 0)

    if (totalGuestbookResponseCount > 0 || guestbookResponses?.length > 0) {
      return true
    }

    if (totalGuestbookResponseCount !== 0) {
      throw new Error('Missing guestbook response count')
    }

    return false
  }, [guestbookRepository, guestbookId])

  useEffect(() => {
    let cancelled = false
    isActive.current = true

    const loadResponsePresence = async () => {
      try {
        const responsesFound = await checkForResponses()
        if (!cancelled) {
          setHasResponses(responsesFound)
          setErrorCheckingResponses(false)
        }
      } catch {
        if (!cancelled) {
          setErrorCheckingResponses(true)
        }
      } finally {
        if (!cancelled) {
          setIsCheckingResponses(false)
          isSubmitting.current = false
        }
      }
    }

    void loadResponsePresence()

    return () => {
      cancelled = true
      isActive.current = false
    }
  }, [checkForResponses])

  useEffect(() => {
    setIsLoading(isLoadingData)
  }, [isLoadingData, setIsLoading])

  const handleSubmit = async (guestbookDTO: GuestbookDTO) => {
    if (isSubmitting.current || pendingGuestbookDTO) {
      return
    }

    isSubmitting.current = true
    setIsCheckingResponses(true)
    setErrorCheckingResponses(false)

    try {
      const responsesFound = await checkForResponses()
      if (!isActive.current) {
        return
      }

      setHasResponses(responsesFound)
      setIsCheckingResponses(false)
      if (responsesFound) {
        setPendingGuestbookDTO(guestbookDTO)
      } else {
        await handleEditGuestbook(guestbookId, guestbookDTO)
      }
    } catch {
      if (isActive.current) {
        setErrorCheckingResponses(true)
      }
    } finally {
      if (isActive.current) {
        setIsCheckingResponses(false)
        isSubmitting.current = false
      }
    }
  }

  const handleConfirmSave = async () => {
    if (!pendingGuestbookDTO || isSubmitting.current) {
      return
    }

    isSubmitting.current = true
    setPendingGuestbookDTO(null)
    try {
      await handleEditGuestbook(guestbookId, pendingGuestbookDTO)
    } finally {
      if (isActive.current) {
        isSubmitting.current = false
      }
    }
  }

  if (!isLoading && !collection) {
    return <NotFoundPage dvObjectNotFoundType="collection" />
  }

  if (!isLoadingGuestbook && !guestbook && errorGetGuestbook === null) {
    return <NotFoundPage />
  }

  if (isLoadingData || !collection || (!guestbook && errorGetGuestbook === null)) {
    return <GuestbookSkeleton />
  }

  return (
    <section>
      <BreadcrumbsGenerator
        hierarchy={collection.hierarchy}
        withActionItem
        actionItemText={t('edit.title')}
        actionItems={[
          {
            text: t('title'),
            url: RouteWithParams.GUESTBOOKS(collectionId)
          },
          {
            text: t('edit.title')
          }
        ]}
      />

      <Alert variant="info" dismissible={false}>
        <Trans
          t={t}
          i18nKey="create.info"
          components={{
            anchor: <a href={guestbooksGuideUrl} target="_blank" rel="noreferrer" />
          }}
        />
      </Alert>

      {errorGetGuestbook && <Alert variant="danger">{errorGetGuestbook}</Alert>}
      {errorEditingGuestbook && <Alert variant="danger">{errorEditingGuestbook}</Alert>}
      {errorCheckingResponses && (
        <Alert variant="danger" dismissible={false}>
          {t('errors.checkGuestbookResponses')}
        </Alert>
      )}
      {hasResponses && (
        <Alert variant="warning" dismissible={false}>
          <p>{t('edit.responsesWarning')}</p>
          {t('edit.confirmationNotPreservation')}
        </Alert>
      )}

      {guestbook && (
        <GuestbookForm
          initialGuestbook={guestbook}
          isSubmitting={isCheckingResponses || isEditingGuestbook || pendingGuestbookDTO !== null}
          submitButtonText={tShared('saveChanges')}
          cancelButtonText={tShared('cancel')}
          onSubmit={handleSubmit}
          onCancel={navigateToGuestbooks}
        />
      )}
      <Modal
        show={pendingGuestbookDTO !== null}
        onHide={() => setPendingGuestbookDTO(null)}
        centered
        ariaLabel={t('edit.confirmSaveTitle')}>
        <Modal.Header>
          <Modal.Title>{t('edit.confirmSaveTitle')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p>{t('edit.confirmSaveMessage')}</p>
          {t('edit.confirmationNotPreservation')}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" type="button" onClick={() => setPendingGuestbookDTO(null)}>
            {tShared('cancel')}
          </Button>
          <Button variant="danger" type="button" onClick={handleConfirmSave}>
            {t('edit.saveAnyway')}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}
