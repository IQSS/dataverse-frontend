import {
  DatasetLockMother,
  DatasetMother,
  DatasetPermissionsMother,
  DatasetVersionMother
} from '../../../../dataset/domain/models/DatasetMother'
import { EditDatasetMenu } from '../../../../../../src/sections/dataset/dataset-action-buttons/edit-dataset-menu/EditDatasetMenu'
import { DatasetMockRepository } from '@/stories/dataset/DatasetMockRepository'
import { QueryParamKey, Route } from '@/sections/Route.enum'
import { DatasetNonNumericVersion } from '@/dataset/domain/models/Dataset'
import { WithRepositories } from '@tests/component/WithRepositories'
import { useLocation } from 'react-router-dom'

function LocationDisplay() {
  const location = useLocation()
  return <output aria-label="Current location">{`${location.pathname}${location.search}`}</output>
}

describe('EditDatasetMenu', () => {
  it('renders the EditDatasetMenu if the user has update dataset permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true,
      version: DatasetVersionMother.createReleasedWithLatestVersionIsADraft()
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').should('be.enabled').click()
    cy.findByRole('button', { name: 'Files (Upload)' }).should('exist')
    cy.findByRole('button', { name: 'Metadata' }).should('exist')
    cy.findByRole('button', { name: 'Terms and Guestbook' }).should('exist')
    cy.findByRole('button', { name: 'Thumbnails + Widgets' }).should('exist')
    cy.findByRole('button', { name: /Delete/ }).should('exist')
    cy.findByRole('button', { name: 'Permissions' }).should('exist')
    cy.findByRole('button', { name: 'Private URL' }).should('exist')
    cy.findByRole('button', { name: 'Deaccession Dataset' }).should('exist')
  })
  ;[
    { version: () => DatasetVersionMother.createReleased(), expectedVersion: '1.0' },
    { version: () => DatasetVersionMother.createDraft(), expectedVersion: 'DRAFT' }
  ].forEach(({ version, expectedVersion }) => {
    it(`opens Thumbnails + Widgets for the viewed ${expectedVersion} version instead of a placeholder modal`, () => {
      const dataset = DatasetMother.create({
        persistentId: 'doi:10.5072/FK2/A+B&C',
        version: version(),
        permissions: DatasetPermissionsMother.createWithAllAllowed(),
        locks: []
      })
      cy.mountAuthenticated(
        <WithRepositories datasetRepository={new DatasetMockRepository()}>
          <EditDatasetMenu dataset={dataset} />
          <LocationDisplay />
        </WithRepositories>
      )

      cy.findByRole('button', { name: 'Edit Dataset' }).click()
      cy.findByRole('button', { name: 'Thumbnails + Widgets' }).click()
      cy.findByLabelText('Current location').should(($location) => {
        const url = new URL($location.text(), 'https://frontend.example.org')
        expect(url.pathname).to.equal(Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS)
        expect(url.searchParams.get(QueryParamKey.PERSISTENT_ID)).to.equal(dataset.persistentId)
        expect(url.searchParams.get(QueryParamKey.VERSION)).to.equal(expectedVersion)
      })
      cy.findByRole('dialog').should('not.exist')
    })
  })

  it('does not render if the user is not authenticated', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true,
      version: DatasetVersionMother.createReleasedWithLatestVersionIsADraft()
    })

    cy.customMount(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).should('not.exist')
  })

  it('does not render the EditDatasetMenu if the user does not have update dataset permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithUpdateDatasetNotAllowed(),
      locks: []
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).should('not.exist')
  })

  it('renders the button disabled if the dataset is locked from edits', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithUpdateDatasetAllowed(),
      locks: [DatasetLockMother.createLockedInEditInProgress()]
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').should('be.disabled')
  })

  it('renders some options enabled if the dataset has valid terms of access', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithUpdateDatasetAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Files (Upload)' })
      .should('exist')
      .should('not.have.class', 'disabled')
    cy.findByRole('button', { name: 'Metadata' })
      .should('exist')
      .should('not.have.class', 'disabled')
  })

  it('renders some options disabled if the dataset does not have valid terms of access', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithUpdateDatasetAllowed(),
      locks: [],
      hasValidTermsOfAccess: false
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Files (Upload)' })
      .should('exist')
      .should('have.class', 'disabled')
    cy.findByRole('button', { name: 'Metadata' }).should('exist').should('have.class', 'disabled')
  })

  it('clicks on the Files (Upload) button', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Files (Upload)' }).click()
  })

  it('clicks on the Files (Upload) button and dataset version is DRAFT', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true,
      version: DatasetVersionMother.createDraft()
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Files (Upload)' }).click()
  })

  it('clicks on the Metadata button', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Metadata' }).click()
  })

  it('clicks on the Deaccession button', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createReleased(),
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Deaccession Dataset' }).click()
    cy.findByText('Deaccession is permanent.').should('exist')
  })

  it('hides Deaccession button if current version is deaccessioned', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createDeaccessioned(),
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Deaccession Dataset' }).should('not.exist')
  })

  it('clicks on the Delete button', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createNotReleased(),
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })
    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: /Delete/ }).click()
    cy.findByText(/Are you sure you want to delete this dataset\?/i).should('exist')
    cy.findByRole('button', { name: 'Delete' }).click()
    cy.findByText(/The dataset has been deleted./).should('exist')

    const searchParams = new URLSearchParams({
      [QueryParamKey.PERSISTENT_ID]: dataset.persistentId,
      [QueryParamKey.VERSION]: DatasetNonNumericVersion.LATEST_PUBLISHED
    })

    expect(decodeURIComponent(searchParams.toString())).to.equal(
      `${QueryParamKey.PERSISTENT_ID}=${dataset.persistentId}&${QueryParamKey.VERSION}=${DatasetNonNumericVersion.LATEST_PUBLISHED}`
    )
  })

  it('clicks on the Terms and Guestbook button', () => {
    const dataset = DatasetMother.create({
      version: DatasetVersionMother.createReleased(),
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Terms and Guestbook' }).click()
  })

  it('does not render the upload files button if dataset file store does not start with "s3"', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithAllAllowed(),
      locks: [],
      hasValidTermsOfAccess: true,
      fileStore: 'non-s3-file-store'
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Files (Upload)' }).should('not.exist')
  })

  it('renders the Edit Private URL if user can manage file permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.create({
        canUpdateDataset: true,
        canManageDatasetPermissions: false,
        canManageFilesPermissions: true
      }),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={new DatasetMockRepository()}>
        <EditDatasetMenu dataset={dataset} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Private URL' }).should('exist')
  })

  it('renders the Edit Private URL if user can manage dataset permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.create({
        canUpdateDataset: true,
        canManageDatasetPermissions: true,
        canManageFilesPermissions: false
      }),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <EditDatasetMenu datasetRepository={new DatasetMockRepository()} dataset={dataset} />
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Private URL' }).should('exist')
  })

  it('does not render permissions or private URL options if user cannot manage dataset or file permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.create({
        canUpdateDataset: true,
        canManageDatasetPermissions: false,
        canManageFilesPermissions: false
      }),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <EditDatasetMenu datasetRepository={new DatasetMockRepository()} dataset={dataset} />
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Permissions' }).should('not.exist')
    cy.findByRole('button', { name: 'Private URL' }).should('not.exist')
  })

  it('renders only the dataset permissions submenu item if user can manage dataset permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.create({
        canUpdateDataset: true,
        canManageDatasetPermissions: true,
        canManageFilesPermissions: false
      }),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <EditDatasetMenu datasetRepository={new DatasetMockRepository()} dataset={dataset} />
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Permissions' }).click()
    cy.findByRole('button', { name: 'Dataset' }).should('exist')
    cy.findByRole('button', { name: 'File' }).should('not.exist')
  })

  it('renders only the file permissions submenu item if user can manage file permissions', () => {
    const dataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.create({
        canUpdateDataset: true,
        canManageDatasetPermissions: false,
        canManageFilesPermissions: true
      }),
      locks: [],
      hasValidTermsOfAccess: true
    })

    cy.mountAuthenticated(
      <EditDatasetMenu datasetRepository={new DatasetMockRepository()} dataset={dataset} />
    )

    cy.findByRole('button', { name: 'Edit Dataset' }).click()
    cy.findByRole('button', { name: 'Permissions' }).click()
    cy.findByRole('button', { name: 'Dataset' }).should('not.exist')
    cy.findByRole('button', { name: 'File' }).should('exist')
  })
})
