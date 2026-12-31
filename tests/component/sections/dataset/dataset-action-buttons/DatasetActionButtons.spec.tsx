import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { DatasetRepository } from '../../../../../src/dataset/domain/repositories/DatasetRepository'
import { FileSizeUnit } from '../../../../../src/files/domain/models/FileMetadata'
import { DatasetActionButtons } from '../../../../../src/sections/dataset/dataset-action-buttons/DatasetActionButtons'
import {
  DatasetFileDownloadSizeMother,
  DatasetMother,
  DatasetPermissionsMother,
  DatasetVersionMother
} from '../../../dataset/domain/models/DatasetMother'
import { ContactRepository } from '@/contact/domain/repositories/ContactRepository'
import { FileRepository } from '@/files/domain/repositories/FileRepository'
import { FileAccessOption } from '@/files/domain/models/FileCriteria'
import { AccessRepository } from '@/access/domain/repositories/AccessRepository'
import { AccessRepositoryProvider } from '@/sections/access/AccessRepositoryProvider'
import { FilePreviewMother } from '../../../files/domain/models/FilePreviewMother'
import { FileMetadataMother } from '../../../files/domain/models/FileMetadataMother'
import { WithRepositories } from '@tests/component/WithRepositories'

import { DatasetCurationStatusContext } from '@/sections/dataset/dataset-curation-status/DatasetCurationStatusContext'

const datasetRepository: DatasetRepository = {} as DatasetRepository
const collectionRepository: CollectionRepository = {} as CollectionRepository
const contactRepository: ContactRepository = {} as ContactRepository

describe('DatasetActionButtons', () => {
  it('renders the DatasetActionButtons with the Publish button', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createDraftAsLatestVersionWithSomeVersionHasBeenReleased(),
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      fileDownloadSizes: [
        DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
      ]
    })

    cy.mountAuthenticated(
      <WithRepositories
        collectionRepository={collectionRepository}
        datasetRepository={datasetRepository}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </WithRepositories>
    )

    cy.findByRole('group', { name: 'Dataset Action Buttons' }).should('exist')
    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Publish Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Edit Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Link Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Contact Owner' }).should('exist')
    cy.findByRole('button', { name: 'Share' }).should('exist')
  })

  it('renders the DatasetActionButtons with the Submit for Review button', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createDraftAsLatestVersionWithSomeVersionHasBeenReleased(),
      permissions: DatasetPermissionsMother.create({
        canDownloadFiles: true,
        canUpdateDataset: true,
        canPublishDataset: false
      }),
      fileDownloadSizes: [
        DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
      ]
    })

    cy.mountAuthenticated(
      <WithRepositories
        collectionRepository={collectionRepository}
        datasetRepository={datasetRepository}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </WithRepositories>
    )

    cy.findByRole('group', { name: 'Dataset Action Buttons' }).should('exist')
    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Submit for Review' }).should('exist')
    cy.findByRole('button', { name: 'Edit Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Link Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Contact Owner' }).should('exist')
    cy.findByRole('button', { name: 'Share' }).should('exist')
  })

  it('renders the DatasetActionButtons with the Edit Dataset button and dropdown', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createDraftAsLatestVersionWithSomeVersionHasBeenReleased(),
      permissions: DatasetPermissionsMother.create({
        canDownloadFiles: true,
        canUpdateDataset: true,
        canPublishDataset: false
      }),
      fileDownloadSizes: [
        DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
      ],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories
        datasetRepository={datasetRepository}
        collectionRepository={collectionRepository}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </WithRepositories>
    )

    cy.findByRole('group', { name: 'Dataset Action Buttons' }).should('exist')
    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Metadata' }).click()
  })

  it('should not render Share button if the the dataset is deaccessioned', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createDeaccessioned()
    })
    cy.mountAuthenticated(
      <WithRepositories
        collectionRepository={collectionRepository}
        datasetRepository={datasetRepository}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Share' }).should('not.exist')
  })

  it('displays Download File and uses single-file download API when dataset has one downloadable file', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createReleased(),
      permissions: DatasetPermissionsMother.createWithFilesDownloadAllowed(),
      fileStore: 's3',
      hasOneTabularFileAtLeast: true,
      fileDownloadSizes: [
        DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
      ]
    })
    const singleFile = FilePreviewMother.createWithPublicAccess()
    singleFile.id = 99
    singleFile.metadata = FileMetadataMother.createDefault()

    const mockFileRepository: FileRepository = {
      getFilesCountInfoByDatasetPersistentId: cy.stub().resolves({
        total: 2,
        perFileType: [],
        perAccess: [
          { access: FileAccessOption.PUBLIC, count: 1 },
          { access: FileAccessOption.RESTRICTED, count: 1 }
        ],
        perFileTag: []
      }),
      getAllByDatasetPersistentIdWithCount: cy.stub().resolves({
        files: [singleFile, FilePreviewMother.createRestricted()],
        totalFilesCount: 2
      })
    } as unknown as FileRepository

    const submitDatafileStub = cy.stub().resolves('signed-url-single-file')
    const submitDatasetStub = cy.stub().resolves('signed-url-dataset')
    const mockAccessRepository: AccessRepository = {
      submitGuestbookForDatafileDownload: submitDatafileStub,
      submitGuestbookForDatasetDownload: submitDatasetStub,
      submitGuestbookForDatafilesDownload: cy.stub().resolves('signed-url-datafiles')
    }

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.mountAuthenticated(
      <WithRepositories
        collectionRepository={collectionRepository}
        datasetRepository={datasetRepository}
        fileRepository={mockFileRepository}>
        <AccessRepositoryProvider repository={mockAccessRepository}>
          <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
        </AccessRepositoryProvider>
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Download File (2 KB)' }).should('exist').click()

    cy.wrap(submitDatafileStub).should('have.been.calledOnce')
    cy.wrap(submitDatafileStub).its('firstCall.args.0').should('eq', 99)
    cy.wrap(submitDatasetStub).should('not.have.been.called')
    cy.get('@anchorClick').should('have.been.calledOnce')
  })

  it('keeps ZIP download options when dataset has multiple downloadable files', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createReleased(),
      permissions: DatasetPermissionsMother.createWithFilesDownloadAllowed(),
      fileStore: 's3',
      hasOneTabularFileAtLeast: true,
      fileDownloadSizes: [
        DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
        DatasetFileDownloadSizeMother.createArchival({ value: 4000, unit: FileSizeUnit.BYTES })
      ]
    })

    const mockFileRepository: FileRepository = {
      getFilesCountInfoByDatasetPersistentId: cy.stub().resolves({
        total: 2,
        perFileType: [],
        perAccess: [{ access: FileAccessOption.PUBLIC, count: 2 }],
        perFileTag: []
      }),
      getAllByDatasetPersistentIdWithCount: cy.stub()
    } as unknown as FileRepository

    cy.mountAuthenticated(
      <WithRepositories
        collectionRepository={collectionRepository}
        datasetRepository={datasetRepository}
        fileRepository={mockFileRepository}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Original Format ZIP (2 KB)' }).should('exist')
    cy.findByRole('button', { name: 'Archival Format (.tab) ZIP (3.9 KB)' }).should('exist')
    cy.wrap(mockFileRepository.getAllByDatasetPersistentIdWithCount).should('not.have.been.called')
  })
})

it('places Edit Dataset before Curation Status in the action group', () => {
  const dataset = DatasetMother.create({
    version: DatasetVersionMother.createDraftAsLatestVersion(),
    permissions: DatasetPermissionsMother.createWithAllAllowed()
  })
  cy.mountAuthenticated(
    <WithRepositories
      collectionRepository={collectionRepository}
      datasetRepository={datasetRepository}>
      <DatasetCurationStatusContext.Provider
        value={{
          currentStatus: null,
          allowedLabels: ['Privacy Review'],
          canSeeCurationStatus: true,
          canChangeCurationStatus: true,
          refreshCurationStatus: cy.stub()
        }}>
        <DatasetActionButtons dataset={dataset} contactRepository={contactRepository} />
      </DatasetCurationStatusContext.Provider>
    </WithRepositories>
  )
  cy.findByRole('button', { name: 'Edit Dataset' }).then(($edit) => {
    cy.findByRole('button', { name: 'Curation Status' }).should(($curation) => {
      expect(
        $edit[0].compareDocumentPosition($curation[0]) & Node.DOCUMENT_POSITION_FOLLOWING
      ).not.to.equal(0)
      expect($edit[0].getBoundingClientRect().top).to.be.lessThan(
        $curation[0].getBoundingClientRect().top
      )
    })
  })
})
