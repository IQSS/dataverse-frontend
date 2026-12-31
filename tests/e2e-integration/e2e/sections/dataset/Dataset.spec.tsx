import { FRONTEND_BASE_PATH } from '@tests/e2e-integration/shared/basePath'
import {
  DatasetLabelValue,
  DatasetNonNumericVersionSearchParam
} from '../../../../../src/dataset/domain/models/Dataset'
import { TestsUtils } from '../../../shared/TestsUtils'
import { DatasetHelper, DatasetResponse } from '../../../shared/datasets/DatasetHelper'
import { FileHelper } from '../../../shared/files/FileHelper'
import moment from 'moment-timezone'
import { CollectionHelper } from '../../../shared/collection/CollectionHelper'
import { FILES_TAB_INFINITE_SCROLL_ENABLED } from '../../../../../src/sections/dataset/config'
import { GuestbookHelper } from '../../../shared/guestbooks/GuestbookHelper'
import { faker } from '@faker-js/faker'
import {
  DatasetReviewHelper,
  REVIEW_SOLR_SCHEMA_FIELD_NAMES
} from '../../../shared/datasets/DatasetReviewHelper'

type Dataset = {
  datasetVersion: { metadataBlocks: { citation: { fields: { value: string }[] } } }
}
const DRAFT_PARAM = DatasetNonNumericVersionSearchParam.DRAFT

const visitDatasetMetadataTabAndAssertExportMetadata = (
  persistentId: string,
  shouldExist: boolean,
  version?: string
) => {
  const searchParams = new URLSearchParams({
    persistentId,
    tab: 'metadata'
  })

  if (version) {
    searchParams.set('version', version)
  }

  cy.visit(`${FRONTEND_BASE_PATH}/datasets?${searchParams.toString()}`)
  cy.findByRole('button', { name: 'Export Metadata' }).should(shouldExist ? 'exist' : 'not.exist')
}

describe('Dataset', () => {
  beforeEach(() => {
    TestsUtils.login().then((token) => {
      cy.wrap(TestsUtils.setup(token))
    })
  })

  describe('Visit the Dataset Page as a logged in user', () => {
    it('successfully loads a dataset in draft mode', () => {
      cy.wrap(DatasetHelper.create())
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )
          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('exist')
            cy.findByText(DatasetLabelValue.UNPUBLISHED).should('exist')
            cy.findByText('Metadata').should('exist')
            cy.findByText('Files').should('exist')
            cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').click()
            cy.findByRole('button', { name: 'Permissions' }).should('exist').click()
            cy.findByRole('button', { name: 'Dataset' }).should('exist')
            cy.findByRole('button', { name: 'Delete Dataset' }).should('exist')
            cy.findByRole('button', { name: 'Publish Dataset' }).should('exist')
          })
        })
    })
    it('successfully publishes a draft dataset and the parent collection', () => {
      const timestamp = new Date().valueOf()
      const uniqueCollectionId = `test-publish-collection-${timestamp}`
      cy.wrap(CollectionHelper.create(uniqueCollectionId))
        .its('id')
        .then((collectionId: string) => {
          cy.wrap(DatasetHelper.create(collectionId))
            .its('persistentId')
            .then((persistentId: string) => {
              cy.visit(
                `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
              )
              cy.findByText('Draft').should('exist')
              cy.findByRole('button', { name: 'Publish Dataset' }).should('exist').click()
              cy.findByRole('button', { name: 'Publish' }).should('exist')
              cy.findByRole('button', { name: 'Publish' }).click()

              cy.findByRole('button', { name: 'Continue' }).should('exist').click()
              cy.findByText('Version 1.0').should('exist')
              cy.findByText('Draft').should('not.exist')
              cy.contains('This draft version needs to be published').should('not.exist')
            })
        })
    })
    it('successfully publishes a draft dataset', () => {
      cy.wrap(DatasetHelper.create())
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )
          cy.findByText('Draft').should('exist')
          cy.findByRole('button', { name: 'Publish Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Publish' }).should('exist')
          cy.findByRole('button', { name: 'Publish' }).click()

          cy.findByRole('button', { name: 'Continue' }).should('exist').click()
          cy.findByText('Version 1.0').should('exist')
          cy.findByText('Draft').should('not.exist')
          cy.contains('This draft version needs to be published').should('not.exist')
        })
    })
    it('successfully publishes a Major Version update', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.findByText('Version 1.0').should('exist')
          cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Metadata' }).should('exist').click()
          cy.findByLabelText(/^Title/i).type('New Title', { force: true })
          cy.findAllByText(/Save Changes/i)
            .should('exist')
            .first()
            .click({
              force: true
            })
          cy.findByRole('button', { name: 'Publish Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Publish' }).should('exist').click({ force: true })
          cy.findByText('Minor Release (1.1)')
          cy.findByText('Major Release (2.0)').should('exist').click()
          cy.findByRole('button', { name: 'Continue' }).should('exist').click()
          cy.findByText('Version 2.0').should('exist')
        })
    })
    it('successfully publishes a Minor Version update', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.findByText('Version 1.0').should('exist')
          cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Metadata' }).should('exist').click()
          cy.findByLabelText(/^Title/i).type('New Title', { force: true })
          cy.findAllByText(/Save Changes/i)
            .should('exist')
            .first()
            .click({
              force: true
            })
          cy.findByRole('button', { name: 'Publish Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Publish' }).should('exist').click()
          cy.findByRole('button', { name: 'Continue' }).should('exist').click()
          cy.findByText('Version 1.1').should('exist')
        })
    })
    it('successfully publishes a Current Version update', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.findByText('Version 1.0').should('exist')
          cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Metadata' }).should('exist').click()
          cy.findByLabelText(/^Title/i).type('New Title', { force: true })
          cy.findAllByText(/Save Changes/i)
            .should('exist')
            .first()
            .click({
              force: true
            })
          cy.findByRole('button', { name: 'Publish Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Publish' }).should('exist').click({ force: true })
          cy.findByText(/Update Current Version/)
            .should('exist')
            .click()
          cy.findByRole('button', { name: 'Continue' }).should('exist').click()
          cy.findByText('Version 1.0').should('exist')
        })
    })

    it('successfully loads a published dataset when the user is not authenticated', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          TestsUtils.logout()
          cy.wait(1500) // Wait for the dataset to be published
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)

          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')

            cy.findByRole('button', { name: 'Edit Dataset' }).should('not.exist')
            cy.findByRole('button', { name: 'Publish Dataset' }).should('not.exist')
            cy.findByRole('button', { name: 'Upload Files' }).should('not.exist')
            cy.findByText('Metadata').should('exist')
            cy.findByText('Files').should('exist')
          })
        })
    })

    it('shows export metadata on the dataset page for admin draft, admin latest published, and guest latest published views', () => {
      cy.wrap(DatasetHelper.create()).then((draftDataset) => {
        visitDatasetMetadataTabAndAssertExportMetadata(draftDataset.persistentId, true, DRAFT_PARAM)
      })

      cy.wrap(DatasetHelper.createAndPublish())
        .its('persistentId')
        .then((persistentId: string) => {
          visitDatasetMetadataTabAndAssertExportMetadata(persistentId, true)

          TestsUtils.logout()
          visitDatasetMetadataTabAndAssertExportMetadata(persistentId, true)
        })
    })

    it('hides export metadata on the dataset page for older published versions', () => {
      cy.wrap(DatasetHelper.createWithFileAndPublish(FileHelper.create()), { timeout: 6000 })
        .then((dataset) => {
          if (!dataset.file) {
            throw new Error('Expected created dataset to include a file')
          }

          return cy.wrap(
            FileHelper.addLabel(dataset.file.id, []).then(async () => {
              await DatasetHelper.publish(dataset.persistentId)
              return dataset.persistentId
            })
          )
        })
        .then((persistentId) => {
          visitDatasetMetadataTabAndAssertExportMetadata(persistentId, false, '1.0')

          TestsUtils.logout()
          visitDatasetMetadataTabAndAssertExportMetadata(persistentId, false, '1.0')
        })
    })

    it('shows dataset reviews for a dataset with a published local review dataset', () => {
      const timestamp = new Date().valueOf()
      const collectionAlias = `dataset-reviews-${timestamp}`
      const targetDatasetTitle = `Dataset with Review ${timestamp}`
      const reviewDatasetTitle = `Review of Dataset ${timestamp}`

      cy.then(() => DatasetReviewHelper.ensureReviewMetadataBlocksExist())
      cy.task('replaceSolrSchemaWithDataverseGeneratedSchema')
      REVIEW_SOLR_SCHEMA_FIELD_NAMES.forEach((fieldName) => {
        cy.task('solrSchemaFieldExists', fieldName).should('equal', true)
      })

      cy.then(() =>
        CollectionHelper.create(collectionAlias).then(async (collection) => {
          await DatasetReviewHelper.ensureReviewDatasetTypeExists()
          await DatasetReviewHelper.allowReviewDatasetTypeInCollection(collectionAlias)

          if (!collection.isReleased) {
            await CollectionHelper.publish(collection.id)
          }
        })
      )

      cy.then(
        {
          timeout: 45_000
        },
        () =>
          DatasetHelper.createWithTitle(targetDatasetTitle, collectionAlias).then(
            async (target) => {
              await DatasetHelper.publish(target.persistentId)
              const review = await DatasetReviewHelper.createReviewDataset(
                collectionAlias,
                target.persistentId,
                reviewDatasetTitle
              )
              await DatasetHelper.publish(review.persistentId)
              const indexedReview = await DatasetReviewHelper.waitForDatasetReview(
                target.persistentId,
                Number(review.id)
              )

              return { target, indexedReview }
            }
          )
      ).then(({ target, indexedReview }) => {
        cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${target.persistentId}`)

        cy.findByText('Dataset Reviews').should('exist')
        cy.findByRole('link', { name: reviewDatasetTitle })
          .should('exist')
          .and(
            'have.attr',
            'href',
            `/modern/datasets?persistentId=${encodeURIComponent(indexedReview.persistentId)}`
          )
      })
    })

    it('redirects to login when the user is not authenticated and tries to access a draft', () => {
      cy.wrap(DatasetHelper.create())
        .its('persistentId')
        .then((persistentId: string) => {
          TestsUtils.logout()
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.get('#username', { timeout: 10_000 }).should('exist')
        })
    })

    describe('draft access', () => {
      const DRAFT_VERSION_REQUEST = /\/datasets\/:persistentId\/versions\/(:|%3A)draft\?/
      const NOT_AUTHORIZED_HEADING = 'Not Authorized'
      const NOT_AUTHORIZED_TEXT = 'You are not authorized to view this page.'
      const VERSION_NOT_FOUND_TEXT = 'Version :draft was not found. This is version 1.0.'

      const rejectDraftRequestWith = (statusCode: number) => {
        cy.intercept('GET', DRAFT_VERSION_REQUEST, {
          statusCode,
          body: { status: 'ERROR', message: 'User is not permitted to perform requested action.' }
        })
      }

      const visitDraft = (persistentId: string) =>
        cy.visit(
          `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
        )

      const createPublishedWithDraft = (publishedTitle: string, draftTitle: string) =>
        cy.wrap(
          DatasetHelper.createWithTitle(publishedTitle).then(async (dataset) => {
            await DatasetHelper.publish(dataset.persistentId)
            await DatasetHelper.createDraftWithTitle(dataset.persistentId, draftTitle)
            return dataset
          }),
          { timeout: 30_000 }
        )

      it('redirects an anonymous user to login and returns to the draft when a published version exists', () => {
        const publishedTitle = faker.lorem.sentence()
        const draftTitle = faker.lorem.sentence()
        createPublishedWithDraft(publishedTitle, draftTitle)
          .its('persistentId')
          .then((persistentId: string) => {
            TestsUtils.logout()
            visitDraft(persistentId)

            cy.get('#username', { timeout: 10_000 }).should('exist')
            TestsUtils.enterCredentialsInKeycloak()

            cy.location('search', { timeout: 30_000 }).should('contain', `version=${DRAFT_PARAM}`)
            cy.findByRole('heading', { name: draftTitle }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('exist')
          })
      })

      it('returns to the requested draft after the anonymous user logs in', () => {
        const draftTitle = faker.lorem.sentence()
        cy.wrap(DatasetHelper.createWithTitle(draftTitle))
          .its('persistentId')
          .then((persistentId: string) => {
            TestsUtils.logout()
            visitDraft(persistentId)
            TestsUtils.enterCredentialsInKeycloak()

            cy.location('search', { timeout: 30_000 }).should('contain', `version=${DRAFT_PARAM}`)
            cy.findByRole('heading', { name: draftTitle }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('exist')
          })
      })

      it('shows the Not Authorized alert to a logged in user without access to a draft-only dataset', () => {
        cy.wrap(DatasetHelper.create())
          .its('persistentId')
          .then((persistentId: string) => {
            rejectDraftRequestWith(401)
            visitDraft(persistentId)

            cy.findByTestId('not-authorized-container').within(() => {
              cy.findByRole('alert')
                .should('contain.text', NOT_AUTHORIZED_HEADING)
                .and('contain.text', NOT_AUTHORIZED_TEXT)
            })
            cy.findByTestId('not-found-page').should('not.exist')
            cy.get('.breadcrumb').should('not.exist')
          })
      })

      it('hides the published dataset and shows Not Authorized to a logged in user without draft access', () => {
        const publishedTitle = faker.lorem.sentence()
        const draftTitle = faker.lorem.sentence()
        createPublishedWithDraft(publishedTitle, draftTitle)
          .its('persistentId')
          .then((persistentId: string) => {
            rejectDraftRequestWith(401)
            visitDraft(persistentId)

            cy.findByRole('heading', { name: publishedTitle }).should('not.exist')
            cy.contains('[role="alert"]', NOT_AUTHORIZED_HEADING).should('exist')
            cy.findByTestId('not-authorized-container').should('contain.text', NOT_AUTHORIZED_TEXT)
            cy.findByRole('heading', { name: draftTitle }).should('not.exist')
            cy.contains('[role="alert"]', VERSION_NOT_FOUND_TEXT).should('not.exist')
          })
      })

      it('shows the published version with the version-not-found alert when the dataset has no draft', () => {
        const publishedTitle = faker.lorem.sentence()
        cy.wrap(
          DatasetHelper.createWithTitle(publishedTitle).then((dataset) =>
            DatasetHelper.publish(dataset.persistentId)
          )
        )
          .its('persistentId')
          .then((persistentId: string) => {
            visitDraft(persistentId)

            cy.findByRole('heading', { name: publishedTitle }).should('exist')
            cy.contains('[role="alert"]', VERSION_NOT_FOUND_TEXT).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('not.exist')
            cy.findByText(NOT_AUTHORIZED_HEADING).should('not.exist')
          })
      })

      it('does not label a server error on the draft as Not Authorized', () => {
        cy.wrap(DatasetHelper.create())
          .its('persistentId')
          .then((persistentId: string) => {
            rejectDraftRequestWith(500)
            visitDraft(persistentId)

            cy.findByTestId('not-found-page').should('exist')
            cy.findByText(NOT_AUTHORIZED_HEADING).should('not.exist')
          })
      })
    })

    it('successfully loads a dataset when passing the id and version', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=1.0`)

          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('not.exist')
            cy.findByText(DatasetLabelValue.UNPUBLISHED).should('not.exist')
            cy.findByText('Version 1.0').should('exist')
          })
        })
    })

    it('loads the latest version of the dataset when passing a wrong version', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.publish(dataset.persistentId)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=2.0`)

          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')

            cy.findByText(DatasetLabelValue.DRAFT).should('not.exist')
            cy.findByText('Version 1.0').should('exist')
          })
        })
    })

    it('loads page not found when passing a wrong persistentId', () => {
      cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=doi:10.5072/FK2/WRONG`)
      cy.findByTestId('not-found-page').should('exist')
    })

    it('successfully loads a dataset using a privateUrlToken', () => {
      cy.wrap(DatasetHelper.create().then((dataset) => DatasetHelper.createPrivateUrl(dataset.id)))
        .its('token')
        .then((token: string) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?privateUrlToken=${token}`)

          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('exist')
            cy.findByText(DatasetLabelValue.UNPUBLISHED).should('exist')
          })
        })
    })

    it('successfully loads a dataset using a privateUrlToken with anonymized fields', () => {
      cy.wrap(
        DatasetHelper.create().then((dataset) =>
          DatasetHelper.createPrivateUrlAnonymized(dataset.id)
        )
      )
        .its('token')
        .then((token: string) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?privateUrlToken=${token}`)

          cy.fixture('dataset-finch1.json').then((dataset: Dataset) => {
            cy.findByRole('heading', {
              name: dataset.datasetVersion.metadataBlocks.citation.fields[0].value
            }).should('exist')
            cy.findByText(DatasetLabelValue.DRAFT).should('exist')
            cy.findByText(DatasetLabelValue.UNPUBLISHED).should('exist')

            cy.findAllByText('withheld').should('exist')
          })
        })
    })

    it('successfully loads a dataset deaccessioned', () => {
      cy.wrap(DatasetHelper.create())
        // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
        .then((dataset) => Promise.all([dataset, DatasetHelper.publish(dataset.persistentId)]))
        .then((response: [DatasetResponse, { status: string; persistentId: string }]) => {
          const [dataset] = response
          return cy
            .wait(2500)
            .then(() => Promise.all([dataset, DatasetHelper.deaccession(dataset.id)]))
        })
        .then(([dataset]: [DatasetResponse, { status: string }]) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${dataset.persistentId}`)

          cy.findByText(DatasetLabelValue.DEACCESSIONED).should('exist')
        })
    })

    it('loads correctly the breadcrumbs when the dataset is part of a subcollection', () => {
      cy.wrap(
        CollectionHelper.create('subcollection').then((collection) =>
          DatasetHelper.create(collection.id)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Root').should('exist')
          cy.findByRole('link', { name: 'Scientific Research' }).should('exist').click()

          cy.findAllByText('Scientific Research').should('exist')
        })
    })

    it('successfully loads the delete dataset page', () => {
      cy.wrap(DatasetHelper.create())
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByRole('button', { name: 'Edit Dataset' }).should('exist').click()
          cy.findByRole('button', { name: 'Delete Dataset' }).should('exist').click()
          cy.findByText(/Are you sure you want to delete this dataset\?/i).should('exist')
          cy.findByRole('button', { name: 'Delete' }).should('exist').click()
          cy.findByText(/The dataset has been deleted./i).should('exist')
        })
    })

    it('shows the assigned guestbook and opens the preview modal from the dataset page', () => {
      const guestbookName = `Guestbook ${faker.datatype.uuid()}`

      cy.wrap(DatasetHelper.create()).then((dataset) => {
        cy.wrap(
          GuestbookHelper.createAndGetByName(guestbookName).then(async (guestbook) => {
            await GuestbookHelper.assignToDataset(Number(dataset.id), guestbook.id)
            return { dataset, guestbook }
          })
        ).then(({ dataset, guestbook }) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${dataset.persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByRole('tab', { name: /Terms and Guestbook/ }).click()
          cy.findByTestId('dataset-terms-guestbook-accordion-header')
            .should('have.text', 'Guestbook')
            .click()
          cy.findByTestId('dataset-terms-guestbook-accordion-body').should(
            'contain.text',
            'The following guestbook will prompt a user to provide additional information when downloading a file.'
          )
          cy.findByTestId('dataset-guestbook-name').should('contain.text', guestbook.name)
          cy.findByRole('button', { name: 'Preview Guestbook' }).click()

          cy.findByRole('dialog')
            .should('be.visible')
            .within(() => {
              cy.findByText(guestbook.name).should('exist')
              cy.findByText('Account Information').should('exist')
            })
        })
      })
    })
  })

  describe('Visualizing the Files Tab', () => {
    it('successfully loads the files tab', () => {
      cy.wrap(DatasetHelper.create())
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          cy.findByText('There are no files in this dataset.').should('exist')
        })
    })

    it('successfully loads the files tab with files', () => {
      cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(3)), { timeout: 5000 })
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('3 Files').should('exist')
          } else {
            cy.findByText('1 to 3 of 3 Files').should('exist')
          }
          cy.findByText('blob').should('exist')
          cy.findByText('blob-1').should('exist')
          cy.findByText('blob-2').should('exist')
        })
    })

    if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
      it('loads next files when scrolling to the bottom of the Files list - FILES_TAB_INFINITE_SCROLL_ENABLED', () => {
        cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(30)), { timeout: 20000 })
          .its('persistentId')
          .then((persistentId: string) => {
            cy.visit(
              `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
            )

            cy.findByText('Files').should('exist')

            cy.findByRole('button', { name: /Sort/ }).click({ force: true })
            cy.findByText('Name (A-Z)').should('exist').click({ force: true })

            cy.findByText('10 of 30 Files displayed').should('exist')
            cy.findByText('blob').should('exist')
            cy.findByText('blob-17').should('exist')

            cy.findByTestId('scrollable-files-container').as('scrollableFilesContainer')
            cy.get('@scrollableFilesContainer').scrollTo('bottom')

            cy.findByText('20 of 30 Files displayed').should('exist')
            cy.findByText('blob-18').should('exist')
            cy.findByText('blob-26').should('exist')
          })
      })
    } else {
      it('navigates to the next page of files', () => {
        cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(30)), { timeout: 20000 })
          .its('persistentId')
          .then((persistentId: string) => {
            cy.visit(
              `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
            )

            cy.findByText('Files').should('exist')

            cy.findByRole('button', { name: /Sort/ }).click({ force: true })
            cy.findByText('Name (A-Z)').should('exist').click({ force: true })

            cy.findByText('1 to 10 of 30 Files').should('exist')
            cy.findByText('blob').should('exist')
            cy.findByText('blob-17').should('exist')

            cy.findByText('Next').click({ force: true })

            cy.findByText('11 to 20 of 30 Files').should('exist')
            cy.findByText('blob-18').should('exist')
            cy.findByText('blob-26').should('exist')

            cy.findByText('Previous').click({ force: true })

            cy.findByText('1 to 10 of 30 Files').should('exist')
            cy.findByText('blob').should('exist')
            cy.findByText('blob-17').should('exist')
          })
      })
    }

    it('successfully loads the action buttons when the user is logged in as owner', () => {
      cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(3)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          cy.findByText('Upload Files').should('exist')
          cy.get('#edit-files-menu').should('exist')
          cy.findAllByRole('button', { name: 'Access File' }).should('exist')
          cy.findAllByRole('button', { name: 'File Options' }).should('exist')
        })
    })

    it('does not load the action buttons when the user is not logged in as owner', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(3)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published
          TestsUtils.logout()

          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)

          cy.findByText('Files').should('exist')

          cy.findByText('Upload Files').should('not.exist')
          cy.get('#edit-files-menu').should('not.exist')
          cy.findAllByRole('button', { name: 'Access File' }).should('exist')
          cy.findAllByRole('button', { name: 'File Options' }).should('not.exist')
        })
    })

    it('loads the restricted files when the user is logged in as owner', () => {
      cy.wrap(DatasetHelper.createWithFiles(FileHelper.createManyRestricted(1)))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          cy.findByText('Restricted File Icon').should('not.exist')
          cy.findByText('Restricted with access Icon').should('exist')
          cy.findByRole('button', { name: 'Access File' }).as('accessButton')
          cy.get('@accessButton').should('be.visible')
          // TODO: replace the hard-coded wait with the pipe() method?
          // see https://www.cypress.io/blog/2019/01/22/when-can-the-test-click
          cy.wait(500) // wait for the event handler to attach to the button
          cy.get('@accessButton').click()
          cy.findByText('Restricted with Access Granted').should('exist')

          cy.findByRole('button', { name: 'File Options' }).should('exist').click()
          cy.findByText('Unrestrict').should('exist')
        })
    })

    it('loads the restricted files when the user is not logged in as owner', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createManyRestricted(1)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published

          TestsUtils.logout()

          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)

          cy.wait(1500) // Wait for the files to be loaded

          cy.findByText('Files').should('exist')

          cy.findByText('Restricted with access Icon').should('not.exist')
          cy.findByText('Restricted File Icon').should('exist')

          //  use alias below to avoid a timing error
          cy.findByRole('button', { name: 'Access File' }).as('accessButton')
          cy.get('@accessButton').should('exist')
          cy.get('@accessButton').click()
          // cy.findByText(new RegExp('^Restricted$', 'i')).should('exist')
          cy.findByText('Restricted', { exact: true }).should('exist')
        })
    })

    it('loads the embargoed files', () => {
      const utcDate = moment.utc().startOf('day').add(100, 'years')
      const expectedDate = utcDate.toISOString().split('T')[0]

      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(1)).then((dataset) =>
          DatasetHelper.embargoFiles(
            dataset.persistentId,
            [dataset.files ? dataset.files[0].id : 0],
            expectedDate
          )
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the files to be embargoed

          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.wait(1500) // Wait for the files to be loaded

          cy.findByText('Files').should('exist')

          cy.findByText(/Deposited/).should('exist')
          cy.findByText(`Draft: will be embargoed until`).should('exist')
          cy.findByTestId('embargo-date').should('have.text', expectedDate)

          cy.get('#edit-files-menu').should('exist')

          cy.findByRole('button', { name: 'Access File' }).as('accessButton')
          cy.get('@accessButton').should('exist')
          cy.get('@accessButton').click()
          cy.findByText('Embargoed').should('exist')
        })
    })

    it('applies filters to the Files Table in the correct order', () => {
      const files = [
        FileHelper.create('csv', {
          description: 'Some description',
          categories: ['category'],
          restrict: 'true',
          tabIngest: 'false'
        }),
        FileHelper.create('csv', {
          description: 'Some description',
          restrict: 'true',
          tabIngest: 'false'
        }),
        FileHelper.create('csv', {
          description: 'Some description',
          categories: ['category'],
          tabIngest: 'false'
        }),
        FileHelper.create('txt', {
          description: 'Some description',
          categories: ['category'],
          restrict: 'true'
        }),
        FileHelper.create('csv', {
          description: 'Some description',
          categories: ['category'],
          restrict: 'true',
          tabIngest: 'false'
        }),
        FileHelper.create('csv', {
          description: 'Some description',
          categories: ['category'],
          restrict: 'true',
          tabIngest: 'false'
        })
      ]
      cy.wrap(DatasetHelper.createWithFiles(files))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('6 Files').should('exist')
          } else {
            cy.findByText('1 to 6 of 6 Files').should('exist')
          }

          cy.findByText('blob').should('exist')
          cy.findByText('blob-1').should('exist')
          cy.findByText('blob-2').should('exist')
          cy.findByText('blob-3').should('exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')

          cy.findByLabelText('Search').type('blob-{enter}', { force: true })

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('5 Files').should('exist')
          } else {
            cy.findByText('1 to 5 of 5 Files').should('exist')
          }

          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('exist')
          cy.findByText('blob-2').should('exist')
          cy.findByText('blob-3').should('exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')

          cy.findByRole('button', { name: 'File Tags: All' }).click({ force: true })
          cy.findByText('Category (4)').should('exist').click({ force: true })

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('4 Files').should('exist')
          } else {
            cy.findByText('1 to 4 of 4 Files').should('exist')
          }
          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('exist')
          cy.findByText('blob-3').should('exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')

          cy.findByRole('button', { name: 'Access: All' }).click({ force: true })
          cy.findByText('Restricted (3)').should('exist').click({ force: true })

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('3 Files').should('exist')
          } else {
            cy.findByText('1 to 3 of 3 Files').should('exist')
          }

          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('not.exist')
          cy.findByText('blob-3').should('exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')

          cy.findByRole('button', { name: 'File Type: All' }).click({ force: true })
          cy.findByText('Comma Separated Values (2)').should('exist').click({ force: true })

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('2 Files').should('exist')
          } else {
            cy.findByText('1 to 2 of 2 Files').should('exist')
          }

          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('not.exist')
          cy.findByText('blob-3').should('not.exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')

          cy.findByRole('button', { name: /Sort/ }).click({ force: true })
          cy.findByText('Name (Z-A)').should('exist').click({ force: true })

          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('not.exist')
          cy.findByText('blob-3').should('not.exist')
          cy.get('table > tbody > tr').eq(0).should('contain', 'blob-5')
          cy.get('table > tbody > tr').eq(1).should('contain', 'blob-4')

          cy.findByLabelText('Search').clear().type('blob-5{enter}', { force: true })

          cy.findByText('1 File').should('exist')
          cy.findByText('blob').should('not.exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('not.exist')
          cy.findByText('blob-3').should('not.exist')
          cy.findByText('blob-4').should('not.exist')
          cy.findByText('blob-5').should('exist')

          cy.findByLabelText('Search').clear().type('{enter}', { force: true })

          if (FILES_TAB_INFINITE_SCROLL_ENABLED) {
            cy.findByText('3 Files').should('exist')
          } else {
            cy.findByText('1 to 3 of 3 Files').should('exist')
          }

          cy.findByText('blob').should('exist')
          cy.findByText('blob-1').should('not.exist')
          cy.findByText('blob-2').should('not.exist')
          cy.findByText('blob-3').should('not.exist')
          cy.findByText('blob-4').should('exist')
          cy.findByText('blob-5').should('exist')
        })
    })

    it('shows the thumbnail for a file', () => {
      FileHelper.createImage()
        .then((fileData) => cy.wrap(DatasetHelper.createWithFiles([fileData])))
        .its('persistentId')
        .then((persistentId: string) => {
          cy.visit(
            `${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}&version=${DRAFT_PARAM}`
          )

          cy.findByText('Files').should('exist')

          cy.findByAltText('blob').should('exist')
        })
    })
  })

  describe('Downloading files', () => {
    it('downloads a single-file dataset using Download File and the single-file download API', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(1)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500)
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.wait(1500)

          cy.findByText('Files').should('exist')

          cy.intercept('POST', '**/access/datafile/**').as('singleFileDownload')
          cy.intercept('POST', '**/access/dataset/**').as('datasetZipDownload')

          cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })
          cy.findByRole('button', { name: /^Download File/ })
            .should('exist')
            .click({ force: true })

          cy.wait('@singleFileDownload')
          cy.get('@datasetZipDownload.all').should('have.length', 0)
          cy.findByText('Your download has started.').should('exist')
        })
    })

    it('downloads the dataset', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(2)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.wait(1500) // Wait for the page to load

          cy.findByText('Files').should('exist')

          cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })

          cy.findByRole('button', { name: /Original Format ZIP/ })
            .should('exist')
            .click({ force: true })

          cy.findByText('Your download has started.').should('exist')
        })
    })

    it('downloads the dataset as a guest', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(2)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          TestsUtils.logout()
          cy.wait(1500) // Wait for the dataset to be published and the session to clear
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.wait(1500) // Wait for the page to load

          cy.findByText('Files').should('exist')

          cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })

          cy.findByRole('button', { name: /Original Format ZIP/ })
            .should('exist')
            .click({ force: true })

          cy.findByText('Your download has started.').should('exist')
          cy.reload()

          cy.findAllByText('1 Downloads').should('exist')
        })
    })

    it('downloads the dataset directly for dataset editors even when a guestbook is assigned', () => {
      const guestbookName = `Guestbook ${faker.datatype.uuid()}`

      cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(2))).then(async (dataset) => {
        await TestsUtils.waitForNoLocks(dataset.persistentId)
        cy.wrap(
          GuestbookHelper.createAndGetByName(guestbookName).then(async (guestbook) => {
            await GuestbookHelper.assignToDataset(Number(dataset.id), guestbook.id)
            await DatasetHelper.publish(dataset.persistentId)

            return dataset
          })
        ).then((publishedDataset) => {
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${publishedDataset.persistentId}`)
          cy.wait(1500) // Wait for the page to load

          cy.findByText('Files').should('exist')
          cy.window().then((window) => {
            cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
          })
          cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })
          cy.findByRole('button', { name: /Original Format ZIP/ })
            .should('exist')
            .click({ force: true })

          cy.get('@anchorClick').should('have.been.calledOnce')
          cy.findByRole('dialog').should('not.exist')
          cy.findByText('Your download has started.').should('exist')
        })
      })
    })

    it('opens the guestbook modal for guests when downloading a dataset with an assigned guestbook', () => {
      const guestbookName = `Guestbook ${faker.datatype.uuid()}`

      cy.wrap(DatasetHelper.createWithFiles(FileHelper.createMany(2))).then(async (dataset) => {
        await TestsUtils.waitForNoLocks(dataset.persistentId)
        cy.wrap(
          GuestbookHelper.createAndGetByName(guestbookName).then(async (guestbook) => {
            await GuestbookHelper.assignToDataset(Number(dataset.id), guestbook.id)
            await DatasetHelper.publish(dataset.persistentId)

            return dataset
          })
        ).then((publishedDataset) => {
          TestsUtils.logout()
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${publishedDataset.persistentId}`)
          cy.wait(1500)

          cy.findByText('Files').should('exist')
          cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })
          cy.findByRole('button', { name: /Original Format ZIP/ })
            .should('exist')
            .click({ force: true })

          cy.findByRole('dialog').should('be.visible')
          cy.findByRole('dialog').find('.modal-title').should('contain.text', 'Dataset Terms')
          cy.findByLabelText(/name/i).should('be.enabled')
          cy.findByLabelText(/email/i).should('be.enabled')
        })
      })
    })

    it('opens the custom terms modal for guests when downloading a dataset with custom terms and no guestbook', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(2)).then(async (dataset) => {
          await TestsUtils.waitForNoLocks(dataset.persistentId)
          await DatasetHelper.setCustomTermsOfUse(dataset.id, {
            termsOfUse: 'These are custom terms of use for testing'
          })
          await DatasetHelper.publish(dataset.persistentId)
          return dataset
        })
      ).then((dataset) => {
        TestsUtils.logout()
        cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${dataset.persistentId}`)
        cy.wait(1500)

        cy.findByText('Files').should('exist')
        cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })
        cy.findByRole('button', { name: /Original Format ZIP/ })
          .should('exist')
          .click({ force: true })

        cy.findByRole('dialog').should('be.visible')
        cy.findByRole('dialog').find('.modal-title').should('contain.text', 'Dataset Terms')
        // Guestbook fields should not be visible since there is no guestbook
        cy.findByLabelText(/name/i).should('not.exist')
        cy.findByLabelText(/email/i).should('not.exist')
      })
    })

    it('downloads the dataset directly for editors even when custom terms exist without a guestbook', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(2)).then(async (dataset) => {
          await TestsUtils.waitForNoLocks(dataset.persistentId)
          await DatasetHelper.setCustomTermsOfUse(dataset.id, {
            termsOfUse: 'These are custom terms of use for testing'
          })
          await DatasetHelper.publish(dataset.persistentId)
          return dataset
        })
      ).then((dataset) => {
        cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${dataset.persistentId}`)
        cy.wait(1500)

        cy.findByText('Files').should('exist')
        cy.window().then((window) => {
          cy.stub(window.HTMLAnchorElement.prototype, 'click').as('anchorClick')
        })
        cy.findByRole('button', { name: 'Access Dataset' }).should('exist').click({ force: true })
        cy.findByRole('button', { name: /Original Format ZIP/ })
          .should('exist')
          .click({ force: true })

        cy.get('@anchorClick').should('have.been.calledOnce')
        cy.findByRole('dialog').should('not.exist')
        cy.findByText('Your download has started.').should('exist')
      })
    })

    it('downloads a file', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(1)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        )
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the dataset to be published
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.wait(1500) // Wait for the page to load

          cy.findByText('Files').should('exist')

          cy.findByRole('button', { name: 'Access File' }).as('accessButton')
          cy.get('@accessButton').should('be.visible')
          cy.wait(500) // wait for the event handler to attach to the button, see https://www.cypress.io/blog/2019/01/22/when-can-the-test-click
          cy.get('@accessButton').click()

          cy.findByText('Plain Text').should('exist').click()
          cy.reload()

          cy.findByText('1 Downloads').should('exist')
        })
    })

    it('downloads multiple files', () => {
      cy.wrap(
        DatasetHelper.createWithFiles(FileHelper.createMany(3)).then((dataset) =>
          DatasetHelper.publish(dataset.persistentId)
        ),
        { timeout: 30_000 }
      )
        .its('persistentId')
        .then((persistentId: string) => {
          cy.wait(1500) // Wait for the page to load
          cy.visit(`${FRONTEND_BASE_PATH}/datasets?persistentId=${persistentId}`)
          cy.wait(1500) // Wait for the page to load

          cy.findByText('Files').should('exist')

          cy.get('table > thead > tr > th > input[type=checkbox]').click()

          cy.intercept({
            method: 'GET',
            pathname: '**/access/datafiles/*',
            query: { format: 'original', gbrecs: 'true' }
          }).as('selectedFilesArchive')

          cy.get('#download-files').should('exist').click({ force: true })

          cy.findByText('Original Format').should('exist').click()
          // Refresh only after the signed archive transfer completes, not just the URL request.
          cy.wait('@selectedFilesArchive').then(({ response }) => {
            expect(response?.statusCode).to.equal(200)
            expect(response?.headers['content-type']).to.match(/^application\/zip\b/i)
            expect(response?.headers['content-disposition']).to.match(/^attachment\b/i)
          })
          cy.reload()

          cy.findAllByText('1 Downloads').should('have.length', 3)
        })
    })
  })
})
