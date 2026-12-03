import { useLocation } from 'react-router-dom'
import { DateHelper } from '@/shared/helpers/DateHelper'
import { MetadataBlockName } from '@/dataset/domain/models/Dataset'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { TypeMetadataFieldOptions } from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { MetadataBlockInfoRepository } from '@/metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { DatasetMetadataForm } from '@/sections/shared/form/DatasetMetadataForm'
import { UserRepository } from '@/users/domain/repositories/UserRepository'
import { DatasetMother } from '../../../dataset/domain/models/DatasetMother'
import { MetadataBlockInfoMother } from '../../../metadata-block-info/domain/models/MetadataBlockInfoMother'
import { UserMother } from '../../../users/domain/models/UserMother'
import { TemplateMother } from '@tests/component/sections/templates/TemplateMother'
import { needsUpdateStore } from '@/notifications/domain/hooks/needsUpdateStore'
import { WithRepositories } from '@tests/component/WithRepositories'

const LocationDisplay = () => {
  const location = useLocation()
  return <div data-testid="location-display">{`${location.pathname}${location.search}`}</div>
}

const datasetRepository: DatasetRepository = {} as DatasetRepository
const metadataBlockInfoRepository: MetadataBlockInfoRepository = {} as MetadataBlockInfoRepository
const userRepository: UserRepository = {} as UserRepository

const dataset = DatasetMother.createRealistic()
const datasetWithAstroBlock = DatasetMother.createRealistic({
  metadataBlocks: [
    ...dataset.metadataBlocks,
    {
      name: MetadataBlockName.ASTROPHYSICS,
      fields: {
        'coverage.ObjectDensity': '23.35',
        'coverage.ObjectCount': '50'
      }
    }
  ]
})

const metadataBlocksInfoOnCreateMode =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue()

const metadataBlocksInfoOnCreateModeWithAstroBlock =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue({
    id: 4,
    name: 'astrophysics',
    displayName: 'Astronomy and Astrophysics Metadata',
    displayOnCreate: false,
    metadataFields: {
      'coverage.ObjectDensity': {
        name: 'coverage.ObjectDensity',
        displayName: 'Object Density',
        title: 'Object Density',
        type: 'FLOAT',
        watermark: 'Enter a floating-point number.',
        description:
          'The (typical) density of objects, catalog entries, telescope pointings, etc., on the sky, in number per square degree.',
        multiple: false,
        isControlledVocabulary: false,
        displayFormat: '',
        isRequired: true,
        displayOrder: 17,
        typeClass: 'primitive',
        displayOnCreate: false,
        isAdvancedSearchFieldType: false
      },
      'coverage.ObjectCount': {
        name: 'coverage.ObjectCount',
        displayName: 'Object Count',
        title: 'Object Count',
        type: 'INT',
        watermark: 'Enter an integer.',
        description: 'The total number of objects, catalog entries, etc., in the data object.',
        multiple: false,
        isControlledVocabulary: false,
        displayFormat: '',
        isRequired: true,
        displayOrder: 18,
        typeClass: 'primitive',
        displayOnCreate: false,
        isAdvancedSearchFieldType: false
      },
      someDate: {
        name: 'someDate',
        displayName: 'Some Date in either of the formats',
        title: 'Some Date',
        type: 'DATE',
        typeClass: 'primitive',
        watermark: 'YYYY or YYYY-MM or YYYY-MM-DD',
        description: 'Some description',
        multiple: false,
        isControlledVocabulary: false,
        displayFormat: '',
        isRequired: false,
        displayOnCreate: true,
        displayOrder: 3,
        isAdvancedSearchFieldType: false
      }
    }
  })

const metadataBlocksInfoOnCreateModeWithComposedNotMultipleField =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue({
    id: 4,
    name: 'astrophysics',
    displayName: 'Astronomy and Astrophysics Metadata',
    displayOnCreate: false,
    metadataFields: {
      producer: {
        name: 'producer',
        displayName: 'Producer',
        title: 'Producer',
        type: 'NONE',
        watermark: '',
        description:
          'The entity, such a person or organization, managing the finances or other administrative processes involved in the creation of the Dataset',
        multiple: false,
        isControlledVocabulary: false,
        displayFormat: '',
        isRequired: false,
        displayOrder: 36,
        typeClass: 'compound',
        displayOnCreate: false,
        isAdvancedSearchFieldType: false,
        childMetadataFields: {
          producerName: {
            name: 'producerName',
            displayName: 'Producer Name',
            title: 'Name',
            type: 'TEXT',
            watermark: '1) FamilyName, GivenName or 2) Organization',
            description:
              "The name of the entity, e.g. the person's name or the name of an organization",
            multiple: false,
            isControlledVocabulary: false,
            displayFormat: '#VALUE',
            isRequired: true,
            displayOrder: 37,
            typeClass: 'primitive',
            displayOnCreate: false,
            isAdvancedSearchFieldType: false
          },
          producerAffiliation: {
            name: 'producerAffiliation',
            displayName: 'Producer Affiliation',
            title: 'Affiliation',
            type: 'TEXT',
            watermark: 'Organization XYZ',
            description:
              "The name of the entity affiliated with the producer, e.g. an organization's name",
            multiple: false,
            isControlledVocabulary: false,
            displayFormat: '(#VALUE)',
            isRequired: false,
            displayOrder: 38,
            typeClass: 'primitive',
            displayOnCreate: false,
            isAdvancedSearchFieldType: false
          }
        }
      }
    }
  })

const metadataBlocksInfoOnEditMode =
  MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateFalse()
const wrongCollectionMetadataBlocksInfo =
  MetadataBlockInfoMother.wrongCollectionMetadataBlocksInfo()
const testUser = UserMother.create()

const fillRequiredFieldsOnCreate = () => {
  cy.findByLabelText(/^Title/i).type('Test Dataset Title')

  cy.findByText('Author')
    .closest('.row')
    .within(() => {
      cy.findByLabelText(/^Name/i).type('Test author name')
    })

  cy.findByText('Point of Contact')
    .closest('.row')
    .within(() => {
      cy.findByLabelText(/^E-mail/i).type('test@test.com')
    })

  cy.findByText('Description')
    .closest('.row')
    .within(() => {
      cy.findByLabelText(/^Text/i).type('Test description text')
    })

  cy.findByText('Subject')
    .closest('.row')
    .within(() => {
      cy.findByLabelText('Toggle options menu').click()

      cy.findByText('Subject1').should('exist')
      cy.findByLabelText('Subject1').click()
    })

  cy.findByText('Geographic Coverage')
    .should('exist')
    .closest('.row')
    .within(() => {
      // This is a Select Advanced single, it is shown as a Select with more than 10 options
      cy.findByLabelText(/Country \/ Nation/)
        .should('exist')
        .click({ force: true })
      cy.findByLabelText(/Country \/ Nation/)
        .closest('.dropdown')
        .within(() => {
          cy.findByText('Argentina').click({ force: true })
        })
    })
}

describe('DatasetMetadataForm', () => {
  beforeEach(() => {
    datasetRepository.getByPersistentId = cy.stub().resolves(dataset)
    datasetRepository.create = cy.stub().resolves({ persistentId: 'persistentId' })
    datasetRepository.updateMetadata = cy.stub().resolves(undefined)
    metadataBlockInfoRepository.getByCollectionId = cy.stub().resolves(metadataBlocksInfoOnEditMode)
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .resolves(metadataBlocksInfoOnCreateMode)

    userRepository.getAuthenticated = cy.stub().resolves(testUser)
  })

  it('renders the form in create mode', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    cy.findByTestId('metadata-form').should('exist')
  })

  it('renders the form in edit mode', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="edit"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          datasetPersistentID={dataset.persistentId}
          datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
          datasetLastUpdateTime={dataset.version.lastUpdateTime}
        />
      </WithRepositories>
    )

    cy.findByTestId('metadata-form').should('exist')
  })

  it('renders the correct metadata block form sections', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )
    // On create mode a block is named above its required fields and again as the folded section
    // of its optional fields, so a block name can appear more than once
    cy.findAllByText(/Citation Metadata/i).should('exist')
    cy.findAllByText(/Geospatial Metadata/i).should('exist')
    cy.findByText(/Social Sciences and Humanities Metadata/i).should('not.exist')
    cy.findByText(/Astronomy and Astrophysics Metadata/i).should('not.exist')
    cy.findByText(/Life Sciences Metadata/i).should('not.exist')
    cy.findByText(/Journal Metadata/i).should('not.exist')
  })

  describe('renders the Citation and Geospatial Metadata Form Fields correctly on create mode', () => {
    beforeEach(() => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )
    })
    it('renders the correct form fields from Citation Metadata Block', () => {
      // The required fields of the block come first, in the "Still needed" section, under the block name
      cy.findByTestId('still-needed-section').within(() => {
        cy.findByText(/Citation Metadata/i).should('exist')

        cy.findByText('Title').should('exist')
        cy.findByLabelText(/^Title/i)
          .should('exist')
          .should('have.attr', 'aria-required', 'true')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

        // Composed field
        cy.findByText('Author')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Name/)
              .should('exist')
              .should('have.attr', 'aria-required', 'true')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(/Affiliation/)
              .should('exist')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Identifier Type', { exact: true })
              .should('exist')
              .should('have.prop', 'tagName', 'SELECT')
              .children('option')
              .should('have.length', 9)

            cy.findByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Author`).should('exist')
            cy.findByLabelText(`Remove Author`).should('not.exist')
          })

        // Composed field
        cy.findByText('Point of Contact')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Name/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(/Affiliation/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(/E-mail/)
              .should('exist')
              .should('have.attr', 'aria-required', 'true')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Email)

            cy.findByLabelText(`Add Point of Contact`).should('exist')
            cy.findByLabelText(`Remove Point of Contact`).should('not.exist')
          })

        // Composed field
        cy.findByText('Description')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Text/)
              .should('exist')
              .should('have.attr', 'aria-required', 'true')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText(/Date/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findByLabelText(`Add Description`).should('exist')
            cy.findByLabelText(`Remove Description`).should('not.exist')
          })

        cy.findByText('Subject')
          .should('exist')
          .within(() => {
            cy.get('[aria-label="Required input symbol"]').should('exist')
          })

        cy.findByLabelText(/Subject/).should('exist')
        cy.findByLabelText(/Subject/).click()
        cy.findByText('Subject1').should('exist')
        cy.findByText('Subject2').should('exist')
        cy.findByText('Subject3').should('exist')
        cy.findByText('Subject4').should('exist')
      })

      // The optional fields of the block are folded away, still grouped under the block name
      cy.findByTestId('optional-fields-section').within(() => {
        // Open the optional fields and wait for them to open
        cy.get('.accordion-button').first().click()
        cy.wait(300)

        cy.findByText(/Citation Metadata/i).should('exist')

        // Composed field
        cy.findByText('Keyword')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Term', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Term URI', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText('Controlled Vocabulary Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Controlled Vocabulary URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText(`Add Keyword`).should('exist')
            cy.findByLabelText(`Remove Keyword`).should('not.exist')
          })

        // Composed field
        cy.findByText('Related Publication')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Citation', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.get('[id="citation.publication.0.publicationIDType"]').as(
              'identifierTypeInputButton'
            )
            cy.get('@identifierTypeInputButton').should('exist')

            cy.findByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText(`Add Related Publication`).should('exist')
            cy.findByLabelText(`Remove Related Publication`).should('not.exist')
          })

        cy.findByText('Notes').should('exist')
        cy.findByLabelText(/Notes/)
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)
        cy.findByLabelText(/Notes/).should('have.prop', 'tagName', 'TEXTAREA')
      })
    })

    it('renders the correct form fields from Geospatial Metadata Block', () => {
      // Geographic Coverage is required, so it is pulled into the "Still needed" section under the block name
      cy.findByTestId('still-needed-section').within(() => {
        cy.findByText(/Geospatial Metadata/i).should('exist')

        // Composed field
        cy.findByText('Geographic Coverage')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Country \/ Nation/)
              .should('exist')
              .closest('.dropdown')
              .within(() => {
                cy.findByLabelText('Toggle options menu').click()
                cy.findAllByRole('option').should('have.length', 250)
              })

            cy.findByLabelText(/State \/ Province/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('City')
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Other')
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Geographic Coverage`).should('not.exist')
          })
      })

      // Geographic Unit is optional, so it stays in the folded section of its block
      cy.findByTestId('optional-fields-section').within(() => {
        // Open the optional fields, then the block, and wait for them to open
        cy.get('.accordion-button').first().click()
        cy.wait(300)
        cy.findByText(/Geospatial Metadata/i).click()
        cy.wait(300)

        cy.findByLabelText('Geographic Unit')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)
      })
    })
    it('renders Save Dataset and Cancel buttons once', () => {
      cy.findByRole('button', { name: 'Save Dataset' }).should('exist').should('have.length', 1)

      cy.findByRole('button', { name: 'Cancel' }).should('exist').should('have.length', 1)
    })
  })

  describe('renders the Citation and Geospatial Metadata Form Fields correctly on edit mode', () => {
    beforeEach(() => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )
    })

    it('renders the correct form fields from Citation Metadata Block', () => {
      // 1st Accordion with Citation Metadata
      cy.get('.accordion > :nth-child(1)').within(() => {
        cy.findByText(/Citation Metadata/i).should('exist')

        cy.findByText('Title').should('exist')
        cy.findByLabelText(/^Title/i)
          .should('exist')
          .should('have.attr', 'aria-required', 'true')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

        cy.findByText('Subtitle').should('exist')
        cy.findByLabelText(/^Subtitle/i)
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

        // Primitive multiple
        cy.findByText('Alternative Title')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Alternative Title/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Alternative Title`).should('exist')
          })

        cy.findByText('Alternative URL').should('exist')
        cy.findByLabelText(/^Alternative URL/i)
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

        // Composed field
        cy.findByText('Other Identifier')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Agency/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Other Identifier`).should('exist')
            cy.findByLabelText(`Remove Other Identifier`).should('not.exist')
          })

        // Composed field
        cy.findByText('Author')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findAllByLabelText(/Name/)
              .should('exist')
              .should('have.length', 2)
              .should('have.attr', 'aria-required', 'true')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText(/Name/).each(
              (_$input, _$index, $inputList: HTMLInputElement[]) => {
                const inputValues = Array.from($inputList).map((input) => input.value)
                const expectedInputValues = ['Admin, Dataverse', 'Owner, Dataverse']
                expect(inputValues).to.deep.equal(expectedInputValues)
              }
            )

            cy.findAllByLabelText(/Affiliation/)
              .should('exist')
              .should('have.length', 2)
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText(/Affiliation/).each(
              (_$input, _$index, $inputList: HTMLInputElement[]) => {
                const inputValues = Array.from($inputList).map((input) => input.value)
                const expectedInputValues = ['Dataverse.org', 'Dataverse.org']
                expect(inputValues).to.deep.equal(expectedInputValues)
              }
            )

            cy.findAllByLabelText('Identifier Type', { exact: true })
              .should('exist')
              .should('have.length', 2)
              .should('have.attr', 'aria-required', 'false')
              .should('have.prop', 'tagName', 'SELECT')
              .children('option')
              .should('have.length', 18) // 9 options each select

            cy.findAllByLabelText('Identifier Type', { exact: true }).each(
              (_$input, _$index, $inputList: HTMLSelectElement[]) => {
                const inputValues = Array.from($inputList).map((input) => input.value)
                const expectedInputValues = ['ORCID', 'ORCID']
                expect(inputValues).to.deep.equal(expectedInputValues)
              }
            )

            cy.findAllByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.length', 2)
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText('Identifier', { exact: true }).each(
              (_$input, _$index, $inputList: HTMLInputElement[]) => {
                const inputValues = Array.from($inputList).map((input) => input.value)
                const expectedInputValues = ['0000-0002-1825-1097', '0000-0032-1825-0098']
                expect(inputValues).to.deep.equal(expectedInputValues)
              }
            )

            // As we have to groups of Author fields, we should have 2 Add Author buttons and 1 Remove Author button
            cy.findAllByLabelText(`Add Author`).should('have.length', 2)
            cy.findByLabelText(`Remove Author`).should('exist')
          })

        // Composed field
        cy.findByText('Point of Contact')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Name/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', 'Admin, Dataverse')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(/Affiliation/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(/E-mail/)
              .should('exist')
              .should('have.attr', 'aria-required', 'true')
              .should('have.value', 'admin@dataverse.org')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Email)

            cy.findByLabelText(`Add Point of Contact`).should('exist')
            cy.findByLabelText(`Remove Point of Contact`).should('not.exist')
          })

        // Composed field
        cy.findByText('Description')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/Text/)
              .should('exist')
              .should('have.attr', 'aria-required', 'true')
              .should(
                'have.value',
                'This text is *italic* and this is **bold**. Here is an image ![Alt text](https://picsum.photos/id/10/20/20) '
              )
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText(/Date/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findByLabelText(`Add Description`).should('exist')
            cy.findByLabelText(`Remove Description`).should('not.exist')
          })

        // Subject - Select multiple field
        cy.findByText('Subject', { exact: true })
          .should('exist')
          .within(() => {
            cy.get('[aria-label="Required input symbol"]').should('exist')
          })

        cy.get('[id="citation.subject"]').as('subjectFieldInputButton')
        cy.get('@subjectFieldInputButton').should('exist')
        cy.get('@subjectFieldInputButton').click()
        cy.findAllByRole('checkbox', { name: 'Subject1' })
          .should('be.checked')
          .should('have.value', 'Subject1')
        cy.findAllByRole('checkbox', { name: 'Subject2' })
          .should('be.checked')
          .should('have.value', 'Subject2')
        cy.findAllByRole('checkbox', { name: 'Subject3' })
          .should('not.be.checked')
          .should('have.value', 'Subject3')
        cy.findAllByRole('checkbox', { name: 'Subject4' })
          .should('not.be.checked')
          .should('have.value', 'Subject4')

        // End Subject - Select multiple field

        // Composed field
        cy.findByText('Keyword')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Term', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Term URI', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText('Controlled Vocabulary Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Controlled Vocabulary URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText(`Add Keyword`).should('exist')
            cy.findByLabelText(`Remove Keyword`).should('not.exist')
          })

        // Composed field
        cy.findByText('Topic Classification')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Term', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Controlled Vocabulary Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Controlled Vocabulary URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText(`Add Topic Classification`).should('exist')
            cy.findByLabelText(`Remove Topic Classification`).should('not.exist')
          })

        // Composed field
        cy.findByText('Related Publication')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Citation', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText('Identifier Type', { exact: true }).should('exist')

            cy.findByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText(`Add Related Publication`).should('exist')
            cy.findByLabelText(`Remove Related Publication`).should('not.exist')
          })

        cy.findByText('Notes').should('exist')
        cy.findByLabelText(/Notes/)
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)
        cy.findByLabelText(/Notes/).should('have.prop', 'tagName', 'TEXTAREA')

        // Language - Select multiple field
        cy.findByText('Language', { exact: true })
          .should('exist')
          .within(() => {
            cy.get('[aria-label="Required input symbol"]').should('not.exist')
          })

        // Assert that all options are unchecked
        cy.get('[id="citation.language"]').as('languageFieldInputButton')
        cy.get('@languageFieldInputButton').should('exist')
        cy.get('@languageFieldInputButton').click()
        cy.findAllByRole('checkbox').should('not.be.checked')
        cy.findAllByRole('checkbox').should('have.length', 187)
        // End Language - Select multiple field

        // Composed field
        cy.findByText('Producer')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Affiliation', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Abbreviated Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText('Logo URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findAllByLabelText(`Add Producer`).should('exist')
            cy.findByLabelText(`Remove Producer`).should('not.exist')
          })

        cy.findByText('Production Date').should('exist')
        cy.findByLabelText('Production Date')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.value', '')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

        // Primitive multiple
        cy.findByText('Production Location')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Production Location/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Production Location`).should('exist')
          })

        // Composed field
        cy.findByText('Contributor')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Type', { exact: true }).should('exist')

            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText(`Add Contributor`).should('exist')
            cy.findByLabelText(`Remove Contributor`).should('not.exist')
          })

        // Composed field
        cy.findByText('Funding Information')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Agency', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Identifier', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText(`Add Funding Information`).should('exist')
            cy.findByLabelText(`Remove Funding Information`).should('not.exist')
          })

        // Composed field
        cy.findByText('Distributor')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Affiliation', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Abbreviated Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findByLabelText('Logo URL', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.URL)

            cy.findAllByLabelText(`Add Distributor`).should('exist')
            cy.findByLabelText(`Remove Distributor`).should('not.exist')
          })

        cy.findByText('Distribution Date').should('exist')
        cy.findByLabelText('Distribution Date')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.value', '')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

        cy.findByText('Depositor').should('exist')
        cy.findByLabelText('Depositor')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.value', '')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

        cy.findByText('Deposit Date').should('exist')
        cy.findByLabelText('Deposit Date')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.value', '')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

        // Composed field
        cy.findByText('Time Period')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Start Date', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findByLabelText('End Date', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findAllByLabelText(`Add Time Period`).should('exist')
            cy.findByLabelText(`Remove Time Period`).should('not.exist')
          })

        // Composed field
        cy.findByText('Date of Collection')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Start Date', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findByLabelText('End Date', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Date)

            cy.findAllByLabelText(`Add Date of Collection`).should('exist')
            cy.findByLabelText(`Remove Date of Collection`).should('not.exist')
          })

        // Primitive multiple
        cy.findByText('Data Type')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Data Type/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Data Type`).should('exist')
          })

        // Composed field
        cy.findByText('Series')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Information', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findAllByLabelText(`Add Series`).should('exist')
            cy.findByLabelText(`Remove Series`).should('not.exist')
          })

        // Composed field
        cy.findByText('Software')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Version', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findAllByLabelText(`Add Software`).should('exist')
            cy.findByLabelText(`Remove Software`).should('not.exist')
          })

        // Primitive multiple
        cy.findByText('Related Material')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Related Material/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText(`Add Related Material`).should('exist')
          })

        // Primitive multiple
        cy.findByText('Related Dataset')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Related Dataset/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText(`Add Related Dataset`).should('exist')
          })

        cy.findByText('Other Reference')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Other Reference/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Other Reference`).should('exist')
          })

        cy.findByText('Data Source')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Data Source/i)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

            cy.findByLabelText(`Add Data Source`).should('exist')
          })

        cy.findByText('Origin of Historical Sources').should('exist')
        cy.findByLabelText('Origin of Historical Sources')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

        cy.findByText('Characteristic of Sources').should('exist')
        cy.findByLabelText('Characteristic of Sources')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)

        cy.findByText('Documentation and Access to Sources').should('exist')
        cy.findByLabelText('Documentation and Access to Sources')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Textbox)
      })
    })

    it('renders the correct form fields from Geospatial Metadata Block', () => {
      // 2nd Accordion with Geospatial Metadata
      cy.get('.accordion > :nth-child(2)').within(() => {
        // Open accordion and wait for it to open
        cy.get('.accordion-button').click()
        cy.wait(300)

        // Geographic Unit primitive text
        cy.findByText('Geographic Unit').should('exist')
        cy.findByLabelText('Geographic Unit')
          .should('exist')
          .should('have.attr', 'aria-required', 'false')
          .should('have.value', 'km')
          .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

        // Composed field
        cy.findByText('Geographic Coverage')
          .should('exist')
          .closest('.row')
          .within(() => {
            // This is a Select Advanced single, it is shown as a Select with more than 10 options
            cy.findByLabelText(/Country \/ Nation/)
              .should('exist')
              .click({ force: true })

            cy.findByLabelText(/Country \/ Nation/)
              .closest('.dropdown')
              .within(() => {
                cy.findAllByText('United States').should('exist').should('have.length', 2)
              })

            cy.findByLabelText(/State \/ Province/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('City')
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', 'Cambridge')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Other')
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Geographic Coverage`).should('not.exist')
          })

        cy.findByText('Geographic Bounding Box')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByLabelText('Westernmost (Left) Longitude', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Easternmost (Right) Longitude', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Northernmost (Top) Latitude', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText('Southernmost (Bottom) Latitude', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
              .should('have.value', '')
              .should('have.data', 'fieldtype', TypeMetadataFieldOptions.Text)

            cy.findByLabelText(`Add Geographic Bounding Box`).should('exist')
            cy.findByLabelText(`Remove Geographic Bounding Box`).should('not.exist')
          })
      })
    })

    it('renders Save Changes and Cancel buttons twice, on top and bottom', () => {
      cy.findAllByRole('button', { name: 'Save Changes' }).should('exist').should('have.length', 2)

      cy.findAllByRole('button', { name: 'Cancel' }).should('exist').should('have.length', 2)
    })

    it('navigates back to the current dataset page when clicking Cancel button in edit mode', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
          <LocationDisplay />
        </WithRepositories>
      )

      cy.findAllByRole('button', { name: 'Cancel' }).first().click()

      cy.findByTestId('location-display').should(
        'have.text',
        `/datasets?persistentId=${encodeURIComponent(dataset.persistentId)}`
      )
    })

    it('navigates back to the current dataset page preserving viewed version when clicking Cancel button in edit mode', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
          <LocationDisplay />
        </WithRepositories>,
        [
          `/datasets/edit-metadata?persistentId=${encodeURIComponent(
            dataset.persistentId
          )}&version=1.0`
        ]
      )

      cy.findAllByRole('button', { name: 'Cancel' }).last().click()

      cy.findByTestId('location-display').should(
        'have.text',
        `/datasets?persistentId=${encodeURIComponent(dataset.persistentId)}&version=1.0`
      )
    })
  })

  describe('should display required errors when submitting the form with required fields empty', () => {
    it('on create mode', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )

      cy.findByText(/Save Dataset/i).click()

      cy.findByText('Title is required').should('exist')
      cy.findByLabelText(/^Title/i).should('have.focus')

      cy.findByText('Author Name is required').should('exist')
      cy.findByText('Point of Contact E-mail is required').should('exist')
      cy.findByText('Description Text is required').should('exist')
      cy.findByText('Subject is required').should('exist')
      cy.findByText('Geographic Coverage Country / Nation is required').should('exist')
    })

    it('on edit mode', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )
      // Clear title field to undisable the Save button and unfill a required field that is already filled as it is in edit mode
      cy.findByLabelText(/^Title/i).clear()

      cy.findAllByText(/Save Changes/i)
        .first()
        .click()

      cy.findByText('Title is required').should('exist')
      cy.findByLabelText(/^Title/i).should('have.focus')

      cy.findByText('Author Name is required').should('not.exist')
      cy.findByText('Point of Contact E-mail is required').should('not.exist')
      cy.findByText('Description Text is required').should('not.exist')
      cy.findByText('Subject is required').should('not.exist')
      cy.findByText('Geographic Coverage Country / Nation is required').should('not.exist')
    })
  })
  describe('should not display required errors when submitting the form with required fields filled', () => {
    it('on create mode', () => {
      cy.spy(needsUpdateStore, 'setNeedsUpdate').as('setNeedsUpdate')
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )
      fillRequiredFieldsOnCreate()
      cy.findByText(/Save Dataset/i).click()
      cy.findByText('Title is required').should('not.exist')
      cy.findByText('Author Name is required').should('not.exist')
      cy.findByText('Point of Contact E-mail is required').should('not.exist')
      cy.findByText('Description Text is required').should('not.exist')
      cy.findByText('Subject is required').should('not.exist')
      cy.findByText('Geographic Coverage Country / Nation is required').should('not.exist')

      cy.findByText('Error').should('not.exist')
      cy.findByText('Success!').should('exist')
      cy.get('@setNeedsUpdate').should('have.been.calledWith', true)
    })

    it('on edit mode', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )
      cy.findByLabelText(/^Title/i)
        .clear()
        .type('New Title')
      cy.findAllByText(/Save Changes/i)
        .first()
        .click()

      cy.findByText('Title is required').should('not.exist')
      cy.findByText('Author Name is required').should('not.exist')
      cy.findByText('Point of Contact E-mail is required').should('not.exist')
      cy.findByText('Description Text is required').should('not.exist')
      cy.findByText('Subject is required').should('not.exist')
      cy.findByText('Geographic Coverage Country / Nation is required').should('not.exist')

      cy.findByText('Error').should('not.exist')
      cy.findByText('Success!').should('exist')
    })
  })

  it('should show correct errors when filling inputs with invalid formats', () => {
    datasetRepository.getByPersistentId = cy.stub().resolves(datasetWithAstroBlock)
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .resolves(metadataBlocksInfoOnCreateModeWithAstroBlock)

    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    // The required fields, from the Citation and the Astrophysics blocks, are in the "Still needed" section
    cy.findByTestId('still-needed-section').within(() => {
      cy.findByText('Description')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/Date/).type('1990-23-23')
          cy.findByText(/^Description Date is not a valid date./).should('exist')
        })

      cy.findByText('Point of Contact')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^E-mail/i).type('test')
          cy.findByText('Point of Contact E-mail test is not a valid email.').should('exist')
        })

      cy.findByText('Object Density').should('exist')
      cy.findByLabelText(/Object Density/)
        .should('exist')
        .type('30L')
      cy.findByText('Object Density is not a valid float.').should('exist')

      cy.findByText('Object Count').should('exist')
      cy.findByLabelText(/Object Count/)
        .should('exist')
        .type('30.5')
      cy.findByText('Object Count is not a valid integer.').should('exist')
    })

    // The optional fields are folded away, grouped by block
    cy.findByTestId('optional-fields-section').within(() => {
      // Open the optional fields and wait for them to open
      cy.get('.accordion-button').first().click()
      cy.wait(300)

      cy.findByText('Keyword')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Term URI', { exact: true }).type('html://test.com')

          cy.findByText('Keyword Term URI html://test.com is not a valid URL.').should('exist')
        })
    })
  })

  it('should not show errors when filling inputs with valid formats', () => {
    datasetRepository.getByPersistentId = cy.stub().resolves(datasetWithAstroBlock)
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .resolves(metadataBlocksInfoOnCreateModeWithAstroBlock)

    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    // The required fields, from the Citation and the Astrophysics blocks, are in the "Still needed" section
    cy.findByTestId('still-needed-section').within(() => {
      cy.findByText('Description')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/Date/).type('1990-01-23')
          cy.findByText(/^Description Date is not a valid date./).should('not.exist')
        })

      cy.findByText('Point of Contact')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^E-mail/i).type('email@valid.com')
          cy.findByText('Point of Contact E-mail email@valid.com is not a valid email.').should(
            'not.exist'
          )
        })

      cy.findByText('Object Density').should('exist')
      cy.findByLabelText(/Object Density/)
        .should('exist')
        .type('30.5')
      cy.findByText('Object Density is not a valid float.').should('not.exist')

      cy.findByText('Object Count').should('exist')
      cy.findByLabelText(/Object Count/)
        .should('exist')
        .type('30')
      cy.findByText('Object Count is not a valid integer.').should('not.exist')
    })

    // The optional fields are folded away, grouped by block
    cy.findByTestId('optional-fields-section').within(() => {
      // Open the optional fields and wait for them to open
      cy.get('.accordion-button').first().click()
      cy.wait(300)

      cy.findByText('Keyword')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Term URI', { exact: true }).type('http://test.com')

          cy.findByText('Keyword Term URI http://test.com is not a valid URL.').should('not.exist')
        })

      // The Astronomy and Astrophysics block is folded inside the optional fields
      cy.findByText('Astronomy and Astrophysics Metadata').click()
      cy.wait(300)

      cy.findByText('Some Date').should('exist')
      cy.findByLabelText(/Some Date/)
        .should('exist')
        .type('1990-01-23')
      cy.findByText('Some Date is not a valid date').should('not.exist')
    })
  })

  it('pre-fills the form with user data', () => {
    const displayName = `${testUser.lastName}, ${testUser.firstName}`
    const expectedDepositDate = DateHelper.toISO8601Format(new Date())

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )
    cy.findByText('Author')
      .closest('.row')
      .within(() => {
        cy.findByLabelText(/^Name/i).should('have.value', displayName)
      })
    cy.findByText('Author')
      .closest('.row')
      .within(() => {
        cy.findByLabelText(/^Affiliation/i).should('have.value', testUser.affiliation)
      })
    cy.findByText('Point of Contact')
      .closest('.row')
      .within(() => {
        cy.findByLabelText(/^Name/i).should('have.value', displayName)
      })
    cy.findByText('Point of Contact')
      .closest('.row')
      .within(() => {
        cy.findByLabelText(/^Affiliation/i).should('have.value', testUser.affiliation)
      })
    cy.findByLabelText(/^E-mail/i).should('have.value', testUser.email)
    cy.findByLabelText(/^Depositor/i).should('have.value', displayName)
    cy.findByLabelText(/^Deposit Date/i).should('have.value', expectedDepositDate)
  })

  it('shows the skeleton while loading', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    cy.findByTestId('metadata-form-loading-skeleton').should('exist')
  })

  it('renders error message when getting collection metadata blocks info fails', () => {
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .rejects(new Error('some error'))

    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    cy.findByText('Error').should('exist')
  })

  it('cancel button is clickable and navigates to collection page on create mode', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
        <LocationDisplay />
      </WithRepositories>
    )

    cy.findByText(/Cancel/i).click()

    cy.findByTestId('location-display').should('have.text', '/collections/root')
  })

  it('opens the folded section that has fields with errors on it and scrolls to the focused field', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    // We are folding the "Still needed" section as it is open by default
    cy.findByTestId('still-needed-section').within(() => {
      cy.get('.accordion-button').first().click()
    })

    cy.wait(300)

    cy.findByText('Save Dataset').click()

    cy.findByText('Title is required').should('exist')
    cy.findByLabelText(/^Title/i)
      .should('have.focus')
      .should('be.visible')
  })

  describe('when the collection requires a part of a grouped field', () => {
    // The Keyword Term (Keyword is displayed on create as optional) and the Other Identifier Identifier
    // (Other Identifier is not displayed on create at all)
    const collectionInputLevels = [
      { datasetFieldName: 'keywordValue', include: true, required: true },
      { datasetFieldName: 'otherIdValue', include: true, required: true }
    ]

    beforeEach(() => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            collectionInputLevels={collectionInputLevels}
          />
        </WithRepositories>
      )
    })

    it('shows the grouped fields among the required ones, with only the required part marked as required', () => {
      cy.findByTestId('still-needed-section').within(() => {
        cy.findByText('Keyword')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Term\s*\*?$/).should('have.attr', 'aria-required', 'true')
            cy.findByLabelText(/^Term URI/).should('have.attr', 'aria-required', 'false')
          })

        cy.findByText('Other Identifier')
          .closest('.row')
          .within(() => {
            cy.findByLabelText(/^Identifier\s*\*?$/).should('have.attr', 'aria-required', 'true')
            cy.findByLabelText(/^Agency/).should('have.attr', 'aria-required', 'false')
          })
      })

      cy.findByTestId('optional-fields-section').within(() => {
        cy.findByText('Keyword').should('not.exist')
        cy.findByText('Other Identifier').should('not.exist')
      })

      // Nothing is pre-filled here (no user repository), so the eight required fields are empty
      cy.findByTestId('required-fields-counter').should(
        'contain.text',
        '8 required fields still empty'
      )
    })

    it('asks for the required part when saving and counts the grouped field as filled once it is typed', () => {
      cy.findByText('Save Dataset').click()

      cy.findByText('Keyword Term is required').should('exist')
      cy.findByText('Other Identifier Identifier is required').should('exist')

      cy.findByText('Keyword')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^Term\s*\*?$/).type('Health')
        })

      cy.findByText('Keyword Term is required').should('not.exist')
      // The field stays where it is while typing (sections are only split when the form loads), so the
      // counter is what tells the user the grouped field now counts as filled
      cy.findByTestId('required-fields-counter').should(
        'contain.text',
        '7 required fields still empty'
      )
    })
  })

  describe('When dataset creation fails', () => {
    it('should show create error message from the client-javascript client when the dataset creation fails', () => {
      datasetRepository.create = cy
        .stub()
        .rejects(new Error('Error from the api javascript client'))
      metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
        .stub()
        .resolves(wrongCollectionMetadataBlocksInfo)

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )

      // No field is required in this collection, so every field is folded away as optional
      cy.findByTestId('optional-fields-section').within(() => {
        cy.get('.accordion-button').first().click()
        cy.wait(300)

        cy.findByLabelText('Title').type('Some note')
      })

      cy.findByText(/Save Dataset/i).click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(/Error from the api javascript client/).should('exist')
    })

    it('should only show field error part of the error message from the api when the dataset creation fails', () => {
      datasetRepository.create = cy
        .stub()
        .rejects(
          new Error(
            'Validation Failed: Point of Contact E-mail test@test.c is not a valid email address. (Invalid value:edu.harvard.iq.dataverse.DatasetFieldValueValue[ id=null ]).java.util.stream.ReferencePipeline$3@561b5200'
          )
        )

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )
      // Fields are being send correctly, we are just forcing a create error to check if the error message is being displayed correctly
      fillRequiredFieldsOnCreate()

      cy.findByText(/Save Dataset/i).click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(/Point of Contact E-mail test@test.c is not a valid email address./).should(
        'exist'
      )
    })

    it('should show locale error message when the dataset creation fails with an unknown error message', () => {
      datasetRepository.create = cy.stub().rejects('Some not expected error')

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
          />
        </WithRepositories>
      )

      fillRequiredFieldsOnCreate()

      cy.findByText(/Save Dataset/i).click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(
        /Required fields were missed or there was a validation error. Please scroll down to see details./
      ).should('exist')
    })
  })

  describe('When dataset metadata update fails', () => {
    it('should show edit error message from the client-javascript client when the dataset edition fails', () => {
      datasetRepository.updateMetadata = cy
        .stub()
        .rejects(new Error('Error from the api javascript client'))
      metadataBlockInfoRepository.getByCollectionId = cy
        .stub()
        .resolves(wrongCollectionMetadataBlocksInfo)

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )

      // Fill one non required field to undisable the Save button, is disabled if fields are not dirty
      cy.findByLabelText('Title').type('Some note')

      cy.findAllByText(/Save Changes/i)
        .first()
        .click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(/Error from the api javascript client/).should('exist')
    })

    it('should only show field error part of the error message from the api when the dataset edition fails', () => {
      datasetRepository.updateMetadata = cy
        .stub()
        .rejects(
          new Error(
            'Validation Failed: Point of Contact E-mail test@test.c is not a valid email address. (Invalid value:edu.harvard.iq.dataverse.DatasetFieldValueValue[ id=null ]).java.util.stream.ReferencePipeline$3@561b5200'
          )
        )

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )

      cy.findByLabelText(/^Title/i)
        .clear()
        .type('New Title')

      cy.findAllByText(/Save Changes/i)
        .first()
        .click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(/Point of Contact E-mail test@test.c is not a valid email address./).should(
        'exist'
      )
    })

    it('should show locale error message when the dataset edition fails with an unknown error message', () => {
      datasetRepository.updateMetadata = cy.stub().rejects('Some not expected error')

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )

      cy.findByLabelText(/^Title/i)
        .clear()
        .type('New Title')

      cy.findAllByText(/Save Changes/i)
        .first()
        .click()

      cy.findByText('Validation Error').should('exist')
      cy.findByText(
        /Required fields were missed or there was a validation error. Please scroll down to see details./
      ).should('exist')
    })
  })

  it('adds a new field and removes a field to a composed  multiple field', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    cy.findByText('Author')
      .closest('.row')
      .within(() => {
        cy.findByLabelText(/^Name/i).type('Test foo name')

        cy.findByLabelText(`Add Author`).click()

        cy.findAllByLabelText(/^Name/i).should('have.length', 2)

        cy.findByLabelText(`Remove Author`).should('exist')

        cy.findByLabelText(`Remove Author`).click()

        cy.findByLabelText(`Remove Author`).should('not.exist')

        cy.findAllByLabelText(/^Name/i).should('have.length', 1)
      })
  })

  it('adds a new field and removes a field to a primitive multiple field', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="edit"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          datasetPersistentID={dataset.persistentId}
          datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
          datasetLastUpdateTime={dataset.version.lastUpdateTime}
        />
      </WithRepositories>
    )

    cy.findByLabelText(/^Alternative Title/i).type('Alternative Title 1')

    cy.findByLabelText(`Add Alternative Title`).click()

    cy.findByLabelText(`Remove Alternative Title`).should('exist')

    cy.findByLabelText(`Remove Alternative Title`).click()

    cy.findByLabelText(`Remove Alternative Title`).should('not.exist')
  })

  it('should not submit the form when pressing enter key if submit button is not focused', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    // We simulate using focusing on an input and pressing enter key
    cy.findByLabelText(/^Title/i)
      .focus()
      .type('{enter}')

    // Validation error shouldn't be shown as form wasn't submitted
    cy.findByText('Title is required').should('not.exist')
  })
  it('should submit the form when pressing enter key if submit button is indeed focused', () => {
    cy.customMount(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId="root"
          metadataBlockInfoRepository={metadataBlockInfoRepository}
        />
      </WithRepositories>
    )

    // Type something so submit button is not disabled
    cy.findByLabelText(/^Title/i).type('Some title')

    cy.findByText(/Save Dataset/i)
      .focus()
      .type('{enter}')

    // Validation error shouldn be shown as form was submitted
    cy.findByText('Author Name is required').should('exist')
  })

  describe('should make field required if some of the siblings are filled and viceversa and show helper message', () => {
    it('for a composed field multiple', () => {
      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )

      cy.findByText('Producer')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByText(
            'One or more of these fields may become required if you add to one or more of these optional fields.'
          ).should('exist')

          cy.findByLabelText('Name', { exact: true })
            .should('exist')
            .should('have.attr', 'aria-required', 'false')

          cy.findByLabelText('Affiliation', { exact: true })
            .should('exist')
            .type('something to trigger sibling Name field to become required')

          cy.findByLabelText(/^Name/).should('exist').should('have.attr', 'aria-required', 'true')

          cy.findByLabelText('Affiliation', { exact: true }).clear()

          cy.findByLabelText(/^Name/).should('exist').should('have.attr', 'aria-required', 'false')
        })
    })
    it('for a composed field NOT multiple', () => {
      metadataBlockInfoRepository.getByCollectionId = cy
        .stub()
        .resolves(metadataBlocksInfoOnCreateModeWithComposedNotMultipleField)

      cy.customMount(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="edit"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetPersistentID={dataset.persistentId}
            datasetMetadaBlocksCurrentValues={dataset.metadataBlocks}
            datasetLastUpdateTime={dataset.version.lastUpdateTime}
          />
        </WithRepositories>
      )

      cy.get('.accordion > :nth-child(3)').within(() => {
        // Open accordion and wait for it to open
        cy.get('.accordion-button').click()
        cy.wait(300)
        cy.findByText('Producer')
          .should('exist')
          .closest('.row')
          .within(() => {
            cy.findByText(
              'One or more of these fields may become required if you add to one or more of these optional fields.'
            ).should('exist')

            cy.findByLabelText('Name', { exact: true })
              .should('exist')
              .should('have.attr', 'aria-required', 'false')

            cy.findByLabelText('Affiliation', { exact: true })
              .should('exist')
              .type('something to trigger sibling Name field to become required')

            cy.findByLabelText(/^Name/).should('exist').should('have.attr', 'aria-required', 'true')

            cy.findByLabelText('Affiliation', { exact: true }).clear()

            cy.findByLabelText(/^Name/)
              .should('exist')
              .should('have.attr', 'aria-required', 'false')
          })
      })
    })
  })

  describe('dataset templates functionality', () => {
    const userDisplayName = `${testUser.lastName}, ${testUser.firstName}`

    it('should pre-fill the form fields with template values when a template is selected', () => {
      const testTemplate = TemplateMother.create({
        datasetMetadataBlocks: [
          {
            name: 'citation',
            fields: {
              title: 'Test Template Title',
              subject: ['Subject1', 'Subject2']
            }
          }
        ]
      })

      cy.mountAuthenticated(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetTemplate={testTemplate}
          />
        </WithRepositories>
      )

      cy.findByLabelText(/^Title/i).should('have.value', 'Test Template Title')

      cy.findByText('Subject')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Toggle options menu').click({ force: true })

          cy.findByLabelText('Subject1').should('be.checked')
          cy.findByLabelText('Subject2').should('be.checked')
        })

      // Assert that user fields are still pre-filled

      cy.findByText('Author')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^Name/i).should('have.value', userDisplayName)
        })
    })

    it('should add the subtitle field if it is included in the template and it is not part of the fields for display on create', () => {
      const testTemplate = TemplateMother.create({
        datasetMetadataBlocks: [
          {
            name: 'citation',
            fields: {
              subtitle: 'Test Template Subtitle'
            }
          }
        ]
      })

      cy.mountAuthenticated(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetTemplate={testTemplate}
          />
        </WithRepositories>
      )

      cy.findByLabelText(/^Subtitle/i)
        .should('exist')
        .should('have.value', 'Test Template Subtitle')
    })

    it('should add the field from a metadata block that is not part of the fields for display on create if it is included in the template', () => {
      metadataBlockInfoRepository.getByCollectionId = cy
        .stub()
        .resolves([
          MetadataBlockInfoMother.getCitationBlock(),
          MetadataBlockInfoMother.getAstrophysicsBlock()
        ])
      metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
        .stub()
        .resolves([MetadataBlockInfoMother.getCitationBlock()])

      const testTemplate = TemplateMother.create({
        datasetMetadataBlocks: [
          {
            name: MetadataBlockName.ASTROPHYSICS,
            fields: {
              'coverage.ObjectDensity': '23.35',
              'coverage.ObjectCount': '50'
            }
          }
        ]
      })

      cy.mountAuthenticated(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetTemplate={testTemplate}
          />
        </WithRepositories>
      )

      // The astro metadata block is not part of the fields for display on create
      // but as the template includes a field from that block, the block should be added to the form and the field should be shown and pre-filled

      // Its fields are optional, so they sit in the folded optional fields, inside the block's own folded section
      cy.findByTestId('optional-fields-section').within(() => {
        cy.get('.accordion-button').first().click()
        cy.wait(300)
        cy.findByText('Astronomy and Astrophysics Metadata').click()
        cy.wait(300)

        cy.findByLabelText(/Object Density/)
          .should('exist')
          .should('have.value', '23.35')

        cy.findByLabelText(/Object Count/)
          .should('exist')
          .should('have.value', '50')
      })
    })

    it('should not pre-fill the form fields with user data when those fields are included in the template', () => {
      const testTemplate = TemplateMother.create({
        datasetMetadataBlocks: [
          {
            name: 'citation',
            fields: {
              title: 'Test Template Title',
              subject: ['Subject1', 'Subject2'],
              author: [
                {
                  authorAffiliation: 'Template Author Affiliation'
                }
              ],
              datasetContact: [
                {
                  datasetContactName: 'Template Contact Name'
                }
              ]
            }
          }
        ]
      })

      cy.mountAuthenticated(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetTemplate={testTemplate}
          />
        </WithRepositories>
      )

      cy.findByLabelText(/^Title/i).should('have.value', 'Test Template Title')

      cy.findByText('Subject')
        .should('exist')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Toggle options menu').click({ force: true })

          cy.findByLabelText('Subject1').should('be.checked')
          cy.findByLabelText('Subject2').should('be.checked')
        })

      cy.findByText('Author')
        .closest('.row')
        .within(() => {
          // Author affiliation comes from the template
          cy.findByLabelText(/^Affiliation/i).should('have.value', 'Template Author Affiliation')
          // Even if author name is not coming from the template, it should not be pre-filled with user data as author affiliation is coming from the template.
          cy.findByLabelText(/^Name/i).should('have.value', '')
          cy.findByLabelText(/^Name/i).should('not.have.value', userDisplayName)
        })

      cy.findByText('Point of Contact')
        .closest('.row')
        .within(() => {
          // Contact name comes from the template
          cy.findByLabelText(/^Name/i).should('have.value', 'Template Contact Name')
          // Even if contact email is not coming from the template, it should not be pre-filled with user data as contact name is coming from the template.
          cy.findByLabelText(/^E-mail/i).should('have.value', '')
          cy.findByLabelText(/^E-mail/i).should('not.have.value', testUser.email)
        })
    })

    it('should show instructions in the form fields', () => {
      const metadataBlocksInfoOnCreateMode =
        MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue()

      // This is for adding some extra fields to test instructions rendering in a primitive multiple and vocabulary not multiple fields
      metadataBlocksInfoOnCreateMode[0].metadataFields = {
        ...metadataBlocksInfoOnCreateMode[0].metadataFields,
        alternativeTitle: {
          name: 'alternativeTitle',
          displayName: 'Alternative Title',
          title: 'Alternative Title',
          type: 'TEXT',
          watermark: '',
          description:
            'Either 1) a title commonly used to refer to the Dataset or 2) an abbreviation of the main title',
          multiple: true,
          isControlledVocabulary: false,
          displayFormat: '',
          isRequired: false,
          displayOrder: 2,
          typeClass: 'primitive',
          displayOnCreate: false,
          isAdvancedSearchFieldType: false
        },
        vocabNotMultiple: {
          name: 'vocabNotMultiple',
          displayName: 'Some Vocab Not Multiple',
          title: 'Vocab not multiple',
          type: 'TEXT',
          watermark: '',
          description: 'Some description',
          multiple: false,
          isControlledVocabulary: true,
          controlledVocabularyValues: ['Type 1', 'Type 2', 'Type 3'],
          displayFormat: '- #VALUE:',
          isRequired: false,
          displayOrder: 10,
          typeClass: 'controlledVocabulary',
          displayOnCreate: true,
          isAdvancedSearchFieldType: false
        }
      }

      metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
        .stub()
        .resolves(metadataBlocksInfoOnCreateMode)

      const testTemplate = TemplateMother.create({
        instructions: [
          {
            instructionField: 'author',
            instructionText: 'An author field instruction.'
          },
          {
            instructionField: 'title',
            instructionText: 'A title field instruction.'
          },
          {
            instructionField: 'subject',
            instructionText: 'A subject field instruction.'
          },
          {
            instructionField: 'alternativeTitle',
            instructionText: 'An alternative title field instruction.'
          },
          {
            instructionField: 'vocabNotMultiple',
            instructionText: 'The vocabNotMultiple field instruction.'
          }
        ]
      })

      cy.mountAuthenticated(
        <WithRepositories datasetRepository={datasetRepository}>
          <DatasetMetadataForm
            mode="create"
            collectionId="root"
            metadataBlockInfoRepository={metadataBlockInfoRepository}
            datasetTemplate={testTemplate}
          />
        </WithRepositories>
      )

      cy.findByText('An author field instruction.').should('exist')
      cy.findByText('A title field instruction.').should('exist')
      cy.findByText('A subject field instruction.').should('exist')
      cy.findByText('An alternative title field instruction.').should('exist')
      cy.findByText('The vocabNotMultiple field instruction.').should('exist')
    })
  })

  it('should call use cases and submit the form with the selected type', () => {
    datasetRepository.create = cy
      .stub()
      .as('createDatasetStub')
      .resolves({ persistentId: 'persistentId' })
    metadataBlockInfoRepository.getByCollectionId = cy
      .stub()
      .as('getByCollectionIdStub')
      .resolves(metadataBlocksInfoOnEditMode)
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .as('getDisplayedOnCreateByCollectionIdStub')
      .resolves(metadataBlocksInfoOnCreateMode)

    const collectionId = 'root'

    const selectedTypeName = 'foo'

    cy.mountAuthenticated(
      <WithRepositories datasetRepository={datasetRepository}>
        <DatasetMetadataForm
          mode="create"
          collectionId={collectionId}
          metadataBlockInfoRepository={metadataBlockInfoRepository}
          datasetTypeName={selectedTypeName}
        />
      </WithRepositories>
    )

    cy.get('@getByCollectionIdStub').should(
      'have.been.calledWith',
      collectionId,
      false,
      selectedTypeName
    )
    cy.get('@getDisplayedOnCreateByCollectionIdStub').should(
      'have.been.calledWith',
      collectionId,
      selectedTypeName
    )

    // Complete title, description text and subject to submit the form
    fillRequiredFieldsOnCreate()

    cy.findByText(/Save Dataset/i).click()

    cy.get('@createDatasetStub').should(
      'have.been.calledWith',
      Cypress.sinon.match.any,
      Cypress.sinon.match.any,
      selectedTypeName
    )
  })
})
