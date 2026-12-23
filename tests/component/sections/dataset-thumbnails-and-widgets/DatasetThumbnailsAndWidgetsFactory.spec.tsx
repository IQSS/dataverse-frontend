import { Link, useLocation } from 'react-router-dom'
import { Dataset } from '@/dataset/domain/models/Dataset'
import { DatasetJSDataverseRepository } from '@/dataset/infrastructure/repositories/DatasetJSDataverseRepository'
import { DatasetThumbnailsAndWidgetsFactory } from '@/sections/dataset-thumbnails-and-widgets/DatasetThumbnailsAndWidgetsFactory'
import { QueryParamKey, Route } from '@/sections/Route.enum'
import {
  DatasetMother,
  DatasetPermissionsMother,
  DatasetVersionMother
} from '@tests/component/dataset/domain/models/DatasetMother'

const firstPid = 'doi:10.5072/FK2/THUMBNAIL-A'
const secondPid = 'doi:10.5072/FK2/THUMBNAIL-B'
const firstTitle = 'First dataset thumbnail editor'
const secondTitle = 'Second dataset thumbnail editor'
const pngFixture = 'tests/component/fixtures/images/harvard_uni.png'

function editorUrl(persistentId: string) {
  return `${Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS}?${new URLSearchParams({
    [QueryParamKey.PERSISTENT_ID]: persistentId,
    [QueryParamKey.VERSION]: '1.0'
  }).toString()}`
}

function editableDataset(id: number, persistentId: string, title: string) {
  return DatasetMother.create({
    id,
    persistentId,
    version: DatasetVersionMother.createDraftAsLatestVersion({
      title,
      someDatasetVersionHasBeenReleased: true
    }),
    permissions: DatasetPermissionsMother.createWithAllAllowed(),
    locks: [],
    alerts: []
  })
}

function FactoryHarness() {
  const location = useLocation()
  return (
    <>
      <output aria-label="Current location">{`${location.pathname}${location.search}`}</output>
      <Link to={editorUrl(secondPid)}>Open the second dataset</Link>
      {location.pathname === Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS ? (
        DatasetThumbnailsAndWidgetsFactory.create()
      ) : (
        <h1>Destination</h1>
      )}
    </>
  )
}

describe('DatasetThumbnailsAndWidgetsFactory', () => {
  let getDataset: sinon.SinonStub
  let uploadThumbnail: sinon.SinonStub

  beforeEach(() => {
    cy.setLanguage('en')
    getDataset = cy.stub(DatasetJSDataverseRepository.prototype, 'getByPersistentId')
    cy.stub(DatasetJSDataverseRepository.prototype, 'getThumbnail').resolves(undefined)
    cy.stub(DatasetJSDataverseRepository.prototype, 'getThumbnailCandidates').resolves([])
    uploadThumbnail = cy.stub(DatasetJSDataverseRepository.prototype, 'uploadThumbnail').resolves()
  })

  it('shows not-found without an editor or writes when the URL has no persistent ID', () => {
    const setThumbnailFromFile = cy
      .stub(DatasetJSDataverseRepository.prototype, 'setThumbnailFromFile')
      .resolves()
    const deleteThumbnail = cy
      .stub(DatasetJSDataverseRepository.prototype, 'deleteThumbnail')
      .resolves()
    cy.mountAuthenticated(<FactoryHarness />, [Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS])

    cy.findByTestId('not-found-page').should('be.visible')
    cy.findByRole('tab').should('not.exist')
    cy.findByLabelText('Upload thumbnail').should('not.exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('not.exist')
    cy.wrap(getDataset).should('not.have.been.called')
    cy.wrap(uploadThumbnail).should('not.have.been.called')
    cy.wrap(setThumbnailFromFile).should('not.have.been.called')
    cy.wrap(deleteThumbnail).should('not.have.been.called')
  })

  it('keeps a late first response out of the second editor and saves only to the second dataset', () => {
    const firstRead = Promise.withResolvers<Dataset>()
    const first = editableDataset(41, firstPid, firstTitle)
    const second = editableDataset(42, secondPid, secondTitle)
    getDataset.withArgs(firstPid).returns(firstRead.promise)
    getDataset.withArgs(secondPid).resolves(second)
    cy.mountAuthenticated(<FactoryHarness />, [editorUrl(firstPid)])

    cy.findByRole('link', { name: 'Open the second dataset' }).click()
    cy.contains('p.lead', secondTitle).should('be.visible')
    cy.then(() => firstRead.resolve(first))
    cy.contains('p.lead', secondTitle).should('be.visible')
    cy.contains('p.lead', firstTitle).should('not.exist')
    cy.findByLabelText('Upload thumbnail').selectFile(pngFixture)
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled').click()
    cy.findByRole('heading', { name: 'Destination' }).should('be.visible')
    cy.wrap(uploadThumbnail).should('have.been.calledOnce')
    cy.wrap(uploadThumbnail).its('firstCall.args.0').should('equal', second.id)
    cy.findByLabelText('Current location').should(($location) => {
      const returned = new URL($location.text(), 'https://frontend.example.org')
      expect(returned.searchParams.get(QueryParamKey.PERSISTENT_ID)).to.equal(secondPid)
      expect(returned.searchParams.get(QueryParamKey.VERSION)).to.equal('1.0')
    })
  })

  it('does not retain the first dataset editor when loading the next dataset fails', () => {
    getDataset.withArgs(firstPid).resolves(editableDataset(41, firstPid, firstTitle))
    getDataset.withArgs(secondPid).rejects(new Error('Second dataset is unavailable'))
    cy.mountAuthenticated(<FactoryHarness />, [editorUrl(firstPid)])

    cy.contains('p.lead', firstTitle).should('be.visible')
    cy.findByRole('link', { name: 'Open the second dataset' }).click()
    cy.findByTestId('not-found-page').should('be.visible')
    cy.contains('p.lead', firstTitle).should('not.exist')
    cy.findByLabelText('Upload thumbnail').should('not.exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('not.exist')
    cy.wrap(uploadThumbnail).should('not.have.been.called')
  })
})
