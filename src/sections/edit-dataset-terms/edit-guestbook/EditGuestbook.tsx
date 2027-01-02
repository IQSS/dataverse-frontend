import { startTransition, useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Button, Col, Form, Row, Spinner } from '@iqss/dataverse-design-system'
import { Trans, useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { useGetGuestbooksByCollectionId } from '@/sections/guestbooks/useGetGuestbooksByCollectionId'
import { useAssignDatasetGuestbook } from './useAssignDatasetGuestbook'
import { useRemoveDatasetGuestbook } from './useRemoveDatasetGuestbook'
import { useDataset } from '../../dataset/DatasetContext'
import { PreviewGuestbookModal } from '@/sections/guestbooks/preview-modal/PreviewGuestbookModal'
import { buildDatasetTermsReturnUrl } from '../datasetTermsNavigation'
import { useGuestbookRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { useGetGuestbookById } from '@/sections/dataset/dataset-guestbook/useGetGuestbookById'
import { QueryParamKey } from '@/sections/Route.enum'
import styles from './EditGuestbook.module.scss'

interface EditGuestbookProps {
  onPreview?: () => void
  onFormStateChange?: (isDirty: boolean) => void
}

export function EditGuestbook({ onPreview, onFormStateChange }: EditGuestbookProps) {
  const { guestbookRepository } = useGuestbookRepositories()
  const { t } = useTranslation('dataset')
  const { t: tShared } = useTranslation('shared')
  // undefined: selection not initialized yet. null: the user explicitly cleared
  // the selection. A number: the selected guestbook id, which may be the
  // dataset's current assignment even when it is not among the selectable
  // options, so that saving without touching the editor preserves it.
  const [selectedGuestbookId, setSelectedGuestbookId] = useState<number | null | undefined>(
    undefined
  )
  // Whether the user has edited the selection. Until they do, the selection
  // follows the dataset's current assignment, so a refresh that brings in an
  // assignment cannot turn the initial null into an explicit clear. Once
  // they edit, their selection (including a deliberate clear) is kept.
  const [hasUserEditedSelection, setHasUserEditedSelection] = useState(false)
  const [previewGuestbook, setPreviewGuestbook] = useState<Guestbook | undefined>(undefined)
  const { dataset, refreshDataset } = useDataset()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const viewedVersion = searchParams.get(QueryParamKey.VERSION) ?? undefined
  const collectionIdOrAlias = dataset?.parentCollectionNode?.id
  const collectionName = dataset?.parentCollectionNode?.name ?? ''
  const includeInheritedGuestbooks = Boolean(dataset?.parentCollectionNode?.parent)
  //TODO: we should add includeInheritedGuestbooks boolean to dataset api response

  const navigateToDatasetView = useCallback(() => {
    if (!dataset) return

    navigate(buildDatasetTermsReturnUrl(dataset, viewedVersion))
  }, [dataset, navigate, viewedVersion])

  const handleCancel = () => {
    navigateToDatasetView()
  }

  const { guestbooks, isLoadingGuestbooksByCollectionId, errorGetGuestbooksByCollectionId } =
    useGetGuestbooksByCollectionId({
      guestbookRepository,
      collectionIdOrAlias,
      includeInherited: includeInheritedGuestbooks
    })
  const enabledGuestbooks = useMemo(
    () => guestbooks.filter((guestbook) => guestbook.enabled),
    [guestbooks]
  )
  const {
    handleAssignDatasetGuestbook,
    isLoadingAssignDatasetGuestbook,
    errorAssignDatasetGuestbook
  } = useAssignDatasetGuestbook({
    guestbookRepository,
    onSuccessfulAssignDatasetGuestbook: () => {
      toast.success(t('alerts.termsUpdated.alertText'))
      refreshDataset()
      navigateToDatasetView()
    }
  })
  const {
    handleRemoveDatasetGuestbook,
    isLoadingRemoveDatasetGuestbook,
    errorRemoveDatasetGuestbook
  } = useRemoveDatasetGuestbook({
    guestbookRepository,
    onSuccessfulRemoveDatasetGuestbook: () => {
      toast.success(t('alerts.termsUpdated.alertText'))
      refreshDataset()
      navigateToDatasetView()
    }
  })

  const currentDatasetGuestbookId = dataset?.guestbookId
  const isCurrentGuestbookSelectable =
    currentDatasetGuestbookId !== undefined &&
    enabledGuestbooks.some((guestbook) => guestbook.id === currentDatasetGuestbookId)
  // The dataset has a guestbook assigned, but it is not among the selectable
  // options (for example, an inherited guestbook after inheritance was
  // disabled for this collection). It stays assigned until the user
  // explicitly clears the selection or chooses another guestbook.
  const hasUnselectableCurrentGuestbook =
    !isLoadingGuestbooksByCollectionId &&
    !errorGetGuestbooksByCollectionId &&
    currentDatasetGuestbookId !== undefined &&
    !isCurrentGuestbookSelectable
  const { guestbook: fetchedCurrentGuestbook } = useGetGuestbookById({
    guestbookRepository,
    guestbookId: currentDatasetGuestbookId,
    enabled: hasUnselectableCurrentGuestbook
  })
  // useGetGuestbookById keeps the previous guestbook while a new one is
  // fetched and does not ignore stale responses, so only use the result
  // when it is the current assignment; otherwise show the generic label
  // and omit the preview.
  const currentGuestbook =
    fetchedCurrentGuestbook?.id === currentDatasetGuestbookId ? fetchedCurrentGuestbook : undefined

  useEffect(() => {
    if (!dataset || isLoadingGuestbooksByCollectionId || errorGetGuestbooksByCollectionId) {
      return
    }

    // Until the user edits the selection, follow the current assignment,
    // even if it is not selectable, so that saving without touching the
    // editor preserves it and a refresh cannot turn the initial null
    // into an explicit clear.
    if (!hasUserEditedSelection) {
      if (selectedGuestbookId !== (currentDatasetGuestbookId ?? null)) {
        setSelectedGuestbookId(currentDatasetGuestbookId ?? null)
      }
      return
    }

    // Keep an explicit clear, the current assignment (even when not
    // selectable), and a user selection that is still selectable.
    if (
      selectedGuestbookId === null ||
      selectedGuestbookId === undefined ||
      selectedGuestbookId === currentDatasetGuestbookId ||
      enabledGuestbooks.some((guestbook) => guestbook.id === selectedGuestbookId)
    ) {
      return
    }

    // The user's selection disappeared after a refresh: fall back to the
    // current assignment instead of silently clearing it, and reset the
    // edit intent so this automatic fallback is not later treated as an
    // explicit clear; the selection follows subsequent assignment updates.
    setHasUserEditedSelection(false)
    setSelectedGuestbookId(currentDatasetGuestbookId ?? null)
  }, [
    currentDatasetGuestbookId,
    dataset,
    enabledGuestbooks,
    hasUserEditedSelection,
    errorGetGuestbooksByCollectionId,
    isLoadingGuestbooksByCollectionId,
    selectedGuestbookId
  ])

  useEffect(() => {
    onFormStateChange?.(
      hasUserEditedSelection &&
        selectedGuestbookId !== undefined &&
        selectedGuestbookId !== (currentDatasetGuestbookId ?? null)
    )
  }, [currentDatasetGuestbookId, hasUserEditedSelection, onFormStateChange, selectedGuestbookId])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (
      !dataset ||
      selectedGuestbookId === undefined ||
      isLoadingGuestbooksByCollectionId ||
      errorGetGuestbooksByCollectionId
    ) {
      return
    }

    // No change: the current assignment is preserved as is.
    if (selectedGuestbookId === (currentDatasetGuestbookId ?? null)) {
      return
    }

    if (selectedGuestbookId === null) {
      await handleRemoveDatasetGuestbook(dataset.id)
      return
    }

    await handleAssignDatasetGuestbook(dataset.id, selectedGuestbookId)
  }

  return (
    <div className={styles['edit-guest-book']}>
      <form onSubmit={handleSubmit}>
        <Row style={{ marginBottom: '1rem' }}>
          <Col sm={4}>
            <Form.Group.Label>{t('editTerms.guestbook.title')}</Form.Group.Label>
          </Col>
          <Col sm={8}>
            <Form.Group.Text className={styles['guestbook-description']}>
              <Trans
                t={t}
                i18nKey="editTerms.guestbook.description"
                components={{
                  anchor: (
                    <a
                      href="https://guides.dataverse.org/en/6.9/user/dataverse-management.html#dataset-guestbooks"
                      target="_blank"
                      rel="noreferrer"
                    />
                  )
                }}
              />
              {!isLoadingGuestbooksByCollectionId &&
                !errorGetGuestbooksByCollectionId &&
                enabledGuestbooks.length === 0 && (
                  <div style={{ marginTop: '10px' }}>
                    {t('editTerms.guestbook.noGuestbooksEnabled', { collectionName })}
                  </div>
                )}
            </Form.Group.Text>

            {!isLoadingGuestbooksByCollectionId &&
              !errorGetGuestbooksByCollectionId &&
              typeof selectedGuestbookId === 'number' && (
                <div style={{ marginTop: '10px' }}>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    style={{ marginBottom: '0.75rem' }}
                    onClick={() => {
                      setHasUserEditedSelection(true)
                      setSelectedGuestbookId(null)
                    }}>
                    {t('editTerms.guestbook.clearSelection')}
                  </Button>
                </div>
              )}

            {isLoadingGuestbooksByCollectionId && (
              <div className={styles['guestbook-loading']}>
                <Spinner />
              </div>
            )}

            {errorGetGuestbooksByCollectionId && (
              <Alert variant="danger">{errorGetGuestbooksByCollectionId}</Alert>
            )}
            {errorAssignDatasetGuestbook && (
              <Alert variant="danger">{errorAssignDatasetGuestbook}</Alert>
            )}
            {errorRemoveDatasetGuestbook && (
              <Alert variant="danger">{errorRemoveDatasetGuestbook}</Alert>
            )}

            {!isLoadingGuestbooksByCollectionId &&
              !errorGetGuestbooksByCollectionId &&
              (enabledGuestbooks.length > 0 || hasUnselectableCurrentGuestbook) && (
                <div className={styles['guestbook-list']}>
                  {hasUnselectableCurrentGuestbook &&
                    selectedGuestbookId === currentDatasetGuestbookId && (
                      <div
                        className={`${styles['guestbook-option']} ${styles['guestbook-option-selected']}`}>
                        <div>
                          <Form.Group.Radio
                            name="guestbook"
                            id={`guestbook-${currentDatasetGuestbookId}`}
                            value={currentDatasetGuestbookId?.toString()}
                            checked
                            disabled
                            onChange={() => {}}
                            label={
                              currentGuestbook?.name ?? t('editTerms.guestbook.currentGuestbook')
                            }
                          />
                          <Form.Group.Text>
                            {t('editTerms.guestbook.currentGuestbookNotSelectable')}
                          </Form.Group.Text>
                        </div>

                        {currentGuestbook && (
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              if (onPreview) {
                                onPreview()
                                return
                              }
                              startTransition(() => {
                                setPreviewGuestbook(currentGuestbook)
                              })
                            }}
                            aria-label={t('editTerms.guestbook.previewButton')}>
                            {t('editTerms.guestbook.previewButton')}
                          </Button>
                        )}
                      </div>
                    )}
                  {enabledGuestbooks.map((guestbook) => (
                    <div
                      key={guestbook.id}
                      className={`${styles['guestbook-option']}${
                        selectedGuestbookId === guestbook.id
                          ? ` ${styles['guestbook-option-selected']}`
                          : ''
                      }`}>
                      <Form.Group.Radio
                        name="guestbook"
                        id={`guestbook-${guestbook.id}`}
                        value={guestbook.id.toString()}
                        checked={selectedGuestbookId === guestbook.id}
                        onChange={() => {
                          setHasUserEditedSelection(true)
                          setSelectedGuestbookId(guestbook.id)
                        }}
                        label={guestbook.name}
                      />

                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          if (onPreview) {
                            onPreview()
                            return
                          }
                          startTransition(() => {
                            setPreviewGuestbook(guestbook)
                          })
                        }}
                        aria-label={t('editTerms.guestbook.previewButton')}>
                        {t('editTerms.guestbook.previewButton')}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
          </Col>
        </Row>

        <div className={styles['form-actions']}>
          <Button
            type="submit"
            disabled={
              selectedGuestbookId === undefined ||
              selectedGuestbookId === (currentDatasetGuestbookId ?? null) ||
              isLoadingGuestbooksByCollectionId ||
              Boolean(errorGetGuestbooksByCollectionId) ||
              isLoadingAssignDatasetGuestbook ||
              isLoadingRemoveDatasetGuestbook
            }>
            {isLoadingAssignDatasetGuestbook || isLoadingRemoveDatasetGuestbook
              ? tShared('saving')
              : tShared('saveChanges')}
          </Button>
          <Button variant="secondary" type="button" onClick={handleCancel}>
            {tShared('cancel')}
          </Button>
        </div>
      </form>

      {previewGuestbook && (
        <PreviewGuestbookModal
          show={Boolean(previewGuestbook)}
          handleClose={() =>
            startTransition(() => {
              setPreviewGuestbook(undefined)
            })
          }
          guestbook={previewGuestbook}
        />
      )}
    </div>
  )
}
