import { useTranslation } from 'react-i18next'
import { ButtonGroup } from '@iqss/dataverse-design-system'
import { Dataset, DatasetPublishingStatus } from '@/dataset/domain/models/Dataset'
import { AccessDatasetMenu, canAccessDatasetFiles } from './access-dataset-menu/AccessDatasetMenu'
import { PublishDatasetMenu } from './publish-dataset-menu/PublishDatasetMenu'
import { CurationStatusMenu } from './curation-status-menu/CurationStatusMenu'
import { SubmitForReviewButton } from './submit-for-review-button/SubmitForReviewButton'
import { EditDatasetMenu } from './edit-dataset-menu/EditDatasetMenu'
import { ShareDatasetButton } from './share-dataset-button/ShareDatasetButton'
import { ContactButton } from '@/sections/shared/contact/ContactButton'
import { ContactRepository } from '@/contact/domain/repositories/ContactRepository'
import { useFileRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { useSingleDownloadableFile } from './access-dataset-menu/useSingleDownloadableFile'
import { LinkAndUnlinkActions } from './link-and-unlink-actions/LinkAndUnlinkActions'
import styles from './DatasetActionButtons.module.scss'

interface DatasetActionButtonsProps {
  dataset: Dataset
  contactRepository: ContactRepository
}

export function DatasetActionButtons({ dataset, contactRepository }: DatasetActionButtonsProps) {
  const { t } = useTranslation('dataset')
  const { fileRepository } = useFileRepositories()

  const isCurrentVersionDeaccessioned =
    dataset.version.publishingStatus === DatasetPublishingStatus.DEACCESSIONED
  const canDownloadDatasetFiles = canAccessDatasetFiles({
    version: dataset.version,
    permissions: dataset.permissions,
    fileDownloadSizes: dataset.fileDownloadSizes,
    fileStore: dataset.fileStore
  })

  const { singleDownloadableFile, isLoading: isLoadingSingleDownloadableFile } =
    useSingleDownloadableFile({
      fileRepository,
      persistentId: dataset.persistentId,
      version: dataset.version,
      includeDeaccessioned: dataset.permissions.canUpdateDataset,
      enabled: canDownloadDatasetFiles
    })

  return (
    <ButtonGroup aria-label={t('datasetActionButtons.title')} vertical className={styles.group}>
      <AccessDatasetMenu
        datasetNumericId={dataset.id}
        version={dataset.version}
        permissions={dataset.permissions}
        hasOneTabularFileAtLeast={dataset.hasOneTabularFileAtLeast}
        fileDownloadSizes={dataset.fileDownloadSizes}
        fileStore={dataset.fileStore}
        persistentId={dataset.persistentId}
        guestbookId={dataset.guestbookId}
        license={dataset.license}
        customTerms={dataset.termsOfUse.customTerms}
        singleDownloadableFile={singleDownloadableFile}
        isLoadingSingleDownloadableFile={isLoadingSingleDownloadableFile}
      />
      <PublishDatasetMenu dataset={dataset} />
      <SubmitForReviewButton dataset={dataset} />
      <EditDatasetMenu dataset={dataset} />
      <CurationStatusMenu datasetId={dataset.persistentId} />
      <LinkAndUnlinkActions dataset={dataset} />
      <ButtonGroup className={styles['contact-owner-and-share-group']}>
        <ContactButton
          toContactName={dataset.metadataBlocks[0].fields.title}
          contactObjectType="dataset"
          id={dataset.persistentId}
          contactRepository={contactRepository}
        />

        {!isCurrentVersionDeaccessioned && <ShareDatasetButton />}
      </ButtonGroup>
    </ButtonGroup>
  )
}
