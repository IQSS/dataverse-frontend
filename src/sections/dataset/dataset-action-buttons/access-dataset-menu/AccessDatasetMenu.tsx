import { useState } from 'react'
import {
  DropdownButton,
  DropdownButtonItem,
  DropdownHeader,
  Spinner
} from '@iqss/dataverse-design-system'
import { Download as DownloadIcon } from 'react-bootstrap-icons'
import { useTranslation } from 'react-i18next'
import { toast } from 'react-toastify'
import {
  CustomTerms,
  DatasetLicense,
  DatasetPermissions,
  DatasetPublishingStatus,
  DatasetVersion,
  defaultLicense
} from '../../../../dataset/domain/models/Dataset'
import { FileDownloadSize, FileDownloadMode } from '../../../../files/domain/models/FileMetadata'
import { DatasetExploreOptions } from '../DatasetToolsOptions'
import { useAccessRepository } from '@/sections/access/AccessRepositoryContext'
import { DownloadWithTermsAndGuestbookModal } from '@/sections/dataset/dataset-files/files-table/file-actions/file-actions-cell/file-action-buttons/file-options-menu/DownloadWithTermsAndGuestbookModal'
import {
  downloadFromSignedUrl,
  EMPTY_GUESTBOOK_RESPONSE,
  requestSignedDownloadUrlFromAccessApi
} from '@/shared/helpers/DownloadHelper'
import { SingleDownloadableFile } from './useSingleDownloadableFile'
// TODO: add compute feature

interface CanAccessDatasetFilesParams {
  version: DatasetVersion
  permissions: DatasetPermissions
  fileDownloadSizes: FileDownloadSize[]
  fileStore: string | undefined
}

export function canAccessDatasetFiles({
  version,
  permissions,
  fileDownloadSizes,
  fileStore
}: CanAccessDatasetFilesParams): boolean {
  const filesToDownloadSizeIsZero =
    fileDownloadSizes.map(({ value }) => value).reduce((acc, curr) => acc + curr, 0) === 0

  if (
    filesToDownloadSizeIsZero ||
    !permissions.canDownloadFiles ||
    (version.publishingStatus === DatasetPublishingStatus.DEACCESSIONED &&
      !permissions.canUpdateDataset)
  ) {
    return false
  }

  // TODO: remove this when we can handle non-S3 files
  return Boolean(fileStore?.startsWith('s3'))
}

interface AccessDatasetMenuProps {
  datasetNumericId?: number | string
  version: DatasetVersion
  permissions: DatasetPermissions
  hasOneTabularFileAtLeast: boolean
  fileDownloadSizes: FileDownloadSize[]
  fileStore: string | undefined
  persistentId: string
  guestbookId?: number
  license?: DatasetLicense
  customTerms?: CustomTerms
  singleDownloadableFile?: SingleDownloadableFile
  isLoadingSingleDownloadableFile?: boolean
}

export function AccessDatasetMenu({
  datasetNumericId,
  version,
  permissions,
  hasOneTabularFileAtLeast,
  fileDownloadSizes,
  fileStore,
  persistentId,
  guestbookId,
  license,
  customTerms,
  singleDownloadableFile,
  isLoadingSingleDownloadableFile = false
}: AccessDatasetMenuProps) {
  const { t } = useTranslation('dataset')
  const [showDownloadWithTermsAndGuestbookModal, setShowDownloadWithTermsAndGuestbookModal] =
    useState(false)
  const [selectedDownloadFormat, setSelectedDownloadFormat] = useState<string | FileDownloadMode>(
    FileDownloadMode.ORIGINAL
  )
  const isDraft = version.publishingStatus === DatasetPublishingStatus.DRAFT
  const bypassTermsGuard = isDraft || permissions.canUpdateDataset
  const hasGuestbook = guestbookId !== undefined
  const hasNonDefaultLicense = license !== undefined && license.name !== defaultLicense.name
  const hasCustomTerms = customTerms !== undefined
  const shouldShowModal =
    !bypassTermsGuard && (hasGuestbook || hasCustomTerms || hasNonDefaultLicense)

  if (!canAccessDatasetFiles({ version, permissions, fileDownloadSizes, fileStore })) {
    return <></>
  }

  const handleDownloadWithGuestbook = (
    event: React.MouseEvent<HTMLElement>,
    mode: string | FileDownloadMode
  ) => {
    event.preventDefault()
    setSelectedDownloadFormat(mode)
    setShowDownloadWithTermsAndGuestbookModal(true)
  }

  return (
    <>
      <DropdownButton
        id={`access-dataset-menu`}
        title={t('datasetActionButtons.accessDataset.title')}
        asButtonGroup
        variant="primary">
        <DropdownHeader className="d-flex align-items-center gap-1">
          {t('datasetActionButtons.accessDataset.downloadOptions.header')} <DownloadIcon />
        </DropdownHeader>
        <DatasetDownloadOptions
          datasetNumericId={datasetNumericId}
          hasOneTabularFileAtLeast={hasOneTabularFileAtLeast}
          fileDownloadSizes={fileDownloadSizes}
          requiresTermsOrGuestbook={shouldShowModal}
          onDownloadWithGuestbook={handleDownloadWithGuestbook}
          singleDownloadableFile={singleDownloadableFile}
          isLoadingSingleDownloadableFile={isLoadingSingleDownloadableFile}
        />
        <DatasetExploreOptions persistentId={persistentId} />
      </DropdownButton>
      {shouldShowModal && showDownloadWithTermsAndGuestbookModal && (
        <DownloadWithTermsAndGuestbookModal
          show={showDownloadWithTermsAndGuestbookModal}
          handleClose={() => setShowDownloadWithTermsAndGuestbookModal(false)}
          fileId={singleDownloadableFile?.id}
          datasetId={singleDownloadableFile ? undefined : datasetNumericId} // TODO: we should allow this to pass persistentId when we have the backend support for guestbook submission with persistentId
          datasetPersistentId={persistentId}
          guestbookId={guestbookId}
          format={selectedDownloadFormat}
          datasetLicense={license}
          datasetCustomTerms={customTerms}
        />
      )}
    </>
  )
}

interface DatasetDownloadOptionsProps {
  datasetNumericId?: number | string
  hasOneTabularFileAtLeast: boolean
  fileDownloadSizes: FileDownloadSize[]
  requiresTermsOrGuestbook: boolean
  onDownloadWithGuestbook: (
    event: React.MouseEvent<HTMLElement>,
    mode: string | FileDownloadMode
  ) => void
  singleDownloadableFile?: SingleDownloadableFile
  isLoadingSingleDownloadableFile: boolean
}

const DatasetDownloadOptions = ({
  datasetNumericId,
  hasOneTabularFileAtLeast,
  fileDownloadSizes,
  requiresTermsOrGuestbook,
  onDownloadWithGuestbook,
  singleDownloadableFile,
  isLoadingSingleDownloadableFile
}: DatasetDownloadOptionsProps) => {
  const { t, i18n } = useTranslation('dataset')
  const { t: tFiles } = useTranslation('files')
  const accessRepository = useAccessRepository()

  const handleDirectDownload = (
    event: React.MouseEvent<HTMLElement>,
    mode: string | FileDownloadMode
  ): void => {
    if (requiresTermsOrGuestbook) {
      onDownloadWithGuestbook(event, mode)
      return
    }

    if (singleDownloadableFile === undefined && datasetNumericId === undefined) {
      return
    }

    event.preventDefault()
    void requestSignedDownloadUrlFromAccessApi({
      accessRepository,
      datasetId: singleDownloadableFile ? undefined : datasetNumericId,
      fileId: singleDownloadableFile?.id,
      fileIds: undefined,
      guestbookResponse: EMPTY_GUESTBOOK_RESPONSE,
      format: mode
    })
      .then(downloadFromSignedUrl)
      .then(() => {
        toast.success(tFiles('actions.optionsMenu.guestbookCollectModal.downloadStarted'))
      })
      .catch(() => {
        toast.error(tFiles('actions.optionsMenu.guestbookCollectModal.downloadError'))
      })
  }

  function getFormattedFileSize(mode: FileDownloadMode): string {
    const foundSize = fileDownloadSizes.find((size) => size.mode === mode)
    return foundSize ? foundSize.toString(i18n.language || i18n.resolvedLanguage) : ''
  }

  if (isLoadingSingleDownloadableFile) {
    return (
      <DropdownButtonItem disabled>
        <Spinner animation="border" size="sm" />
      </DropdownButtonItem>
    )
  }

  if (singleDownloadableFile) {
    return singleDownloadableFile.isTabular ? (
      <>
        <DropdownButtonItem
          onClick={(event) => handleDirectDownload(event, FileDownloadMode.ORIGINAL)}>
          {t('datasetActionButtons.accessDataset.downloadOptions.file')} (
          {getFormattedFileSize(FileDownloadMode.ORIGINAL)})
        </DropdownButtonItem>
        <DropdownButtonItem onClick={(event) => handleDirectDownload(event, 'tab')}>
          {t('datasetActionButtons.accessDataset.downloadOptions.archivalFile')} (
          {getFormattedFileSize(FileDownloadMode.ARCHIVAL)})
        </DropdownButtonItem>
      </>
    ) : (
      <DropdownButtonItem
        onClick={(event) => handleDirectDownload(event, FileDownloadMode.ORIGINAL)}>
        {t('datasetActionButtons.accessDataset.downloadOptions.file')} (
        {getFormattedFileSize(FileDownloadMode.ORIGINAL)})
      </DropdownButtonItem>
    )
  }

  return hasOneTabularFileAtLeast ? (
    <>
      <DropdownButtonItem
        onClick={(event) => handleDirectDownload(event, FileDownloadMode.ORIGINAL)}>
        {t('datasetActionButtons.accessDataset.downloadOptions.originalZip')} (
        {getFormattedFileSize(FileDownloadMode.ORIGINAL)})
      </DropdownButtonItem>
      <DropdownButtonItem
        onClick={(event) => handleDirectDownload(event, FileDownloadMode.ARCHIVAL)}>
        {t('datasetActionButtons.accessDataset.downloadOptions.archivalZip')} (
        {getFormattedFileSize(FileDownloadMode.ARCHIVAL)})
      </DropdownButtonItem>
    </>
  ) : (
    <DropdownButtonItem onClick={(event) => handleDirectDownload(event, FileDownloadMode.ORIGINAL)}>
      {t('datasetActionButtons.accessDataset.downloadOptions.zip')} (
      {getFormattedFileSize(FileDownloadMode.ORIGINAL)})
    </DropdownButtonItem>
  )
}
