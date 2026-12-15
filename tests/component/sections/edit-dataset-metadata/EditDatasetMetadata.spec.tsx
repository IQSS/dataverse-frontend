import { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { DatasetRepository } from '../../../../src/dataset/domain/repositories/DatasetRepository'
import { DatasetMother, DatasetVersionMother } from '../../dataset/domain/models/DatasetMother'
import { UpwardHierarchyNodeMother } from '../../shared/hierarchy/domain/models/UpwardHierarchyNodeMother'
import { LoadingProvider } from '../../../../src/shared/contexts/loading/LoadingProvider'
import { Dataset as DatasetModel } from '../../../../src/dataset/domain/models/Dataset'
import { DatasetProvider } from '../../../../src/sections/dataset/DatasetProvider'
import { MetadataBlockInfoMother } from '../../metadata-block-info/domain/models/MetadataBlockInfoMother'
import { EditDatasetMetadata } from '../../../../src/sections/edit-dataset-metadata/EditDatasetMetadata'
import { MetadataBlockInfoRepository } from '../../../../src/metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { WithRepositories } from '@tests/component/WithRepositories'

const LocationDisplay = () => {
  const location = useLocation()
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>
}

const datasetRepository: DatasetRepository = {} as DatasetRepository
const metadataBlockInfoRepository: MetadataBlockInfoRepository = {} as MetadataBlockInfoRepository

const dataset = DatasetMother.createRealistic()
const metadataBlocksInfoOnEditMode =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateFalse()
const metadataBlocksInfoOnCreateMode =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue()

describe('EditDatasetMetadata', () => {
  const mountWithDataset = (
    component: ReactNode,
    dataset: DatasetModel | undefined,
    initialEntries?: string[]
  ) => {
    const searchParams = { persistentId: 'some-persistent-id' }

    datasetRepository.getByPersistentId = cy.stub().resolves(dataset)
    metadataBlockInfoRepository.getByCollectionId = cy.stub().resolves(metadataBlocksInfoOnEditMode)
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .resolves(metadataBlocksInfoOnCreateMode)
    datasetRepository.updateMetadata = cy.stub().resolves(undefined)
    datasetRepository.getDatasetVersionsSummaries = cy
      .stub()
      .resolves({ summaries: [], totalCount: 0 })

    cy.customMount(
      <LoadingProvider>
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetProvider repository={datasetRepository} searchParams={searchParams}>
            {component}
          </DatasetProvider>
        </WithRepositories>
      </LoadingProvider>,
      initialEntries
    )
  }

  it('renders the correct breadcrumbs', () => {
    mountWithDataset(
      <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />,
      dataset
    )

    cy.findByRole('link', { name: 'Root' }).should('exist')

    cy.findByRole('link', { name: 'Root' })
      .closest('.breadcrumb')
      .within(() => {
        cy.findByRole('link', { name: 'Dataset Title' }).should('exist')
        cy.findByText('Edit Dataset Metadata').should('exist')
      })
  })

  it('renders skeleton while loading', () => {
    mountWithDataset(
      <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />,
      dataset
    )

    cy.findByTestId('edit-dataset-metadata-skeleton').should('exist')
  })

  it('renders the not found page when dataset is not founded', () => {
    const emptyDataset = DatasetMother.createEmpty()

    mountWithDataset(
      <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />,
      emptyDataset
    )

    cy.findByTestId('not-found-page').should('exist')
  })

  it('renders the Host Collection', () => {
    mountWithDataset(
      <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />,
      dataset
    )

    cy.findByTestId('edit-dataset-metadata-skeleton').should('not.exist')
    cy.findByText(/^Host Collection/i).should('exist')
    cy.findByDisplayValue('Root').should('exist').should('have.attr', 'readonly', 'readonly')
  })

  it('renders the Dataset Type', () => {
    mountWithDataset(
      <EditDatasetMetadata
        datasetRepository={datasetRepository}
        metadataBlockInfoRepository={metadataBlockInfoRepository}
      />,
      dataset
    )

    cy.findByTestId('edit-dataset-metadata-skeleton').should('not.exist')
    cy.findByText(/^Dataset Type/i).should('exist')
    cy.findByDisplayValue('dataset').should('exist').should('have.attr', 'readonly', 'readonly')
  })

  it('navigates back to the dataset page when clicking Cancel button', () => {
    mountWithDataset(
      <>
        <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />
        <LocationDisplay />
      </>,
      dataset,
      [
        `/datasets/edit-metadata?persistentId=${encodeURIComponent(
          dataset.persistentId
        )}&version=1.0`
      ]
    )

    cy.findAllByRole('button', { name: 'Cancel' }).first().click()

    cy.findByTestId('location-display').should(
      'have.text',
      `/datasets?persistentId=${encodeURIComponent(dataset.persistentId)}&version=1.0`
    )
  })

  it('sets document.title to the dataset version title and immediate parent subcollection', () => {
    const root = UpwardHierarchyNodeMother.createCollection({ name: 'Demo Dataverse' })
    const subCollection = UpwardHierarchyNodeMother.createSubCollection({
      name: 'Research Data',
      parent: root
    })
    const subCollectionDataset = DatasetMother.createRealistic({
      version: DatasetVersionMother.createRealistic({ title: 'Replication Data' }),
      hierarchy: UpwardHierarchyNodeMother.createDataset({
        name: 'Replication Data',
        parent: subCollection
      })
    })

    mountWithDataset(
      <EditDatasetMetadata metadataBlockInfoRepository={metadataBlockInfoRepository} />,
      subCollectionDataset
    )

    cy.document().its('title').should('eq', 'Replication Data - Research Data')
  })
})
