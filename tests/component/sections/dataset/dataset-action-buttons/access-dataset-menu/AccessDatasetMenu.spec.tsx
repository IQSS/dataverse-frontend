import { AccessDatasetMenu } from '../../../../../../src/sections/dataset/dataset-action-buttons/access-dataset-menu/AccessDatasetMenu'
import {
  DatasetFileDownloadSizeMother,
  DatasetPermissionsMother,
  DatasetVersionMother
} from '../../../../dataset/domain/models/DatasetMother'
import {
  FileDownloadMode,
  FileSizeUnit
} from '../../../../../../src/files/domain/models/FileMetadata'
import {
  submitGuestbookForDatafileDownload,
  submitGuestbookForDatasetDownload
} from '@iqss/dataverse-client-javascript'
import { EMPTY_GUESTBOOK_RESPONSE } from '@/shared/helpers/DownloadHelper'
import { ReactNode, Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { AccessRepository } from '@/access/domain/repositories/AccessRepository'
import { DatasetPermissions } from '@/dataset/domain/models/Dataset'
import { AccessRepositoryProvider } from '@/sections/access/AccessRepositoryProvider'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { WithRepositories } from '@tests/component/WithRepositories'

const guestbook: Guestbook = {
  id: 10,
  name: 'Guestbook Test',
  enabled: true,
  nameRequired: true,
  emailRequired: true,
  institutionRequired: false,
  positionRequired: false,
  customQuestions: [],
  createTime: '2026-01-01T00:00:00.000Z',
  dataverseId: 1
}

function createGuestbookRepository(
  repositoryOverrides: Partial<GuestbookRepository> = {}
): GuestbookRepository {
  return {
    getGuestbook: cy.stub().resolves(guestbook),
    getGuestbooksByCollectionId: cy.stub().resolves([]),
    assignDatasetGuestbook: cy.stub().resolves(),
    removeDatasetGuestbook: cy.stub().resolves(),
    ...repositoryOverrides
  }
}

function withGuestbookRepository(
  component: React.ReactNode,
  guestbookRepository: GuestbookRepository
) {
  return <WithRepositories guestbookRepository={guestbookRepository}>{component}</WithRepositories>
}

function TranslationPreloader({ children }: { children: ReactNode }) {
  useTranslation('dataset')
  useTranslation('files')
  useTranslation('guestbooks')

  return <>{children}</>
}

function withAccessRepository(
  component: React.ReactNode,
  repositoryOverrides: Partial<AccessRepository> = {}
) {
  const accessRepository: AccessRepository = {
    submitGuestbookForDatasetDownload: cy.stub().resolves('signed-url-dataset'),
    submitGuestbookForDatafileDownload: cy.stub().resolves('signed-url-datafile'),
    submitGuestbookForDatafilesDownload: cy.stub().resolves('signed-url-datafiles'),
    ...repositoryOverrides
  }

  return (
    <AccessRepositoryProvider repository={accessRepository}>{component}</AccessRepositoryProvider>
  )
}

describe('AccessDatasetMenu', () => {
  it('updates download sizes when the interface language changes', () => {
    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              fileDownloadSizes={[
                DatasetFileDownloadSizeMother.createOriginal({
                  value: 180.3,
                  unit: FileSizeUnit.KILOBYTES
                })
              ]}
              hasOneTabularFileAtLeast={false}
              version={DatasetVersionMother.createReleased()}
              permissions={DatasetPermissionsMother.createWithFilesDownloadAllowed()}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
            />
          </TranslationPreloader>
        </Suspense>
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByText(/180\.3 KB/).should('be.visible')
    cy.setLanguage('es')
    cy.findByText(/180,3 KB/).should('be.visible')
  })

  it('renders the AccessDatasetMenu if the user has download files permissions and the dataset is not deaccessioned', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )

    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
  })

  it('renders the AccessDatasetMenu if the user has download files permissions and the dataset is deaccessioned with update dataset permissions', () => {
    const version = DatasetVersionMother.createDeaccessioned()
    const permissions = DatasetPermissionsMother.create({
      canUpdateDataset: true,
      canDownloadFiles: true
    })
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
  })

  it('does not render the AccessDatasetMenu if the user do not have download files permissions', () => {
    const version = DatasetVersionMother.create()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadNotAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('not.exist')
  })

  it('does not render the AccessDatasetMenu if the dataset is deaccessioned and the user does not have update dataset permissions', () => {
    const version = DatasetVersionMother.createDeaccessioned()
    const permissions = DatasetPermissionsMother.createWithUpdateDatasetNotAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('not.exist')
  })

  it('does not render when dataset is deaccessioned and canUpdateDataset is false even if download is allowed', () => {
    const version = DatasetVersionMother.createDeaccessioned()
    const permissions = DatasetPermissionsMother.create({
      canUpdateDataset: false,
      canDownloadFiles: true
    })
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]

    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )

    cy.findByRole('button', { name: 'Access Dataset' }).should('not.exist')
  })

  it('displays one dropdown option if there are no tabular files', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    cy.customMount(
      <Suspense fallback="loading">
        <TranslationPreloader>
          <AccessDatasetMenu
            datasetNumericId={2}
            fileDownloadSizes={fileDownloadSizes}
            hasOneTabularFileAtLeast={false}
            version={version}
            permissions={permissions}
            fileStore="s3"
            persistentId="doi:10.5072/FK2/ABCDEFGH"
          />
        </TranslationPreloader>
      </Suspense>
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Download ZIP (2 KB)' }).should('exist')
    cy.get('body').should('not.contain.text', 'Original Format ZIP')
    cy.get('body').should('not.contain.text', 'Archival Format (.tab) ZIP')
  })

  it('renders empty size text in non-tabular mode when original size is missing', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createArchival({ value: 4000, unit: FileSizeUnit.BYTES })
    ]

    cy.customMount(
      <AccessDatasetMenu
        datasetNumericId={2}
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={false}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByText('Download ZIP ()').should('exist')
  })

  it('displays two dropdown options if there is at least one', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({
        value: 43483094340394,
        unit: FileSizeUnit.BYTES
      })
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('exist')
    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Original Format ZIP (2 KB)' }).should('exist')
    cy.findByRole('button', { name: 'Archival Format (.tab) ZIP (39.5 TB)' }).should('exist')
  })

  it('renders empty size text when a download mode size is missing', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByText('Original Format ZIP (2 KB)').should('exist')
    cy.findByText('Archival Format (.tab) ZIP ()').should('exist')
  })

  it('does not render the AccessDatasetMenu if the file download sizes are zero', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 0, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({
        value: 0,
        unit: FileSizeUnit.BYTES
      })
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('not.exist')
  })

  it('does not render the AccessDatasetMenu if the file store does not start with "s3"', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal(),
      DatasetFileDownloadSizeMother.createArchival()
    ]
    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="not-s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )
    cy.findByRole('button', { name: 'Access Dataset' }).should('not.exist')
  })

  it('opens DownloadWithTermsAndGuestbookModal when guestbook exists and download option is clicked', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()
    const submitGuestbookForDatasetDownloadExecute = cy
      .stub(submitGuestbookForDatasetDownload, 'execute')
      .resolves('/api/v1/access/dataset/test-token')
    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click')
    })

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ })
      .should('exist')
      .click()
    cy.findByRole('dialog').should('exist')
    cy.findByLabelText(/name/i).type('Test User')
    cy.findByLabelText(/email/i).type('test.user@example.com')
    cy.findByRole('button', { name: 'Accept' }).click()
    cy.wrap(submitGuestbookForDatasetDownloadExecute).should('have.been.calledOnce')
    cy.wrap(submitGuestbookForDatasetDownloadExecute).its('firstCall.args.0').should('eq', 2)
    cy.findByText('Your download has started.').should('exist')
  })

  it('does not fetch the guestbook until the modal is opened', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.wrap(guestbookRepository.getGuestbook).should('not.have.been.called')

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.wrap(guestbookRepository.getGuestbook).should('have.been.calledOnceWith', 10)
  })

  it('renders download option as a button and opens guestbook modal when guestbook exists', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()

    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ })
      .should('exist')
      .click()
    cy.findByRole('dialog').should('exist')
  })

  it('closes DownloadWithTermsAndGuestbookModal when cancel is clicked', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()
    cy.findByRole('dialog').should('exist')
    cy.findByRole('button', { name: 'Cancel' }).click()
    cy.findByRole('dialog').should('not.exist')
  })

  it('opens guestbook modal from archival option when guestbook exists', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({ value: 4000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={true}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Archival Format \(\.tab\) ZIP/ }).click()
    cy.findByRole('dialog').should('exist')
  })

  it('renders archival option as a button when guestbook does not exist', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({ value: 4000, unit: FileSizeUnit.BYTES })
    ]

    cy.customMount(
      <AccessDatasetMenu
        fileDownloadSizes={fileDownloadSizes}
        hasOneTabularFileAtLeast={true}
        version={version}
        permissions={permissions}
        fileStore="s3"
        persistentId="doi:10.5072/FK2/ABCDEFGH"
      />
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Original Format ZIP/ }).should('exist')
    cy.findByRole('button', { name: /Archival Format \(\.tab\) ZIP/ }).should('exist')
  })

  it('shows a success toast when direct dataset download succeeds without guestbook', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withAccessRepository(
        <AccessDatasetMenu
          datasetNumericId={2}
          fileDownloadSizes={fileDownloadSizes}
          hasOneTabularFileAtLeast={false}
          version={version}
          permissions={permissions}
          fileStore="s3"
          persistentId="doi:10.5072/FK2/ABCDEFGH"
        />
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByText('Your download has started.').should('exist')
  })

  it('bypasses the guestbook modal for draft datasets', () => {
    const version = DatasetVersionMother.createDraft()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withGuestbookRepository(
        withAccessRepository(
          <Suspense fallback="loading">
            <TranslationPreloader>
              <AccessDatasetMenu
                datasetNumericId={2}
                fileDownloadSizes={fileDownloadSizes}
                hasOneTabularFileAtLeast={false}
                version={version}
                permissions={permissions}
                fileStore="s3"
                persistentId="doi:10.5072/FK2/ABCDEFGH"
                guestbookId={10}
              />
            </TranslationPreloader>
          </Suspense>
        ),
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.wrap(guestbookRepository.getGuestbook).should('not.have.been.called')
    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByRole('dialog').should('not.exist')
    cy.findByText('Your download has started.').should('exist')
  })

  it('bypasses the guestbook modal for users who can edit the dataset', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.create({
      canDownloadFiles: true,
      canUpdateDataset: true
    })
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withGuestbookRepository(
        withAccessRepository(
          <Suspense fallback="loading">
            <TranslationPreloader>
              <AccessDatasetMenu
                datasetNumericId={2}
                fileDownloadSizes={fileDownloadSizes}
                hasOneTabularFileAtLeast={false}
                version={version}
                permissions={permissions}
                fileStore="s3"
                persistentId="doi:10.5072/FK2/ABCDEFGH"
                guestbookId={10}
              />
            </TranslationPreloader>
          </Suspense>
        ),
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.wrap(guestbookRepository.getGuestbook).should('not.have.been.called')
    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByRole('dialog').should('not.exist')
    cy.findByText('Your download has started.').should('exist')
  })

  it('opens the terms modal when custom terms exist without a guestbook', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions: DatasetPermissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              customTerms={{
                termsOfUse: 'Custom terms for testing'
              }}
            />
          </TranslationPreloader>
        </Suspense>
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ })
      .should('exist')
      .click()

    cy.findByRole('dialog').should('exist')
    cy.findByText('Custom Dataset Terms').should('exist')
    // Guestbook fields should not be visible since there is no guestbook
    cy.findByLabelText(/name/i).should('not.exist')
    cy.findByLabelText(/email/i).should('not.exist')
  })

  it('opens the terms modal when CC BY 4.0 license exists without a guestbook', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions: DatasetPermissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              license={{
                name: 'CC BY 4.0',
                uri: 'https://creativecommons.org/licenses/by/4.0',
                iconUri: 'https://licensebuttons.net/l/by/4.0/88x31.png'
              }}
            />
          </TranslationPreloader>
        </Suspense>
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ })
      .should('exist')
      .click()

    cy.findByRole('dialog').should('exist')
    // Guestbook fields should not be visible since there is no guestbook
    cy.findByLabelText(/name/i).should('not.exist')
    cy.findByLabelText(/email/i).should('not.exist')
  })

  it('downloads directly when custom terms exist but user can edit the dataset', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.create({
      canDownloadFiles: true,
      canUpdateDataset: true
    })
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              customTerms={{
                termsOfUse: 'Custom terms for testing'
              }}
            />
          </TranslationPreloader>
        </Suspense>
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByRole('dialog').should('not.exist')
    cy.findByText('Your download has started.').should('exist')
  })

  it('bypasses the custom terms modal for draft datasets', () => {
    const version = DatasetVersionMother.createDraft()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              customTerms={{
                termsOfUse: 'Custom terms for testing'
              }}
            />
          </TranslationPreloader>
        </Suspense>
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: /Download ZIP/ }).click()

    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByRole('dialog').should('not.exist')
    cy.findByText('Your download has started.').should('exist')
  })

  it('displays Download File and uses single-file download API for a single non-tabular downloadable file', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const submitGuestbookForDatafileDownloadStub = cy.stub().resolves('signed-url-single-file')
    const submitGuestbookForDatasetDownloadStub = cy.stub().resolves('signed-url-dataset')

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={true}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              singleDownloadableFile={{ id: 42, isTabular: false }}
            />
          </TranslationPreloader>
        </Suspense>,
        {
          submitGuestbookForDatafileDownload: submitGuestbookForDatafileDownloadStub,
          submitGuestbookForDatasetDownload: submitGuestbookForDatasetDownloadStub
        }
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Download File (2 KB)' }).should('exist')
    cy.get('body').should('not.contain.text', 'ZIP')
    cy.get('body').should('not.contain.text', 'Archival Format (.tab)')

    cy.findByRole('button', { name: 'Download File (2 KB)' }).click()

    cy.wrap(submitGuestbookForDatafileDownloadStub).should(
      'have.been.calledOnceWithExactly',
      42,
      EMPTY_GUESTBOOK_RESPONSE,
      FileDownloadMode.ORIGINAL
    )
    cy.wrap(submitGuestbookForDatasetDownloadStub).should('not.have.been.called')
    cy.get('@anchorClick').should('have.been.calledOnce')
    cy.findByText('Your download has started.').should('exist')
  })

  it('preserves original and archival formats without ZIP wording for a single tabular downloadable file', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES }),
      DatasetFileDownloadSizeMother.createArchival({ value: 4000, unit: FileSizeUnit.BYTES })
    ]
    const submitGuestbookForDatafileDownloadStub = cy.stub().resolves('signed-url-single-tabular')
    const submitGuestbookForDatasetDownloadStub = cy.stub().resolves('signed-url-dataset')

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
    })

    cy.customMount(
      withAccessRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={true}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              singleDownloadableFile={{ id: 77, isTabular: true }}
            />
          </TranslationPreloader>
        </Suspense>,
        {
          submitGuestbookForDatafileDownload: submitGuestbookForDatafileDownloadStub,
          submitGuestbookForDatasetDownload: submitGuestbookForDatasetDownloadStub
        }
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Download File (2 KB)' }).should('exist')
    cy.findByRole('button', { name: 'Archival Format (.tab) (3.9 KB)' }).should('exist')
    cy.get('body').should('not.contain.text', 'ZIP')

    cy.findByRole('button', { name: 'Archival Format (.tab) (3.9 KB)' }).click()

    cy.wrap(submitGuestbookForDatafileDownloadStub).should(
      'have.been.calledOnceWithExactly',
      77,
      EMPTY_GUESTBOOK_RESPONSE,
      'tab'
    )
    cy.wrap(submitGuestbookForDatasetDownloadStub).should('not.have.been.called')
    cy.get('@anchorClick').should('have.been.calledOnce')
  })

  it('uses single-file download API through DownloadWithTermsAndGuestbookModal when guestbook exists', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions =
      DatasetPermissionsMother.createWithFilesDownloadAllowedButNotUpdatePermissions()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]
    const guestbookRepository = createGuestbookRepository()
    const submitGuestbookForDatafileDownloadExecute = cy
      .stub(submitGuestbookForDatafileDownload, 'execute')
      .resolves('/api/v1/access/datafile/test-token')
    const submitGuestbookForDatasetDownloadExecute = cy
      .stub(submitGuestbookForDatasetDownload, 'execute')
      .resolves('/api/v1/access/dataset/test-token')

    cy.window().then((window) => {
      cy.stub(window.HTMLAnchorElement.prototype, 'click')
    })

    cy.customMount(
      withGuestbookRepository(
        <Suspense fallback="loading">
          <TranslationPreloader>
            <AccessDatasetMenu
              datasetNumericId={2}
              fileDownloadSizes={fileDownloadSizes}
              hasOneTabularFileAtLeast={false}
              version={version}
              permissions={permissions}
              fileStore="s3"
              persistentId="doi:10.5072/FK2/ABCDEFGH"
              guestbookId={10}
              singleDownloadableFile={{ id: 42, isTabular: false }}
            />
          </TranslationPreloader>
        </Suspense>,
        guestbookRepository
      )
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.findByRole('button', { name: 'Download File (2 KB)' }).click()
    cy.findByRole('dialog').should('exist')
    cy.findByLabelText(/name/i).type('Test User')
    cy.findByLabelText(/email/i).type('test.user@example.com')
    cy.findByRole('button', { name: 'Accept' }).click()

    cy.wrap(submitGuestbookForDatafileDownloadExecute).should('have.been.calledOnce')
    cy.wrap(submitGuestbookForDatafileDownloadExecute).its('firstCall.args.0').should('eq', 42)
    cy.wrap(submitGuestbookForDatasetDownloadExecute).should('not.have.been.called')
    cy.findByText('Your download has started.').should('exist')
  })

  it('does not show download options prematurely while resolving single downloadable file', () => {
    const version = DatasetVersionMother.createReleased()
    const permissions = DatasetPermissionsMother.createWithFilesDownloadAllowed()
    const fileDownloadSizes = [
      DatasetFileDownloadSizeMother.createOriginal({ value: 2000, unit: FileSizeUnit.BYTES })
    ]

    cy.customMount(
      <Suspense fallback="loading">
        <TranslationPreloader>
          <AccessDatasetMenu
            datasetNumericId={2}
            fileDownloadSizes={fileDownloadSizes}
            hasOneTabularFileAtLeast={false}
            version={version}
            permissions={permissions}
            fileStore="s3"
            persistentId="doi:10.5072/FK2/ABCDEFGH"
            isLoadingSingleDownloadableFile={true}
          />
        </TranslationPreloader>
      </Suspense>
    )

    cy.findByRole('button', { name: 'Access Dataset' }).click()
    cy.get('body').should('not.contain.text', 'Download ZIP')
    cy.get('body').should('not.contain.text', 'Download File')
  })
})
