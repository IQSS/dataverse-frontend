import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button, Form } from '@iqss/dataverse-design-system'
import { Form as BootstrapForm } from 'react-bootstrap'
import { CopyToClipboardButton } from '@/sections/dataset/dataset-files/files-table/file-info/file-info-cell/file-info-data/copy-to-clipboard-button/CopyToClipboardButton'
import { datasetWidgetCode, DatasetWidgetType } from './datasetWidgetCode'

interface DatasetWidgetsProps {
  persistentId: string
  hasPublishedVersion: boolean
  backendUrl: string
  onDone: () => void
  disabled?: boolean
}

export function DatasetWidgets({
  persistentId,
  hasPublishedVersion,
  backendUrl,
  onDone,
  disabled = false
}: DatasetWidgetsProps) {
  const { t } = useTranslation('dataset-thumbnails-and-widgets', { keyPrefix: 'widgets' })

  return (
    <>
      {hasPublishedVersion ? (
        <>
          <p>{t('instructions')}</p>
          <p className="text-muted">{t('oneWidgetPerPage')}</p>
          <WidgetCodeField
            key={`citation-${persistentId}-${backendUrl}`}
            widget="citation"
            persistentId={persistentId}
            backendUrl={backendUrl}
          />
          <WidgetCodeField
            key={`iframe-${persistentId}-${backendUrl}`}
            widget="iframe"
            persistentId={persistentId}
            backendUrl={backendUrl}
          />
        </>
      ) : (
        <section aria-labelledby="widgets-publish-first">
          <h3 id="widgets-publish-first">{t('unpublished.title')}</h3>
          <p>{t('unpublished.explanation')}</p>
          <p>{t('unpublished.howToPublish')}</p>
        </section>
      )}
      <Button type="button" variant="secondary" onClick={onDone} disabled={disabled}>
        {t('done')}
      </Button>
    </>
  )
}

function WidgetCodeField({
  widget,
  persistentId,
  backendUrl
}: {
  widget: DatasetWidgetType
  persistentId: string
  backendUrl: string
}) {
  const { t } = useTranslation('dataset-thumbnails-and-widgets', { keyPrefix: 'widgets' })
  const id = useId()
  const [copyStatus, setCopyStatus] = useState<'success' | 'error'>()
  const code = datasetWidgetCode(persistentId, backendUrl, widget)
  const translationKey = widget === 'citation' ? 'citation' : 'fullDataset'

  return (
    <Form.Group controlId={id} className="mb-4">
      <Form.Group.Label>{t(`${translationKey}.label`)}</Form.Group.Label>
      <p id={`${id}-description`}>{t(`${translationKey}.description`)}</p>
      <BootstrapForm.Control
        id={id}
        as="textarea"
        rows={5}
        value={code}
        readOnly
        className="font-monospace"
        aria-describedby={`${id}-description ${id}-manual-copy`}
      />
      <div className="d-flex align-items-center gap-2 mt-2">
        <CopyToClipboardButton
          text={code}
          showTruncateText={false}
          ariaLabel={t(`${translationKey}.copyLabel`)}
          tooltipText={t(`${translationKey}.copyLabel`)}
          onCopyStart={() => setCopyStatus(undefined)}
          onCopy={() => setCopyStatus('success')}
          onCopyError={() => setCopyStatus('error')}
        />
        {copyStatus === 'success' && <span role="status">{t('copySuccess')}</span>}
        {copyStatus === 'error' && (
          <span role="alert" className="text-danger">
            {t('copyError')}
          </span>
        )}
      </div>
      <p id={`${id}-manual-copy`} className="text-muted mt-2">
        {t('manualCopy')}
      </p>
    </Form.Group>
  )
}
