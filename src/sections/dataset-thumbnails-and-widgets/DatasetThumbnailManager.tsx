import { ChangeEvent, useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Button, Modal, Spinner } from '@iqss/dataverse-design-system'
import Form from 'react-bootstrap/Form'
import { DatasetIcon } from '../dataset/dataset-icon/DatasetIcon'
import { candidateImageSource } from './thumbnailImage'
import { DatasetThumbnailManagerProps, useDatasetThumbnail } from './useDatasetThumbnail'
import styles from './DatasetThumbnailManager.module.scss'

export function DatasetThumbnailManager(props: DatasetThumbnailManagerProps) {
  return <ThumbnailManager key={props.datasetId} {...props} />
}

function ThumbnailManager(props: DatasetThumbnailManagerProps) {
  const { t } = useTranslation('dataset-thumbnails-and-widgets')
  const state = useDatasetThumbnail(props)
  const inputId = useId()
  const [showPicker, setShowPicker] = useState(false)
  const [selectedFileId, setSelectedFileId] = useState<number>()
  const [confirmRemove, setConfirmRemove] = useState(false)
  const { load, intent } = state
  const source =
    intent.kind === 'file'
      ? candidateImageSource(intent.candidate.base64Image)
      : intent.kind === 'original' && load.status === 'ready' && load.selectedCandidate
      ? candidateImageSource(load.selectedCandidate.base64Image)
      : state.objectUrl
  const hasImage = Boolean(source || state.blob)
  const fileOrigin = intent.kind === 'file' || (load.status === 'ready' && load.fileOrigin)

  const upload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) void state.upload(file)
  }

  const openPicker = () => {
    setSelectedFileId(intent.kind === 'file' ? intent.candidate.dataFileId : undefined)
    setShowPicker(true)
  }

  const selectCandidate = () => {
    if (load.status !== 'ready' || !state.canEdit) return
    const candidate = load.candidates.find((candidate) => candidate.dataFileId === selectedFileId)
    if (!candidate) return
    state.stage({ kind: 'file', candidate })
    setShowPicker(false)
  }

  return (
    <section aria-labelledby={`${inputId}-title`}>
      <h2 id={`${inputId}-title`}>{t('thumbnail.title')}</h2>
      <p>{t('thumbnail.description')}</p>
      {props.isLocked && <Alert variant="warning">{t('thumbnail.locked')}</Alert>}
      {load.status === 'loading' && <p role="status">{t('thumbnail.loading')}</p>}
      {load.status === 'error' && (
        <Alert variant="danger" dismissible={false}>
          <span>{t('thumbnail.loadError')}</span>{' '}
          <Button variant="link" onClick={state.retry}>
            {t('thumbnail.retry')}
          </Button>
        </Alert>
      )}
      {load.status === 'ready' && (
        <>
          <div className={styles.preview}>
            {source ? (
              <img src={source} alt={t('thumbnail.previewAlt')} />
            ) : state.blob ? (
              <span role="status">{t('thumbnail.loading')}</span>
            ) : (
              <span role="img" aria-label={t('thumbnail.defaultAlt')}>
                <DatasetIcon />
              </span>
            )}
          </div>
          <Form.Group controlId={inputId} className={styles.upload}>
            <Form.Label>{t('thumbnail.upload')}</Form.Label>
            <Form.Control
              type="file"
              accept="image/png,image/jpeg,.png,.jpg,.jpeg"
              disabled={!state.canEdit}
              onChange={upload}
              aria-describedby={`${inputId}-help`}
            />
            <Form.Text id={`${inputId}-help`}>{t('thumbnail.uploadHelp')}</Form.Text>
          </Form.Group>
          <div className={styles.actions}>
            <Button
              variant="secondary"
              onClick={openPicker}
              disabled={!state.canEdit || load.candidates.length === 0}>
              {t('thumbnail.chooseFile')}
            </Button>
            <Button
              variant="secondary"
              disabled={!state.canEdit || !hasImage}
              onClick={() => {
                if (fileOrigin) setConfirmRemove(true)
                else state.remove()
              }}>
              {t('thumbnail.remove')}
            </Button>
          </div>
        </>
      )}
      {state.validating && <p role="status">{t('thumbnail.validating')}</p>}
      {state.error && <Alert variant="danger">{t(`thumbnail.${state.error}`)}</Alert>}
      <div className={styles.actions}>
        <Button
          type="button"
          onClick={() => void state.save()}
          disabled={!state.canEdit || !state.dirty || state.validating}>
          {state.saving ? t('thumbnail.saving') : t('thumbnail.save')}
          {state.saving && (
            <span className="ms-2" aria-hidden="true">
              <Spinner animation="border" size="sm" />
            </span>
          )}
        </Button>
        <Button variant="secondary" onClick={state.cancel} disabled={state.saving}>
          {t('thumbnail.cancel')}
        </Button>
      </div>
      <Modal
        show={showPicker}
        onHide={() => setShowPicker(false)}
        ariaLabel={t('thumbnail.pickerTitle')}>
        <Modal.Header>
          <Modal.Title>{t('thumbnail.pickerTitle')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <fieldset disabled={!state.canEdit}>
            <legend className={styles.legend}>{t('thumbnail.pickerHelp')}</legend>
            <div className={styles.candidates}>
              {load.status === 'ready' &&
                load.candidates.map((candidate) => {
                  const label =
                    candidate.fileName || t('thumbnail.fileId', { id: candidate.dataFileId })
                  return (
                    <label key={candidate.dataFileId} className={styles.candidate}>
                      <Form.Check.Input
                        type="radio"
                        name={`${inputId}-candidate`}
                        checked={selectedFileId === candidate.dataFileId}
                        onChange={() => setSelectedFileId(candidate.dataFileId)}
                      />
                      <img src={candidateImageSource(candidate.base64Image)} alt="" />
                      <span>{label}</span>
                    </label>
                  )
                })}
            </div>
          </fieldset>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowPicker(false)}>
            {t('thumbnail.cancel')}
          </Button>
          <Button
            onClick={selectCandidate}
            disabled={!state.canEdit || selectedFileId === undefined}>
            {t('thumbnail.useFile')}
          </Button>
        </Modal.Footer>
      </Modal>
      <Modal
        show={confirmRemove}
        onHide={() => setConfirmRemove(false)}
        ariaLabel={t('thumbnail.removeTitle')}>
        <Modal.Header>
          <Modal.Title>{t('thumbnail.removeTitle')}</Modal.Title>
        </Modal.Header>
        <Modal.Body>{t('thumbnail.removeMessage')}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setConfirmRemove(false)}>
            {t('thumbnail.cancel')}
          </Button>
          <Button
            variant="danger"
            disabled={!state.canEdit}
            onClick={() => {
              state.remove()
              setConfirmRemove(false)
            }}>
            {t('thumbnail.confirmRemove')}
          </Button>
        </Modal.Footer>
      </Modal>
    </section>
  )
}
