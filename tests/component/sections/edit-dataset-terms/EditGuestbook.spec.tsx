import { ReactNode, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { UpwardHierarchyNodeMother } from '@tests/component/shared/hierarchy/domain/models/UpwardHierarchyNodeMother'
import { EditGuestbook } from '@/sections/edit-dataset-terms/edit-guestbook/EditGuestbook'
import { DatasetProvider } from '@/sections/dataset/DatasetProvider'
import { DatasetContext } from '@/sections/dataset/DatasetContext'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import {
  DatasetMother,
  DatasetVersionMother
} from '@tests/component/dataset/domain/models/DatasetMother'
import { Dataset } from '@/dataset/domain/models/Dataset'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { WithRepositories } from '@tests/component/WithRepositories'

const LocationDisplay = () => {
  const location = useLocation()
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>
}

const datasetRepository: DatasetRepository = {} as DatasetRepository
let guestbookRepository: GuestbookRepository

const mockGuestbooks: Guestbook[] = [
  {
    id: 1,
    name: 'Data Request Guestbook',
    enabled: true,
    emailRequired: true,
    nameRequired: true,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [],
    createTime: '2026-01-01T00:00:00.000Z',
    dataverseId: 1
  },
  {
    id: 2,
    name: 'Secondary Guestbook',
    enabled: true,
    emailRequired: true,
    nameRequired: false,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [
      {
        question: 'How will you use this data?',
        required: true,
        displayOrder: 1,
        type: 'text',
        hidden: false
      }
    ],
    createTime: '2026-01-01T00:00:00.000Z',
    dataverseId: 1
  }
]

const disabledGuestbook: Guestbook = {
  id: 3,
  name: 'Disabled Guestbook',
  enabled: false,
  emailRequired: true,
  nameRequired: false,
  institutionRequired: false,
  positionRequired: false,
  customQuestions: [],
  createTime: '2026-01-01T00:00:00.000Z',
  dataverseId: 1
}

describe('EditGuestbook', () => {
  const withProviders = (component: ReactNode, dataset: Dataset) => {
    datasetRepository.getByPersistentId = cy.stub().resolves(dataset)
    datasetRepository.getByPrivateUrlToken = cy.stub().resolves(dataset)

    return (
      <WithRepositories guestbookRepository={guestbookRepository}>
        <DatasetProvider
          searchParams={{ persistentId: 'some-persistent-id', version: 'some-version' }}
          repository={datasetRepository}>
          {component}
        </DatasetProvider>
      </WithRepositories>
    )
  }

  const withDatasetContext = (component: ReactNode, dataset: Dataset | undefined) => (
    <WithRepositories guestbookRepository={guestbookRepository}>
      <DatasetContext.Provider
        value={{
          dataset,
          isLoading: false,
          refreshDataset: () => {}
        }}>
        {component}
      </DatasetContext.Provider>
    </WithRepositories>
  )

  beforeEach(() => {
    guestbookRepository = {
      createGuestbook: cy.stub(),
      editGuestbook: cy.stub(),
      getGuestbook: cy.stub(),
      getGuestbooksByCollectionId: cy.stub().resolves(mockGuestbooks),
      getGuestbookResponsesByGuestbookId: cy.stub(),
      setGuestbookEnabled: cy.stub(),
      downloadGuestbookResponsesByCollectionId: cy.stub(),
      downloadGuestbookResponsesByGuestbookId: cy.stub(),
      assignDatasetGuestbook: cy.stub().resolves(undefined),
      removeDatasetGuestbook: cy.stub().resolves(undefined)
    }
  })

  it('renders guestbook options and keeps Save Changes disabled for current guestbook', () => {
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Data Request Guestbook').should('be.checked')
    cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
    cy.wrap(
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    ).should('have.been.calledWith', 'root', false, false)
    cy.findByRole('button', { name: 'Clear Selection' }).should('be.enabled')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
  })

  it('includes inherited guestbooks when the dataset is in a subcollection', () => {
    const dataset = DatasetMother.create({
      guestbookId: mockGuestbooks[0].id,
      hierarchy: UpwardHierarchyNodeMother.createDataset({
        parent: UpwardHierarchyNodeMother.createSubCollection({
          id: '17',
          name: 'SubCollection',
          parent: UpwardHierarchyNodeMother.createCollection({ id: 'root', name: 'Root' })
        })
      })
    })

    cy.customMount(
      withProviders(<EditGuestbook guestbookRepository={guestbookRepository} />, dataset)
    )

    cy.wrap(
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    ).should('have.been.calledWith', '17', false, true)
  })

  it('enables Save Changes when selecting a different guestbook', () => {
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
  })

  it('reports dirty state when guestbook selection changes', () => {
    const onFormStateChange = cy.stub().as('onFormStateChange')
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook onFormStateChange={onFormStateChange} />, dataset))

    cy.findByLabelText('Secondary Guestbook').click()

    cy.get('@onFormStateChange').should('have.been.calledWith', true)
  })

  it('keeps Save Changes disabled when dataset has no assigned guestbook and none is selected', () => {
    const dataset = DatasetMother.create({ guestbookId: undefined })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
    cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Clear Selection' }).should('not.exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
  })

  it('falls back to no preselection when dataset has no guestbook id', () => {
    const dataset = DatasetMother.create({ guestbookId: undefined })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
    cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Clear Selection' }).should('not.exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
  })

  it('does not show disabled guestbooks in the list', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves([
      ...mockGuestbooks,
      disabledGuestbook
    ])
    const dataset = DatasetMother.create({ guestbookId: undefined })

    cy.customMount(
      withProviders(<EditGuestbook guestbookRepository={guestbookRepository} />, dataset)
    )

    cy.findByLabelText('Data Request Guestbook').should('exist')
    cy.findByLabelText('Secondary Guestbook').should('exist')
    cy.findByLabelText('Disabled Guestbook').should('not.exist')
  })

  it('clears the selected guestbook when clicking Clear Selection', () => {
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByRole('button', { name: 'Clear Selection' }).click()

    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
    cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Clear Selection' }).should('not.exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
  })

  it('renders the empty state message with the collection name', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves(
      []
    )
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Data Request Guestbook').should('not.exist')
    cy.findByLabelText('Secondary Guestbook').should('not.exist')
    cy.findByRole('link', { name: 'Dataset Guestbook' }).should(
      'have.attr',
      'href',
      'https://guides.dataverse.org/en/6.9/user/dataverse-management.html#dataset-guestbooks'
    )
    cy.findByText(/There are no guestbooks enabled in Root\./).should('exist')
    cy.findByText(/To create a guestbook, return to Root,/).should('exist')
    cy.findByText(/select the "Dataset Guestbooks" option\./).should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
  })

  it('opens preview modal when clicking Preview Guestbook', () => {
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findAllByRole('button', { name: 'Preview Guestbook' }).should('have.length', 2)
    cy.findAllByRole('button', { name: 'Preview Guestbook' }).eq(1).click()

    cy.findByRole('dialog')
      .should('be.visible')
      .within(() => {
        cy.findByText('Secondary Guestbook').should('exist')
        cy.findByText(/How will you use this data\?/).should('exist')
        cy.findByText('Preview Guestbook').should('exist')
        cy.findByText('Secondary Guestbook').should('exist')
        cy.findByText(/Account Information/).should('exist')
        cy.findByText(/Custom Questions/).should('exist')
        cy.findByText(/Email \(Required\)/).should('exist')
        cy.findByText(/Institution \(Optional\)/).should('exist')
        cy.findByText(/Name \(Optional\)/).should('exist')
        cy.findByText(/Position \(Optional\)/).should('exist')
      })
  })

  it('closes preview modal when clicking Close', () => {
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findAllByRole('button', { name: 'Preview Guestbook' }).eq(0).click()
    cy.findByRole('dialog').should('be.visible')
    cy.findByText('Close').click()
    cy.findByRole('dialog').should('not.exist')
  })

  it('calls onPreview callback when provided', () => {
    const onPreview = cy.stub().as('onPreview')
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook onPreview={onPreview} />, dataset))

    cy.findAllByRole('button', { name: 'Preview Guestbook' }).eq(0).click()
    cy.get('@onPreview').should('have.been.calledOnce')
    cy.findByRole('dialog').should('not.exist')
  })

  it('submits selected guestbook', () => {
    const assignDatasetGuestbookStub =
      guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>
    assignDatasetGuestbookStub.resolves(undefined)
    assignDatasetGuestbookStub.as('assignDatasetGuestbookExecute')
    const dataset = DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.get('@assignDatasetGuestbookExecute').should(
      'have.been.calledOnceWith',
      999,
      mockGuestbooks[1].id
    )
  })

  it('navigates back to the dataset view when clicking Cancel without submitting', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    const releasedDataset = DatasetMother.create({
      id: 999,
      persistentId: 'doi:10.5072/FK2/CANCELPID',
      guestbookId: mockGuestbooks[0].id,
      version: DatasetVersionMother.createReleased()
    })

    cy.customMount(
      withProviders(
        <>
          <EditGuestbook />
          <LocationDisplay />
        </>,
        releasedDataset
      )
    )

    cy.findByRole('button', { name: 'Cancel' }).click()
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi%3A10.5072%2FFK2%2FCANCELPID&version=1.0'
    )
    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
  })

  it('navigates with DRAFT version query param after successful submit for draft datasets', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).resolves(
      undefined
    )
    const draftDataset = DatasetMother.create({
      id: 999,
      persistentId: 'doi:10.5072/FK2/DRAFTPID',
      guestbookId: mockGuestbooks[0].id,
      version: DatasetVersionMother.createDraft()
    })

    cy.customMount(
      withProviders(
        <>
          <EditGuestbook />
          <LocationDisplay />
        </>,
        draftDataset
      )
    )

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi%3A10.5072%2FFK2%2FDRAFTPID&version=DRAFT'
    )
  })

  it('navigates with current version query param after successful submit for non-draft datasets', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).resolves(
      undefined
    )
    const releasedDataset = DatasetMother.create({
      id: 999,
      persistentId: 'doi:10.5072/FK2/RELEASEDPID',
      guestbookId: mockGuestbooks[0].id,
      version: DatasetVersionMother.createReleased()
    })

    cy.customMount(
      withProviders(
        <>
          <EditGuestbook />
          <LocationDisplay />
        </>,
        releasedDataset
      )
    )

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi%3A10.5072%2FFK2%2FRELEASEDPID&version=1.0'
    )
  })

  it('navigates with viewed version from searchParams after successful submit even when latest dataset version is draft', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).resolves(
      undefined
    )
    const draftDataset = DatasetMother.create({
      id: 999,
      persistentId: 'doi:10.5072/FK2/RELEASEDPID',
      guestbookId: mockGuestbooks[0].id,
      version: DatasetVersionMother.createDraftAsLatestVersion()
    })

    cy.customMount(
      withProviders(
        <>
          <EditGuestbook />
          <LocationDisplay />
        </>,
        draftDataset
      ),
      ['/datasets/edit-terms?persistentId=doi%3A10.5072%2FFK2%2FRELEASEDPID&version=1.0']
    )

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi%3A10.5072%2FFK2%2FRELEASEDPID&version=1.0'
    )
  })

  it('navigates with viewed version from searchParams after clicking Cancel', () => {
    const draftDataset = DatasetMother.create({
      id: 999,
      persistentId: 'doi:10.5072/FK2/CANCELPID',
      guestbookId: mockGuestbooks[0].id,
      version: DatasetVersionMother.createDraftAsLatestVersion()
    })

    cy.customMount(
      withProviders(
        <>
          <EditGuestbook />
          <LocationDisplay />
        </>,
        draftDataset
      ),
      ['/datasets/edit-terms?persistentId=doi%3A10.5072%2FFK2%2FCANCELPID&version=2.0']
    )

    cy.findByRole('button', { name: 'Cancel' }).click()
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi%3A10.5072%2FFK2%2FCANCELPID&version=2.0'
    )
  })

  it('keeps selected guestbook when dataset has no assigned guestbook and selected id still exists after guestbooks refresh', () => {
    const collectionA = 'collection-a'
    const collectionB = 'collection-b'
    const guestbooksForA = mockGuestbooks
    const guestbooksForB = [mockGuestbooks[1]]

    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (collectionIdOrAlias) => {
        if (collectionIdOrAlias === collectionA) return Promise.resolve(guestbooksForA)
        return Promise.resolve(guestbooksForB)
      }
    )

    const createDataset = (collectionId: string) =>
      DatasetMother.create({
        guestbookId: undefined,
        hierarchy: UpwardHierarchyNodeMother.createDataset({
          parent: UpwardHierarchyNodeMother.createCollection({ id: collectionId, name: 'Root' })
        })
      })

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(createDataset(collectionA))
      return (
        <>
          {withDatasetContext(<EditGuestbook />, dataset)}
          <button onClick={() => setDataset(createDataset(collectionB))} type="button">
            Switch Collection
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByRole('button', { name: 'Switch Collection' }).click()
    cy.findByLabelText('Secondary Guestbook').should('be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
  })

  it('keeps current selected guestbook when dataset has assigned guestbook but user selected another valid guestbook', () => {
    const collectionA = 'collection-a'
    const collectionB = 'collection-b'
    const guestbooksForA = mockGuestbooks
    const guestbooksForB = [mockGuestbooks[0], mockGuestbooks[1]]

    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (collectionIdOrAlias) => {
        if (collectionIdOrAlias === collectionA) return Promise.resolve(guestbooksForA)
        return Promise.resolve(guestbooksForB)
      }
    )

    const createDataset = (collectionId: string) =>
      DatasetMother.create({
        guestbookId: mockGuestbooks[0].id,
        hierarchy: UpwardHierarchyNodeMother.createDataset({
          parent: UpwardHierarchyNodeMother.createCollection({ id: collectionId, name: 'Root' })
        })
      })

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(createDataset(collectionA))
      return (
        <>
          {withDatasetContext(<EditGuestbook />, dataset)}
          <button onClick={() => setDataset(createDataset(collectionB))} type="button">
            Switch Collection
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Switch Collection' }).click()
    cy.findByLabelText('Secondary Guestbook').should('be.checked')
    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
  })

  it('does not submit when selectedGuestbookId is undefined and dataset has no guestbook', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'removeDatasetGuestbookExecute'
    )
    const dataset = DatasetMother.create({ id: 999, guestbookId: undefined })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.get('form').submit()
    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
    cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
  })

  it('does not submit when dataset is undefined', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'removeDatasetGuestbookExecute'
    )

    cy.customMount(withDatasetContext(<EditGuestbook />, undefined))

    cy.get('form').submit()
    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
    cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
  })

  it('removes selected guestbook when selection is cleared and saved', () => {
    const removeDatasetGuestbookStub =
      guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>
    removeDatasetGuestbookStub.resolves(undefined)
    removeDatasetGuestbookStub.as('removeDatasetGuestbookExecute')
    const dataset = DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByRole('button', { name: 'Clear Selection' }).click()
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.get('@removeDatasetGuestbookExecute').should('have.been.calledOnceWith', 999)
    cy.wrap(guestbookRepository.assignDatasetGuestbook).should('not.have.been.called')
  })

  it('shows assign guestbook error alert when save fails', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('unexpected')
    )
    const dataset = DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByText(
      /An error occurred while updating the dataset guestbook. Please try again./
    ).should('exist')
  })

  it('shows remove guestbook error alert when clear and save fails', () => {
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('unexpected')
    )
    const dataset = DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByRole('button', { name: 'Clear Selection' }).click()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByText(
      /An error occurred while updating the dataset guestbook. Please try again./
    ).should('exist')
  })

  it('shows an error alert when loading guestbooks fails', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('network error')
    )
    const dataset = DatasetMother.create({ guestbookId: mockGuestbooks[0].id })

    cy.customMount(withProviders(<EditGuestbook />, dataset))

    cy.findByText(
      /Something went wrong getting guestbooks by collection id. Try again later./
    ).should('exist')
  })

  it('follows a guestbook assignment received on rerender when the editor is untouched', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'removeDatasetGuestbookExecute'
    )
    const onFormStateChange = cy.stub().as('onFormStateChange')

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(
        DatasetMother.create({ id: 999, guestbookId: undefined })
      )
      return (
        <>
          {withDatasetContext(<EditGuestbook onFormStateChange={onFormStateChange} />, dataset)}
          <button
            onClick={() =>
              setDataset(DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id }))
            }
            type="button">
            Receive Assignment
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')

    cy.findByRole('button', { name: 'Receive Assignment' }).click()

    cy.findByLabelText('Data Request Guestbook').should('be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.get('@onFormStateChange').should('not.have.been.calledWith', true)

    cy.get('form').submit()

    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
    cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
  })

  it('keeps a deliberate clear when the assignment changes on rerender', () => {
    const removeDatasetGuestbookStub =
      guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>
    removeDatasetGuestbookStub.resolves(undefined)
    removeDatasetGuestbookStub.as('removeDatasetGuestbookExecute')

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(
        DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[0].id })
      )
      return (
        <>
          {withDatasetContext(<EditGuestbook />, dataset)}
          <button
            onClick={() =>
              setDataset(DatasetMother.create({ id: 999, guestbookId: mockGuestbooks[1].id }))
            }
            type="button">
            Receive Assignment
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Data Request Guestbook').should('be.checked')
    cy.findByRole('button', { name: 'Clear Selection' }).click()
    cy.findByRole('button', { name: 'Receive Assignment' }).click()

    cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled').click()

    cy.get('@removeDatasetGuestbookExecute').should('have.been.calledOnceWith', 999)
    cy.wrap(guestbookRepository.assignDatasetGuestbook).should('not.have.been.called')
  })

  it('does not treat the automatic fallback as an explicit clear when an assignment arrives later', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'removeDatasetGuestbookExecute'
    )
    const collectionA = 'collection-a'
    const collectionB = 'collection-b'

    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (collectionIdOrAlias) =>
        Promise.resolve(collectionIdOrAlias === collectionA ? mockGuestbooks : [mockGuestbooks[0]])
    )

    const createDataset = (collectionId: string, guestbookId: number | undefined) =>
      DatasetMother.create({
        id: 999,
        guestbookId,
        hierarchy: UpwardHierarchyNodeMother.createDataset({
          parent: UpwardHierarchyNodeMother.createCollection({ id: collectionId, name: 'Root' })
        })
      })

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(createDataset(collectionA, undefined))
      return (
        <>
          {withDatasetContext(<EditGuestbook />, dataset)}
          <button onClick={() => setDataset(createDataset(collectionB, undefined))} type="button">
            Switch Collection
          </button>
          <button
            onClick={() => setDataset(createDataset(collectionB, mockGuestbooks[0].id))}
            type="button">
            Receive Assignment
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    // The selected guestbook disappears after the refresh and there is no
    // current assignment, so the editor falls back to no selection.
    cy.findByRole('button', { name: 'Switch Collection' }).click()
    cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')

    // The fallback was automatic, not an explicit clear: a later assignment
    // is followed instead of being removed on save.
    cy.findByRole('button', { name: 'Receive Assignment' }).click()
    cy.findByLabelText('Data Request Guestbook').should('be.checked')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')

    cy.get('form').submit()

    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
    cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
  })

  it('disables Save and blocks submit when refreshing the guestbook options fails', () => {
    ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'assignDatasetGuestbookExecute'
    )
    ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
      'removeDatasetGuestbookExecute'
    )
    const collectionA = 'collection-a'
    const collectionB = 'collection-b'

    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (collectionIdOrAlias) =>
        collectionIdOrAlias === collectionA
          ? Promise.resolve(mockGuestbooks)
          : Promise.reject(new Error('network error'))
    )

    const createDataset = (collectionId: string) =>
      DatasetMother.create({
        id: 999,
        guestbookId: mockGuestbooks[0].id,
        hierarchy: UpwardHierarchyNodeMother.createDataset({
          parent: UpwardHierarchyNodeMother.createCollection({ id: collectionId, name: 'Root' })
        })
      })

    const Harness = () => {
      const [dataset, setDataset] = useState<Dataset>(createDataset(collectionA))
      return (
        <>
          {withDatasetContext(<EditGuestbook />, dataset)}
          <button onClick={() => setDataset(createDataset(collectionB))} type="button">
            Switch Collection
          </button>
        </>
      )
    }

    cy.customMount(<Harness />)

    cy.findByLabelText('Secondary Guestbook').click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')

    cy.findByRole('button', { name: 'Switch Collection' }).click()

    cy.findByText(
      /Something went wrong getting guestbooks by collection id. Try again later./
    ).should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')

    cy.get('form').submit()

    cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
    cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
  })

  describe('when the assigned guestbook is not among the selectable options', () => {
    const inheritedGuestbook: Guestbook = {
      id: 99,
      name: 'Inherited Guestbook',
      enabled: true,
      emailRequired: true,
      nameRequired: false,
      institutionRequired: false,
      positionRequired: false,
      customQuestions: [],
      createTime: '2026-01-01T00:00:00.000Z',
      dataverseId: 42
    }

    beforeEach(() => {
      ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).resolves(
        inheritedGuestbook
      )
    })

    it('shows the current assignment as selected and preserves it when saving without touching the editor', () => {
      ;(guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
        'assignDatasetGuestbookExecute'
      )
      ;(guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>).as(
        'removeDatasetGuestbookExecute'
      )
      const onFormStateChange = cy.stub().as('onFormStateChange')
      const dataset = DatasetMother.create({ id: 999, guestbookId: inheritedGuestbook.id })

      cy.customMount(
        withProviders(<EditGuestbook onFormStateChange={onFormStateChange} />, dataset)
      )

      cy.findByLabelText('Inherited Guestbook').should('be.checked').and('be.disabled')
      cy.findByText(/currently assigned to the dataset/).should('exist')
      cy.findByLabelText('Data Request Guestbook').should('not.be.checked')
      cy.findByLabelText('Secondary Guestbook').should('not.be.checked')
      cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
      cy.get('@onFormStateChange').should('not.have.been.calledWith', true)

      cy.get('form').submit()

      cy.get('@assignDatasetGuestbookExecute').should('not.have.been.called')
      cy.get('@removeDatasetGuestbookExecute').should('not.have.been.called')
    })

    it('removes the assignment only when the selection is explicitly cleared and saved', () => {
      const removeDatasetGuestbookStub =
        guestbookRepository.removeDatasetGuestbook as Cypress.Agent<sinon.SinonStub>
      removeDatasetGuestbookStub.resolves(undefined)
      removeDatasetGuestbookStub.as('removeDatasetGuestbookExecute')
      const dataset = DatasetMother.create({ id: 999, guestbookId: inheritedGuestbook.id })

      cy.customMount(withProviders(<EditGuestbook />, dataset))

      cy.findByLabelText('Inherited Guestbook').should('be.checked')
      cy.findByRole('button', { name: 'Clear Selection' }).click()

      cy.findByLabelText('Inherited Guestbook').should('not.exist')
      cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled').click()

      cy.get('@removeDatasetGuestbookExecute').should('have.been.calledOnceWith', 999)
      cy.wrap(guestbookRepository.assignDatasetGuestbook).should('not.have.been.called')
    })

    it('replaces the assignment when another guestbook is selected and saved', () => {
      const assignDatasetGuestbookStub =
        guestbookRepository.assignDatasetGuestbook as Cypress.Agent<sinon.SinonStub>
      assignDatasetGuestbookStub.resolves(undefined)
      assignDatasetGuestbookStub.as('assignDatasetGuestbookExecute')
      const dataset = DatasetMother.create({ id: 999, guestbookId: inheritedGuestbook.id })

      cy.customMount(withProviders(<EditGuestbook />, dataset))

      cy.findByLabelText('Inherited Guestbook').should('be.checked')
      cy.findByLabelText('Secondary Guestbook').click()
      cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled').click()

      cy.get('@assignDatasetGuestbookExecute').should(
        'have.been.calledOnceWith',
        999,
        mockGuestbooks[1].id
      )
      cy.wrap(guestbookRepository.removeDatasetGuestbook).should('not.have.been.called')
    })

    it('shows the generic label and no preview when the fetched guestbook is not the current assignment', () => {
      // A stale fetch can resolve with a different guestbook than the
      // current assignment; its name and preview must not be shown.
      ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).resolves({
        ...inheritedGuestbook,
        id: 100,
        name: 'Stale Guestbook'
      })
      const dataset = DatasetMother.create({ id: 999, guestbookId: inheritedGuestbook.id })

      cy.customMount(withProviders(<EditGuestbook />, dataset))

      cy.findByLabelText('Current Guestbook').should('be.checked').and('be.disabled')
      cy.findByLabelText('Stale Guestbook').should('not.exist')
      // Only the two selectable guestbooks offer a preview.
      cy.findAllByRole('button', { name: 'Preview Guestbook' }).should('have.length', 2)
      cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    })
  })
})
