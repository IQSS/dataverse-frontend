import {
  EditFileMetadata,
  EditFileMetadataReferrer
} from '@/sections/edit-file-metadata/EditFileMetadata'
import { LoadingProvider } from '../../../../src/shared/contexts/loading/LoadingProvider'
import { FileMother } from '@tests/component/files/domain/models/FileMother'
import { FilePermissionsMother } from '@tests/component/files/domain/models/FilePermissionsMother'
import { FileMockRepository } from '@/stories/file/FileMockRepository'
import { DatasetVersionMother } from '@tests/component/dataset/domain/models/DatasetMother'
import { UpwardHierarchyNodeMother } from '@tests/component/shared/hierarchy/domain/models/UpwardHierarchyNodeMother'

const fileRepository = new FileMockRepository()

describe('EditFileMetadata Component', () => {
  it('renders loading state', () => {
    cy.stub(fileRepository, 'getById').returns(new Promise(() => {})) // Simulate loading

    cy.customMount(
      <LoadingProvider>
        <EditFileMetadata
          fileId={1}
          fileRepository={fileRepository}
          referrer={EditFileMetadataReferrer.FILE}
        />
      </LoadingProvider>
    )

    cy.findByTestId('edit-file-metadata-skeleton').should('exist')
    cy.findByRole('heading', { name: 'Edit File Metadata' }).should('not.exist')
  })

  it('renders not found page if file is missing', () => {
    const fileNotFoundRepository = new FileMockRepository()
    fileNotFoundRepository.getById = cy.stub().resolves(undefined)
    cy.customMount(
      <LoadingProvider>
        <EditFileMetadata
          fileId={1}
          fileRepository={fileNotFoundRepository}
          referrer={EditFileMetadataReferrer.FILE}
        />
      </LoadingProvider>
    )

    cy.findByTestId('not-found-page').should('exist')
  })

  it('renders edit form if file exists and user has permissions', () => {
    cy.customMount(
      <LoadingProvider>
        <EditFileMetadata
          fileId={1}
          fileRepository={fileRepository}
          referrer={EditFileMetadataReferrer.FILE}
        />
      </LoadingProvider>
    )
    cy.findByRole('heading', { name: 'Edit File Metadata' }).should('exist')
    cy.findByTestId('edit-file-metadata-form').should('exist')
  })

  it('shows permission error if user cannot edit', () => {
    cy.stub(fileRepository, 'getById').resolves(
      FileMother.createRealistic({
        permissions: FilePermissionsMother.createWithDeniedPermissions()
      })
    )

    cy.customMount(
      <LoadingProvider>
        <EditFileMetadata
          fileId={1}
          fileRepository={fileRepository}
          referrer={EditFileMetadataReferrer.FILE}
        />
      </LoadingProvider>
    )

    cy.findByRole('alert').should('exist')
  })

  it('sets document.title to owning dataset version title and containing collection', () => {
    const root = UpwardHierarchyNodeMother.createCollection({ name: 'Demo Dataverse' })
    const subCollection = UpwardHierarchyNodeMother.createSubCollection({
      name: 'Research Data',
      parent: root
    })
    const datasetNode = UpwardHierarchyNodeMother.createDataset({
      name: 'Replication Data',
      parent: subCollection
    })
    const fileInSubCollection = FileMother.createRealistic({
      name: 'data.tab',
      datasetVersion: DatasetVersionMother.createRealistic({ title: 'Replication Data' }),
      hierarchy: UpwardHierarchyNodeMother.createFile({ name: 'data.tab', parent: datasetNode })
    })
    cy.stub(fileRepository, 'getById').resolves(fileInSubCollection)

    cy.customMount(
      <LoadingProvider>
        <EditFileMetadata
          fileId={1}
          fileRepository={fileRepository}
          referrer={EditFileMetadataReferrer.FILE}
        />
      </LoadingProvider>
    )

    cy.document().its('title').should('eq', 'Replication Data - Research Data')
  })
})
