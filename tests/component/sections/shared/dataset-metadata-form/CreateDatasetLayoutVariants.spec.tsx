import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { MetadataBlockInfoRepository } from '@/metadata-block-info/domain/repositories/MetadataBlockInfoRepository'
import { DatasetMetadataForm } from '@/sections/shared/form/DatasetMetadataForm'
import { CREATE_DATASET_LAYOUTS } from '@/sections/shared/form/DatasetMetadataForm/MetadataForm/RequiredFieldsFirstLayout/layoutOptions'
import { MetadataBlockInfoMother } from '../../../metadata-block-info/domain/models/MetadataBlockInfoMother'
import { WithRepositories } from '@tests/component/WithRepositories'

const datasetRepository: DatasetRepository = {} as DatasetRepository
const metadataBlockInfoRepository: MetadataBlockInfoRepository = {} as MetadataBlockInfoRepository

const createDatasetForm = (
  layoutOptions: (typeof CREATE_DATASET_LAYOUTS)[keyof typeof CREATE_DATASET_LAYOUTS]
) => (
  <WithRepositories datasetRepository={datasetRepository}>
    <DatasetMetadataForm
      mode="create"
      collectionId="root"
      metadataBlockInfoRepository={metadataBlockInfoRepository}
      layoutOptions={layoutOptions}
    />
  </WithRepositories>
)

// The sample collection requires six fields; the logged-in account prefills Author and Point of Contact
describe('Create Dataset form layout variants', () => {
  beforeEach(() => {
    datasetRepository.create = cy.stub().resolves({ persistentId: 'persistentId' })
    metadataBlockInfoRepository.getByCollectionId = cy
      .stub()
      .resolves(MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateFalse())
    metadataBlockInfoRepository.getDisplayedOnCreateByCollectionId = cy
      .stub()
      .resolves(MetadataBlockInfoMother.getByCollectionIdDisplayedOnCreateTrue())
  })

  describe('B. Required fields, then optional fields', () => {
    it('keeps the prefilled fields among the required ones, with a note, under plain headings', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.simplified))

      cy.findByTestId('required-fields-section').within(() => {
        cy.findByRole('heading', { name: /Required fields/ }).should('exist')
        cy.findByText('2 of 6 filled').should('exist')
        cy.findByLabelText(/^Title/i).should('exist')
        cy.findByText('Author').should('exist')
        cy.findAllByTestId('account-source-note').should('have.length', 2)
      })
      cy.findByTestId('prefilled-section').should('not.exist')
      cy.findByTestId('completed-section').should('not.exist')

      cy.findByTestId('optional-fields-section').within(() => {
        cy.findByRole('heading', { name: /Optional fields/ }).should('exist')
        cy.get('.accordion-collapse').each(($section) => {
          expect($section).not.to.have.class('show')
        })
      })
    })

    it('shows the progress with a bar and goes to the next empty field', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.simplified))

      cy.findByTestId('required-fields-counter').within(() => {
        cy.findByText('2 of 6 required fields filled').should('exist')
        cy.findByRole('progressbar').should('have.attr', 'aria-valuenow', '33')
      })

      cy.findByLabelText(/^Title/i).type('Test Dataset Title')

      cy.findByTestId('required-fields-counter').within(() => {
        cy.findByText('3 of 6 required fields filled').should('exist')
        cy.findByRole('progressbar').should('have.attr', 'aria-valuenow', '50')
      })
      cy.findByTestId('required-fields-section').within(() => {
        cy.findByText('3 of 6 filled').should('exist')
      })

      cy.findByRole('button', { name: 'Go to the next one' }).click()
      cy.focused().should('have.id', 'citation.dsDescription.0.dsDescriptionValue')
    })

    it('says when all required fields are filled', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.simplified))

      cy.findByLabelText(/^Title/i).type('Test Dataset Title')
      cy.findByText('Description')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^Text/i).type('Test description text')
        })
      cy.findByText('Subject')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Toggle options menu').click()
          cy.findByLabelText('Subject1').click()
        })
      cy.findByText('Geographic Coverage')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/Country \/ Nation/).click({ force: true })
          cy.findByLabelText(/Country \/ Nation/)
            .closest('.dropdown')
            .within(() => {
              cy.findByText('Argentina').click({ force: true })
            })
        })

      cy.findByTestId('required-fields-counter').within(() => {
        cy.findByText('All 6 required fields are filled').should('exist')
        cy.findByRole('progressbar').should('have.attr', 'aria-valuenow', '100')
        cy.findByRole('button', { name: 'Go to the next one' }).should('not.exist')
      })
      cy.findByTestId('required-fields-section').within(() => {
        cy.findByText('All filled').should('exist')
      })
    })
  })

  describe('C. Topic order', () => {
    it('lays the blocks out as today, with the account note under the prefilled fields', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.topicOrder))

      cy.findByTestId('topic-order-layout').within(() => {
        cy.get('#metadata-block-item-citation').within(() => {
          cy.get('.accordion-collapse').should('have.class', 'show')
          cy.findByLabelText(/^Title/i).should('exist')
          cy.findAllByText(/Keyword/).should('exist')
          cy.findAllByTestId('account-source-note').should('have.length', 2)
          cy.findByRole('button', { name: /optional field/ }).should('not.exist')
        })
        cy.get('#metadata-block-item-geospatial').within(() => {
          cy.get('.accordion-collapse').should('not.have.class', 'show')
        })
      })
      cy.findByTestId('required-fields-section').should('not.exist')
      cy.findByTestId('required-fields-counter').within(() => {
        cy.findByText('2 of 6 required fields filled').should('exist')
      })
    })

    it('opens the folded block of the next empty required field', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.topicOrder))

      cy.findByLabelText(/^Title/i).type('Test Dataset Title')
      cy.findByText('Description')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^Text/i).type('Test description text')
        })
      cy.findByText('Subject')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Toggle options menu').click()
          cy.findByLabelText('Subject1').click()
        })

      cy.findByRole('button', { name: 'Go to the next one' }).click()

      cy.get('#metadata-block-item-geospatial').within(() => {
        cy.get('.accordion-collapse').should('have.class', 'show')
      })
      cy.findByText('Geographic Coverage').should('be.visible')
    })
  })

  describe('D. Required, Prefilled (folded) and Optional', () => {
    it('hides the prefilled fields behind a Show link', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.requiredPrefilledOptional))

      cy.findByTestId('required-fields-section').within(() => {
        cy.findByRole('heading', { name: /Required fields/ }).should('exist')
        cy.findByText('2 of 6 filled').should('exist')
        cy.findByText('Author').should('not.exist')
      })

      cy.findByTestId('prefilled-section').within(() => {
        cy.findByRole('heading', { name: /Prefilled/ }).should('exist')
        cy.findByText('2 required fields filled in from your account or a template').should('exist')
        cy.findByText('Author').should('not.be.visible')

        cy.findByRole('button', { name: 'Show' }).click()
        cy.findByText('Author').should('be.visible')
        cy.findAllByTestId('account-source-note').should('have.length', 2)

        cy.findByRole('button', { name: 'Hide' }).click()
        cy.findByText('Author').should('not.be.visible')
      })
    })

    it('shows every required field as required when nothing is prefilled', () => {
      cy.customMount(createDatasetForm(CREATE_DATASET_LAYOUTS.requiredPrefilledOptional))

      cy.findByTestId('required-fields-section').within(() => {
        cy.findByText('0 of 6 filled').should('exist')
        cy.findByText('Author').should('exist')
      })
      cy.findByTestId('prefilled-section').should('not.exist')
    })
  })

  describe('E. Topic order, required fields first in each block', () => {
    it('opens every block, shows its required fields and folds its optional ones', () => {
      cy.mountAuthenticated(
        createDatasetForm(CREATE_DATASET_LAYOUTS.topicOrderRequiredFirstInBlocks)
      )

      cy.findByTestId('topic-order-layout').within(() => {
        cy.get('.accordion-collapse').each(($section) => {
          expect($section).to.have.class('show')
        })

        cy.get('#metadata-block-item-citation').within(() => {
          cy.findByLabelText(/^Title/i).should('exist')
          cy.findAllByTestId('account-source-note').should('have.length', 2)
          cy.findAllByText(/Keyword/).should('not.be.visible')

          cy.findByTestId('optional-fields-toggle-citation')
            .should('contain.text', 'optional fields')
            .click()
          cy.findAllByText(/Keyword/)
            .first()
            .should('be.visible')

          cy.findByRole('button', { name: 'Hide the optional fields' }).click()
          cy.findAllByText(/Keyword/).should('not.be.visible')
        })
      })
    })

    it('reveals a folded optional field when it has an error on submit', () => {
      cy.mountAuthenticated(
        createDatasetForm(CREATE_DATASET_LAYOUTS.topicOrderRequiredFirstInBlocks)
      )

      cy.findByLabelText(/^Title/i).type('Test Dataset Title')
      cy.findByText('Description')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/^Text/i).type('Test description text')
        })
      cy.findByText('Subject')
        .closest('.row')
        .within(() => {
          cy.findByLabelText('Toggle options menu').click()
          cy.findByLabelText('Subject1').click()
        })
      cy.findByText('Geographic Coverage')
        .closest('.row')
        .within(() => {
          cy.findByLabelText(/Country \/ Nation/).click({ force: true })
          cy.findByLabelText(/Country \/ Nation/)
            .closest('.dropdown')
            .within(() => {
              cy.findByText('Argentina').click({ force: true })
            })
        })

      cy.findByTestId('optional-fields-toggle-citation').click()
      cy.findByLabelText(/^Deposit Date/i)
        .clear()
        .type('1990-23-23')
      cy.findByRole('button', { name: 'Hide the optional fields' }).click()
      cy.findByLabelText(/^Deposit Date/i).should('not.be.visible')

      cy.findByText('Save Dataset').click()

      cy.findByText(/^Deposit Date is not a valid date/).should('exist')
      cy.findByLabelText(/^Deposit Date/i).should('be.visible')
    })
  })

  describe('F. Flat blocks with a "Show N optional fields" link', () => {
    it('lays the blocks out flat, labels the second block only, and folds the optional fields', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatLink))

      cy.findByTestId('topic-order-layout').within(() => {
        cy.get('.accordion-button').should('not.exist')
        cy.findByTestId('flat-block-citation').within(() => {
          cy.findByRole('heading', { name: 'Citation Metadata' }).should('not.exist')
          cy.findByLabelText(/^Title/i).should('exist')
          cy.findAllByTestId('account-source-note').should('have.length', 2)
          cy.findAllByText(/Keyword/).should('not.be.visible')
          cy.findByRole('button', { name: 'Show 5 optional fields' }).click()
          cy.findAllByText(/Keyword/)
            .first()
            .should('be.visible')
        })
        cy.findByTestId('flat-block-geospatial').within(() => {
          cy.findByRole('heading', { name: 'Geospatial Metadata' }).should('exist')
          cy.findByRole('button', { name: 'Show 1 optional field' }).should('exist')
        })
      })
    })
  })

  describe('G. Squiggly line marker', () => {
    it('shows the count on a wavy line and opens the fields from it', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatSquiggle))

      cy.findByTestId('fold-marker-citation').within(() => {
        cy.findByText('5 optional fields').should('exist')
        cy.get('svg').should('have.length', 2)
        cy.findByRole('button', { name: 'Show' }).click()
        cy.findByRole('button', { name: 'Hide' }).should('exist')
      })
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
    })
  })

  describe('H. Hatched band marker', () => {
    it('names the folded fields in the band', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatBand))

      cy.findByTestId('fold-marker-citation').within(() => {
        cy.findByText(
          '5 optional fields: Keyword, Related Publication, Notes, Depositor, Deposit Date'
        ).should('exist')
        cy.findByRole('button', { name: 'Show' }).click()
      })
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
    })
  })

  describe('I. Fade-out marker', () => {
    it('clips the folded fields until they are shown, and reveals one with an error on submit', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatFade))

      cy.findByTestId('fold-marker-citation').should('have.attr', 'data-open', 'false')
      cy.findByLabelText(/^Deposit Date/i).should('not.be.visible')

      cy.findByRole('button', { name: 'Show 5 optional fields' }).click()
      cy.findByTestId('fold-marker-citation').should('have.attr', 'data-open', 'true')
      cy.findByLabelText(/^Deposit Date/i)
        .should('be.visible')
        .clear()
        .type('1990-23-23')
      cy.findByRole('button', { name: 'Hide the optional fields' }).click()
      cy.findByLabelText(/^Deposit Date/i).should('not.be.visible')

      cy.findByText('Save Dataset').click()

      cy.findByText(/^Deposit Date is not a valid date/).should('exist')
      cy.findByLabelText(/^Deposit Date/i).should('be.visible')
    })
  })

  describe('J. Folded fields listed by name', () => {
    it('opens one field at a time from its name', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatNames))

      cy.findByTestId('fold-marker-citation').within(() => {
        cy.findByText('Optional:').should('exist')
        cy.findAllByRole('button').should('have.length', 5)
        cy.findByTestId('optional-field-chip-keyword').click()
        cy.findAllByRole('button').should('have.length', 4)
        cy.findByTestId('optional-field-chip-keyword').should('not.exist')
      })
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
      cy.findByLabelText(/^Notes/i).should('not.be.visible')
    })
  })

  describe('K, L. Other words for the sections', () => {
    it('names the sections "Required to save", "Filled in from your account" and "Everything else"', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.namesDetails))

      cy.findByRole('heading', { name: /Required to save/ }).should('exist')
      cy.findByRole('heading', { name: /Filled in from your account/ }).should('exist')
      cy.findByRole('heading', { name: /Everything else/ }).should('exist')
    })

    it('names the sections "Needed to create the dataset", "Already filled in" and "Details you can add now or later"', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.namesMore))

      cy.findByRole('heading', { name: /Needed to create the dataset/ }).should('exist')
      cy.findByRole('heading', { name: /Already filled in/ }).should('exist')
      cy.findByRole('heading', { name: /Details you can add now or later/ }).should('exist')
    })
  })

  describe('M, N. Other words for the fold link', () => {
    it('reads "Add more details (5 fields)" and "Fewer details"', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatLinkDetails))

      cy.findByRole('button', { name: 'Add more details (5 fields)' }).click()
      cy.findByRole('button', { name: 'Fewer details' }).should('exist')
    })

    it('reads "More fields in this block (5)" and "Fewer fields"', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.flatLinkMore))

      cy.findByRole('button', { name: 'More fields in this block (5)' }).click()
      cy.findByRole('button', { name: 'Fewer fields' }).should('exist')
    })
  })

  describe('O, P, Q. A switch between the folded view and every field', () => {
    it('unfolds every block when set to Expanded, keeps what was typed, and folds again', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.switchSimpleExpanded))

      cy.findByTestId('view-switch').within(() => {
        cy.findByRole('button', { name: 'Simple' }).should('have.attr', 'aria-pressed', 'true')
        cy.findByRole('button', { name: 'Expanded' }).should('have.attr', 'aria-pressed', 'false')
      })
      cy.findAllByText(/Keyword/).should('not.be.visible')
      cy.findByRole('button', { name: 'Show 5 optional fields' }).should('exist')

      cy.findByLabelText(/^Title/i).type('Test Dataset Title')
      cy.findByRole('button', { name: 'Expanded' }).click()

      cy.findByRole('button', { name: 'Expanded' }).should('have.attr', 'aria-pressed', 'true')
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
      cy.findByLabelText(/^Geographic Unit/i).should('be.visible')
      cy.findByRole('button', { name: 'Show 5 optional fields' }).should('not.exist')
      cy.findByLabelText(/^Title/i).should('have.value', 'Test Dataset Title')

      cy.findByRole('button', { name: 'Simple' }).click()
      cy.findAllByText(/Keyword/).should('not.be.visible')
      cy.findByLabelText(/^Title/i).should('have.value', 'Test Dataset Title')
    })

    it('can start in the expanded view', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.switchSimpleExpandedOpen))

      cy.findByRole('button', { name: 'Expanded' }).should('have.attr', 'aria-pressed', 'true')
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
    })

    it('reads "Required only / All fields" and "Essentials / Everything"', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.switchRequiredAll))
      cy.findByRole('button', { name: 'Required only' }).should('exist')
      cy.findByRole('button', { name: 'All fields' }).click()
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')

      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.switchEssentialsEverything))
      cy.findByRole('button', { name: 'Essentials' }).should('exist')
      cy.findByRole('button', { name: 'Everything' }).click()
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')
    })
  })

  describe('The Essentials / Everything switch with the other fold markers', () => {
    it('lists the folded fields by name in Essentials and drops the list in Everything', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.essentialsNames))

      cy.findByTestId('fold-marker-citation').within(() => {
        cy.findByTestId('optional-field-chip-keyword').should('exist')
      })
      cy.findByRole('button', { name: 'Everything' }).click()
      cy.findByTestId('fold-marker-citation').should('not.exist')
      cy.findAllByText(/Keyword/)
        .first()
        .should('be.visible')

      cy.findByRole('button', { name: 'Essentials' }).click()
      cy.findByTestId('optional-field-chip-keyword').should('exist')
      cy.findByLabelText(/^Notes/i).should('not.be.visible')
    })

    it('shows the squiggly line and the fade-out only in Essentials', () => {
      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.essentialsSquiggle))
      cy.findByTestId('fold-marker-citation').within(() => {
        cy.findByText('5 optional fields').should('exist')
      })
      cy.findByRole('button', { name: 'Everything' }).click()
      cy.findByTestId('fold-marker-citation').should('not.exist')

      cy.mountAuthenticated(createDatasetForm(CREATE_DATASET_LAYOUTS.essentialsFade))
      cy.findByTestId('fold-marker-citation').should('have.attr', 'data-open', 'false')
      cy.findByRole('button', { name: 'Everything' }).click()
      cy.findByTestId('fold-marker-citation').should('not.exist')
      cy.findByLabelText(/^Geographic Unit/i).should('be.visible')
    })
  })
})
