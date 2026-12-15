import { DatasetRepository } from '../../../../src/dataset/domain/repositories/DatasetRepository'
import { Dataset } from '../../../../src/sections/dataset/Dataset'
import { TabsSkeleton } from '../../../../src/sections/dataset/DatasetSkeleton'
import { DatasetMother, DatasetPermissionsMother } from '../../dataset/domain/models/DatasetMother'
import { LoadingProvider } from '../../../../src/shared/contexts/loading/LoadingProvider'
import {
  ANONYMIZED_FIELD_VALUE,
  MetadataBlockName
} from '../../../../src/dataset/domain/models/Dataset'
import { AnonymizedContext } from '../../../../src/sections/dataset/anonymized/AnonymizedContext'
import { FileRepository } from '../../../../src/files/domain/repositories/FileRepository'
import { Dataset as DatasetModel } from '../../../../src/dataset/domain/models/Dataset'
import { ReactNode } from 'react'
import { DatasetProvider } from '../../../../src/sections/dataset/DatasetProvider'
import { FilePreviewMother } from '../../files/domain/models/FilePreviewMother'
import { FilesWithCount } from '../../../../src/files/domain/models/FilesWithCount'
import { FilesCountInfoMother } from '../../files/domain/models/FilesCountInfoMother'
import { FileType } from '../../../../src/files/domain/models/FileMetadata'
import { FileAccessOption, FileTag } from '../../../../src/files/domain/models/FileCriteria'
import { AlertProvider } from '../../../../src/sections/alerts/AlertProvider'
import { MetadataBlockInfoRepository } from '../../../../src/metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { MetadataBlockInfoMother } from '../../metadata-block-info/domain/models/MetadataBlockInfoMother'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import {
  DatasetVersionSummaryInfo,
  DatasetVersionSummaryStringValues
} from '@/dataset/domain/models/DatasetVersionSummaryInfo'
import { ContactRepository } from '@/contact/domain/repositories/ContactRepository'
import { DataverseInfoRepository } from '@/info/domain/repositories/DataverseInfoRepository'
import { DatasetMetadataExportFormatsMother } from '@tests/component/info/domain/models/DatasetMetadataExportFormatsMother'
import { WithRepositories } from '@tests/component/WithRepositories'
import { DatasetReview } from '@/dataset/domain/models/DatasetReview'
import { useLocation } from 'react-router-dom'
import { TermsOfUseMother } from '@tests/component/dataset/domain/models/TermsOfUseMother'
import { DatasetVersionMother } from '@tests/component/dataset/domain/models/DatasetMother'
import { DatasetContext } from '@/sections/dataset/DatasetContext'
import { Alert, AlertMessageKey } from '@/alert/domain/models/Alert'
import {
  DatasetNonNumericVersion,
  DatasetPublishingStatus,
  DatasetVersionNumber
} from '@/dataset/domain/models/Dataset'
import { Link, useSearchParams } from 'react-router-dom'
import { RootCollectionProvider } from '@/shared/contexts/root-collection/RootCollectionProvider'
import { resetDefaultInstallationName } from '@/shared/hooks/useDocumentTitle'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import { UpwardHierarchyNodeMother } from '@tests/component/shared/hierarchy/domain/models/UpwardHierarchyNodeMother'

const setAnonymizedView = () => {}
const fileRepository: FileRepository = {} as FileRepository
const datasetRepository: DatasetRepository = {} as DatasetRepository
const metadataBlockInfoRepository: MetadataBlockInfoRepository = {} as MetadataBlockInfoRepository
const collectionRepository: CollectionRepository = {} as CollectionRepository
const contactRepository = {} as ContactRepository
const dataverseInfoRepository: DataverseInfoRepository = {} as DataverseInfoRepository

const TOTAL_FILES_COUNT = 200
const allFiles = FilePreviewMother.createMany(TOTAL_FILES_COUNT)
const first10Files = allFiles.slice(0, 10)

const testFiles: FilesWithCount = {
  files: first10Files,
  totalFilesCount: TOTAL_FILES_COUNT
}

const testDataset = DatasetMother.create({
  metadataBlocks: [
    {
      name: MetadataBlockName.CITATION,
      fields: {
        title: 'Some Title',
        subject: ['subject-one', 'subject-two'],
        author: [
          {
            authorName: 'Foo',
            authorAffiliation: 'Bar'
          },
          {
            authorName: 'Another Foo',
            authorAffiliation: 'Another Bar'
          }
        ],
        datasetContact: [
          {
            datasetContactName: 'John Doe',
            datasetContactEmail: 'john@doe.com',
            datasetContactAffiliation: 'Doe Inc.'
          }
        ],
        dsDescription: [
          {
            dsDescriptionValue: 'Description of the dataset'
          }
        ],
        producer: [
          {
            producerName: 'Foo',
            producerAffiliation: 'XYZ',
            producerURL: 'http://foo.com',
            producerLogoURL:
              'https://beta.dataverse.org/resources/images/dataverse_project_logo.svg'
          }
        ]
      }
    },
    {
      name: MetadataBlockName.GEOSPATIAL,
      fields: {
        geographicCoverage: [
          {
            country: 'Country Name',
            city: 'City Name'
          }
        ]
      }
    }
  ],
  permissions: DatasetPermissionsMother.createWithAllAllowed()
})

const testFilesCountInfo = FilesCountInfoMother.create({
  total: 200,
  perFileType: [
    {
      type: new FileType('text/plain'),
      count: 5
    },
    {
      type: new FileType('image/png'),
      count: 485
    }
  ],
  perAccess: [
    { access: FileAccessOption.PUBLIC, count: 222 },
    { access: FileAccessOption.RESTRICTED, count: 10 }
  ],
  perFileTag: [
    { tag: new FileTag('document'), count: 5 },
    { tag: new FileTag('code'), count: 10 }
  ]
})

const versionSummaryInfo: DatasetVersionSummaryInfo[] = [
  {
    id: 8,
    versionNumber: '2.0',
    summary: {
      files: {
        added: 3,
        removed: 1,
        replaced: 0,
        changedFileMetaData: 0,
        changedVariableMetadata: 0
      },
      termsAccessChanged: false
    },
    contributors: 'Test ',
    publishedOn: '2025-03-11'
  },
  {
    id: 7,
    versionNumber: '1.0',
    summary: DatasetVersionSummaryStringValues.firstPublished,
    contributors: 'Test ',
    publishedOn: '2025-03-11'
  }
]

const testDatasetMetadataExportFormats = DatasetMetadataExportFormatsMother.create()
const termsTabLabelRegex = /^Terms(?: and Guestbook)?$/

function LocationDisplay() {
  const location = useLocation()
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>
}

describe('Dataset', () => {
  const mountWithDataset = (
    component: ReactNode,
    dataset: DatasetModel | undefined,
    anonymizedView = false,
    datasetReviews: DatasetReview[] = []
  ) => {
    const searchParams = anonymizedView
      ? { privateUrlToken: 'some-private-url-token' }
      : { persistentId: 'some-persistent-id', version: 'some-version' }
    datasetRepository.getByPersistentId = cy.stub().resolves(dataset)
    datasetRepository.getByPrivateUrlToken = cy.stub().resolves(dataset)
    datasetRepository.getLocks = cy.stub().resolves([])
    datasetRepository.getDatasetReviews = cy.stub().resolves(datasetReviews)
    contactRepository.sendFeedbacktoOwners = cy.stub().resolves([])
    fileRepository.getAllByDatasetPersistentIdWithCount = cy.stub().resolves(testFiles)
    fileRepository.getFilesCountInfoByDatasetPersistentId = cy.stub().resolves(testFilesCountInfo)
    fileRepository.getFilesTotalDownloadSizeByDatasetPersistentId = cy.stub().resolves(19900)
    dataverseInfoRepository.getAvailableDatasetMetadataExportFormats = cy
      .stub()
      .resolves(testDatasetMetadataExportFormats)

    const mockCitationMetadataBlockInfo = MetadataBlockInfoMother.create({
      name: MetadataBlockName.CITATION,
      displayName: 'Citation Metadata',
      fields: {
        title: {
          displayFormat: '',
          type: 'TEXT',
          title: 'Title',
          description: 'The main title of the Dataset'
        },
        subject: {
          displayFormat: ';',
          type: 'TEXT',
          title: 'Subject',
          description: 'The area of study relevant to the Dataset'
        },
        author: {
          displayFormat: '',
          type: 'NONE',
          title: 'Author',
          description: 'The entity, e.g. a person or organization, that created the Dataset'
        },
        authorName: {
          displayFormat: '#VALUE',
          type: 'TEXT',
          title: 'Name',
          description:
            "The name of the author, such as the person's name or the name of an organization"
        },
        authorAffiliation: {
          displayFormat: '(#VALUE)',
          type: 'TEXT',
          title: 'Affiliation',
          description:
            "The name of the entity affiliated with the author, e.g. an organization's name"
        },
        datasetContact: {
          displayFormat: '',
          type: 'NONE',
          title: 'Point of Contact',
          description:
            'The entity, e.g. a person or organization, that users of the Dataset can contact with questions'
        },
        datasetContactName: {
          displayFormat: '#VALUE',
          type: 'TEXT',
          title: 'Name',
          description:
            "The name of the point of contact, e.g. the person's name or the name of an organization"
        },
        datasetContactAffiliation: {
          displayFormat: '(#VALUE)',
          type: 'TEXT',
          title: 'Affiliation',
          description:
            "The name of the entity affiliated with the point of contact, e.g. an organization's name"
        },
        dsDescription: {
          displayFormat: '',
          type: 'NONE',
          title: 'Description',
          description: 'A summary describing the purpose, nature, and scope of the Dataset'
        },
        producer: {
          displayFormat: '',
          type: 'NONE',
          title: 'Producer',
          description:
            'The entity, such a person or organization, managing the finances or other administrative processes involved in the creation of the Dataset'
        },
        producerAffiliation: {
          displayFormat: '(#VALUE)',
          type: 'TEXT',
          title: 'Affiliation',
          description:
            "The name of the entity affiliated with the producer, e.g. an organization's name"
        },
        producerLogoURL: {
          displayFormat: '![#NAME](#VALUE)',
          type: 'URL',
          title: 'Logo URL',
          description: "The URL of the producer's logo"
        },
        producerName: {
          displayFormat: '#VALUE',
          type: 'TEXT',
          title: 'Name',
          description:
            "The name of the entity, e.g. the person's name or the name of an organization"
        },
        producerURL: {
          displayFormat: '[#VALUE](#VALUE)',
          type: 'URL',
          title: 'URL',
          description: "The URL of the producer's website"
        }
      }
    })

    const mockGeospatialMetadataBlockInfo = MetadataBlockInfoMother.create({
      name: MetadataBlockName.GEOSPATIAL,
      displayName: 'Geospatial Metadata',
      fields: {
        geographicCoverage: {
          displayFormat: '',
          type: 'TEXT',
          title: 'Geographic Coverage',
          description: 'Geographic coverage of the dataset'
        },
        country: {
          displayFormat: '#VALUE,',
          type: 'TEXT',
          title: 'Country',
          description: 'Country of the geographic coverage'
        },
        city: {
          displayFormat: '#VALUE,',
          type: 'TEXT',
          title: 'City',
          description: 'City of the geographic coverage'
        }
      }
    })

    metadataBlockInfoRepository.getByName = cy.stub().callsFake((name: string) => {
      if (name === MetadataBlockName.CITATION) {
        return Promise.resolve(mockCitationMetadataBlockInfo)
      }
      if (name === MetadataBlockName.GEOSPATIAL) {
        return Promise.resolve(mockGeospatialMetadataBlockInfo)
      }
      return Promise.resolve(undefined)
    })

    cy.customMount(
      <LoadingProvider>
        <AlertProvider>
          <WithRepositories
            collectionRepository={collectionRepository}
            datasetRepository={datasetRepository}
            fileRepository={fileRepository}>
            <AnonymizedContext.Provider
              value={{ anonymizedView: anonymizedView, setAnonymizedView }}>
              <DatasetProvider repository={datasetRepository} searchParams={searchParams}>
                {component}
              </DatasetProvider>
            </AnonymizedContext.Provider>
          </WithRepositories>
        </AlertProvider>
      </LoadingProvider>
    )
  }

  it('renders skeleton while loading', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByTestId('dataset-skeleton').should('exist')
    cy.findByText(testDataset.version.title).should('not.exist')
  })

  it('renders page not found when dataset is null', () => {
    const emptyDataset = DatasetMother.createEmpty()

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      emptyDataset
    )

    cy.findByTestId('not-found-page').should('exist')
  })

  it('renders the Not Authorized alert without breadcrumbs when the draft is not authorized', () => {
    cy.customMount(
      <LoadingProvider>
        <AlertProvider>
          <WithRepositories datasetRepository={datasetRepository}>
            <DatasetContext.Provider
              value={{
                dataset: undefined,
                isLoading: false,
                refreshDataset: () => {},
                isNotAuthorized: true
              }}>
              <Dataset
                metadataBlockInfoRepository={metadataBlockInfoRepository}
                contactRepository={contactRepository}
                dataverseInfoRepository={dataverseInfoRepository}
              />
            </DatasetContext.Provider>
          </WithRepositories>
        </AlertProvider>
      </LoadingProvider>
    )

    cy.findByTestId('not-authorized-container').within(() => {
      cy.findByRole('alert')
        .should('contain.text', 'Not Authorized')
        .and('contain.text', 'You are not authorized to view this page.')
    })
    cy.findByTestId('not-found-page').should('not.exist')
    cy.get('.breadcrumb').should('not.exist')
  })

  it('hides the dataset and shows standalone Not Authorized when a published fallback exists', () => {
    const publishedFallback = DatasetMother.create({
      version: DatasetVersionMother.create({
        number: new DatasetVersionNumber(1, 0),
        publishingStatus: DatasetPublishingStatus.RELEASED,
        latestVersionPublishingStatus: DatasetPublishingStatus.RELEASED
      }),
      requestedVersion: DatasetNonNumericVersion.DRAFT
    })
    publishedFallback.alerts.push(new Alert('danger', AlertMessageKey.NOT_AUTHORIZED))

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      publishedFallback
    )

    cy.findByText(/Version :draft was not found\. This is version 1\.0\./).should('not.exist')
    cy.findByTestId('not-authorized-container').should('exist')
    cy.findByText('Not Authorized').should('exist')
    cy.findByText(/You are not authorized to view this page./).should('exist')
    cy.findByRole('heading', { name: publishedFallback.version.title }).should('not.exist')
    cy.findByRole('tablist').should('not.exist')
    cy.get('.breadcrumb').should('not.exist')
  })

  it('renders In Progress alert when dataset publish is inProgress', () => {
    const dataset = DatasetMother.create()

    mountWithDataset(
      <Dataset
        publishInProgress={true}
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      dataset
    )

    cy.findByText('Publish in Progress').should('exist')
    cy.findAllByRole('tab', { name: 'Files' }).should('have.length', 1)
    cy.findAllByRole('tab', { name: 'Metadata' }).should('have.length', 1)
    cy.findAllByRole('tab', { name: 'Versions' }).should('have.length', 1)
  })

  it('redirects to the dataset page when publish completes', () => {
    const publishedDataset = DatasetMother.create({
      persistentId: 'doi:10.5072/FK2/PUBLISHDONE'
    })
    cy.clock()
    mountWithDataset(
      <>
        <Dataset
          publishInProgress={true}
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          contactRepository={contactRepository}
          dataverseInfoRepository={dataverseInfoRepository}
        />
        <LocationDisplay />
      </>,
      publishedDataset
    )

    cy.findByText('Publish in Progress').should('exist')
    cy.tick(2_000)
    cy.findByTestId('location-display').should(
      'have.text',
      '/datasets?persistentId=doi:10.5072/FK2/PUBLISHDONE'
    )
  })

  it('renders the breadcrumbs', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByText('Dataset Title').should('exist').should('have.class', 'active')
    cy.findByRole('link', { name: 'Root' }).should('exist')
  })

  it('renders the Dataset page title and labels', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')

    testDataset.version.labels.forEach((label) => {
      cy.findAllByText(label.value).should('exist')
    })
  })

  it('renders the Dataset Metadata tab', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')

    const metadataTab = cy.findByRole('tab', { name: 'Metadata' })
    metadataTab.should('exist')

    metadataTab.click()

    cy.findByText('Citation Metadata').should('exist')
  })

  it('renders the Dataset Terms tab', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')

    const termsTab = cy.findByRole('tab', { name: termsTabLabelRegex })
    termsTab.should('exist')

    termsTab.click()

    cy.findByText('Dataset Terms').should('exist')
    cy.findByTestId('dataset-guestbook-section').should('exist')
  })

  it('opens the terms tab from the custom terms summary link', () => {
    const customTermsDataset = DatasetMother.create({
      license: undefined,
      termsOfUse: TermsOfUseMother.create({
        customTerms: {
          termsOfUse: 'Custom terms summary text',
          confidentialityDeclaration: '',
          specialPermissions: '',
          restrictions: '',
          citationRequirements: '',
          depositorRequirements: '',
          conditions: '',
          disclaimer: ''
        }
      })
    })

    mountWithDataset(
      <>
        <Dataset
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          contactRepository={contactRepository}
          dataverseInfoRepository={dataverseInfoRepository}
        />
        <LocationDisplay />
      </>,
      customTermsDataset
    )

    cy.findByRole('button', { name: 'Custom Dataset Terms' }).click()
    cy.findByTestId('location-display').should('contain', '?tab=terms')
  })

  it('renders the read-only terms tab title when user cannot edit dataset', () => {
    const readOnlyDataset = DatasetMother.create({
      permissions: DatasetPermissionsMother.createWithUpdateDatasetNotAllowed()
    })

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      readOnlyDataset
    )

    cy.findByRole('tab', { name: 'Terms' }).should('exist')
    cy.findByRole('tab', { name: 'Terms and Guestbook' }).should('not.exist')
  })

  it('renders the Dataset Files tab', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')

    const filesTab = cy.findByRole('tab', { name: 'Files' })
    filesTab.should('exist')

    filesTab.click()
    cy.findByRole('columnheader', { name: '1 to 10 of 200 Files' }).should('exist')
  })

  it('should only render Versions tab if the dataset is in deaccessioned version, and user user has no edit permission', () => {
    const testDataset = DatasetMother.createDeaccessionedwithNoEditPermission()

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')
    cy.findByRole('tab', { name: 'Files' }).should('not.exist')
    cy.findByRole('tab', { name: 'Terms' }).should('not.exist')
    cy.findByRole('tab', { name: 'Metadata' }).should('not.exist')
    cy.findByRole('tab', { name: 'Versions' }).should('exist')
  })

  it('should not render DatasetMetrics if the dataset is deaccessioned and user has no edit permission', () => {
    const testDataset = DatasetMother.createDeaccessionedwithNoEditPermission()

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByTestId('dataset-metrics').should('not.exist')
  })

  it('renders dataset reviews under the right-side metrics', () => {
    const datasetReview: DatasetReview = {
      id: 23,
      title: 'Review of Some Title',
      authors: ['Reviewer One'],
      persistentId: 'doi:10.5072/FK2/REVIEW1',
      persistentIdUrl: 'https://doi.org/10.5072/FK2/REVIEW1',
      citation: 'Review citation',
      citationHtml: 'Review citation',
      datePublished: '2026-02-03',
      description: 'A review dataset',
      rubricMetadataBlocks: []
    }
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset,
      false,
      [datasetReview]
    )

    cy.findByText('Dataset Reviews').should('exist')
    cy.findByRole('link', { name: datasetReview.title })
      .should('have.attr', 'href')
      .and('include', '/datasets?persistentId=doi%3A10.5072%2FFK2%2FREVIEW1')
    cy.wrap(datasetRepository.getDatasetReviews).should(
      'have.been.calledWith',
      testDataset.persistentId
    )
  })

  it('renders the dataset tabs skeleton', () => {
    cy.customMount(<TabsSkeleton />)

    cy.findByRole('tab', { name: 'Files' }).should('exist')
    cy.findByRole('tab', { name: 'Metadata' }).should('exist')
    cy.findByRole('tab', { name: 'Terms' }).should('exist')
    cy.findByRole('tab', { name: 'Versions' }).should('exist')
  })

  it('should render all tabs if the dataset is in deaccessioned version, and user has edit permission', () => {
    const testDataset = DatasetMother.createDeaccessionedwithEditPermission()

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')
    cy.findByRole('tab', { name: 'Files' }).should('exist')
    cy.findByRole('tab', { name: 'Terms and Guestbook' }).should('exist')
    cy.findByRole('tab', { name: 'Metadata' }).should('exist')
    cy.findByRole('tab', { name: 'Versions' }).should('exist')
  })

  it('renders the Dataset in anonymized view', () => {
    const testDatasetAnonymized = DatasetMother.createAnonymized()

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDatasetAnonymized
    )

    cy.findByRole('tab', { name: 'Metadata' }).click()

    cy.findAllByText(ANONYMIZED_FIELD_VALUE).should('exist')
  })

  it('renders the Dataset Action Buttons', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByRole('group', { name: 'Dataset Action Buttons' }).should('exist')
  })

  it('renders the Dataset Files list table with infinite scrolling enabled', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        filesTabInfiniteScrollEnabled={true}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByRole('table').should('exist')
    cy.findByRole('columnheader', { name: /Files/ }).should('exist')
    cy.findByText('10 of 200 Files displayed').should('exist')
  })

  it('shows the toast when the information was sent to contact successfully', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByRole('button', { name: /Contact Owner/i })
      .should('exist')
      .click()
    cy.findByTestId('captchaNumbers')
      .invoke('text')
      .then((text) => {
        const matches = text.match(/(\d+)\s*\+\s*(\d+)\s*=/)
        if (matches) {
          const num1 = parseInt(matches[1], 10)
          const num2 = parseInt(matches[2], 10)
          const answer = num1 + num2
          cy.findByTestId('fromEmail').type('email@dataverse.com')
          cy.findByTestId('subject').type('subject')
          cy.findByTestId('body').type('message')
          cy.findByTestId('captchaInput').type(answer.toString())
          cy.findByText('Submit').click()
        }
      })
    cy.findByTestId('dialog').should('not.exist')
    cy.findByText(/Message sent./).should('exist')
  })

  it('does not show the tooltip for contact owner button', () => {
    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findByRole('button', { name: /Contact Owner/i })
      .should('exist')
      .trigger('mouseover')

    cy.findByRole('tooltip').should('not.exist')
  })

  it('renders the Dataset Version tab', () => {
    datasetRepository.getDatasetVersionsSummaries = cy
      .stub()
      .resolves({ summaries: versionSummaryInfo, totalCount: versionSummaryInfo.length })

    mountWithDataset(
      <Dataset
        metadataBlockInfoRepository={metadataBlockInfoRepository}
        contactRepository={contactRepository}
        dataverseInfoRepository={dataverseInfoRepository}
      />,
      testDataset
    )

    cy.findAllByText(testDataset.version.title).should('exist')
    const versionsTab = cy.findByRole('tab', { name: 'Versions' })
    versionsTab.should('exist').click()
    cy.findByText('Dataset Version').should('exist')
    cy.findByText('Summary').should('exist')
    // cy.findByText('Version Note').should('exist')
    cy.findByText('Contributors').should('exist')
    cy.findByText('Published On').should('exist')
  })

  it('renders the dataset tabs skeleton', () => {
    cy.customMount(<TabsSkeleton />)

    cy.findByRole('tab', { name: 'Files' }).should('exist')
    cy.findByRole('tab', { name: 'Metadata' }).should('exist')
    cy.findByRole('tab', { name: 'Terms' }).should('exist')
    cy.findByRole('tab', { name: 'Versions' }).should('exist')
  })

  it('sets document.title to dataset version title and immediate subcollection and hands title to 404 on same-route transition without persistentId', () => {
    resetDefaultInstallationName()
    const root = UpwardHierarchyNodeMother.createCollection({ name: 'Demo Dataverse' })
    const subCollection = UpwardHierarchyNodeMother.createSubCollection({
      name: 'Research Data',
      parent: root
    })
    const subCollectionDataset = DatasetMother.create({
      persistentId: 'doi:10.5072/FK2/SUB123',
      version: DatasetVersionMother.create({ title: 'Replication Data' }),
      hierarchy: UpwardHierarchyNodeMother.createDataset({
        name: 'Replication Data',
        parent: subCollection
      })
    })

    collectionRepository.getById = cy
      .stub()
      .resolves(CollectionMother.create({ name: 'Demo Dataverse' }))
    datasetRepository.getByPersistentId = cy.stub().resolves(subCollectionDataset)
    datasetRepository.getDatasetVersionsSummaries = cy
      .stub()
      .resolves({ summaries: [], totalCount: 0 })
    fileRepository.getAllByDatasetPersistentIdWithCount = cy.stub().resolves(testFiles)
    fileRepository.getFilesCountInfoByDatasetPersistentId = cy
      .stub()
      .resolves(FilesCountInfoMother.create())
    fileRepository.getFilesTotalDownloadSizeByDatasetPersistentId = cy.stub().resolves(0)
    metadataBlockInfoRepository.getByCollectionId = cy.stub().resolves([])
    dataverseInfoRepository.getMaxEmbargoDurationInMonths = cy.stub().resolves(12)

    const DatasetRouteHarness = () => {
      const [params] = useSearchParams()
      const persistentId = params.get('persistentId') ?? undefined
      return (
        <>
          <Link to="/datasets">Clear PID</Link>
          <DatasetProvider repository={datasetRepository} searchParams={{ persistentId }}>
            <Dataset
              metadataBlockInfoRepository={metadataBlockInfoRepository}
              contactRepository={contactRepository}
              dataverseInfoRepository={dataverseInfoRepository}
            />
          </DatasetProvider>
        </>
      )
    }

    cy.customMount(
      <WithRepositories
        datasetRepository={datasetRepository}
        fileRepository={fileRepository}
        collectionRepository={collectionRepository}>
        <RootCollectionProvider collectionRepository={collectionRepository}>
          <LoadingProvider>
            <AlertProvider>
              <AnonymizedContext.Provider value={{ anonymizedView: false, setAnonymizedView }}>
                <DatasetRouteHarness />
              </AnonymizedContext.Provider>
            </AlertProvider>
          </LoadingProvider>
        </RootCollectionProvider>
      </WithRepositories>,
      ['/datasets?persistentId=doi%3A10.5072%2FFK2%2FSUB123']
    )

    cy.document().its('title').should('eq', 'Replication Data - Research Data')

    cy.findByRole('link', { name: 'Clear PID' }).click()

    cy.findByTestId('not-found-page').should('exist')
    cy.document().its('title').should('eq', '404 Not Found - Demo Dataverse')
  })
})
