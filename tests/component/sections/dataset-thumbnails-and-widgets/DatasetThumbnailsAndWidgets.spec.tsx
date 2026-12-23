import { ContextType, Suspense, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Alert, AlertMessageKey } from '@/alert/domain/models/Alert'
import { Dataset } from '@/dataset/domain/models/Dataset'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { DatasetContext } from '@/sections/dataset/DatasetContext'
import { DatasetThumbnailsAndWidgets } from '@/sections/dataset-thumbnails-and-widgets/DatasetThumbnailsAndWidgets'
import { QueryParamKey, Route } from '@/sections/Route.enum'
import { SessionContext } from '@/sections/session/SessionContext'
import { AppLoader } from '@/sections/shared/layout/app-loader/AppLoader'
import {
  DatasetLockMother,
  DatasetMother,
  DatasetPermissionsMother,
  DatasetVersionMother
} from '@tests/component/dataset/domain/models/DatasetMother'
import { UserMother } from '@tests/component/users/domain/models/UserMother'

const persistentId = 'doi:10.5072/FK2/A+B&C'
const initialUrl = `/datasets/edit-thumbnails-and-widgets?${new URLSearchParams({
  persistentId,
  version: 'DRAFT'
}).toString()}`
const pngFixture = 'tests/component/fixtures/images/harvard_uni.png'

interface ThumbnailRepository {
  getThumbnail: sinon.SinonStub
  getThumbnailCandidates: sinon.SinonStub
  uploadThumbnail: sinon.SinonStub
  setThumbnailFromFile: sinon.SinonStub
  deleteThumbnail: sinon.SinonStub
}

function repository() {
  return {
    getThumbnail: cy.stub().resolves(undefined),
    getThumbnailCandidates: cy.stub().resolves([]),
    uploadThumbnail: cy.stub().resolves(),
    setThumbnailFromFile: cy.stub().resolves(),
    deleteThumbnail: cy.stub().resolves()
  }
}

function editableDataset(overrides: Partial<Dataset> = {}) {
  return DatasetMother.create({
    id: 42,
    persistentId,
    version: DatasetVersionMother.createDraftAsLatestVersionWithSomeVersionHasBeenReleased(),
    permissions: DatasetPermissionsMother.createWithAllAllowed(),
    locks: [],
    alerts: [],
    ...overrides
  })
}

function PageHarness({ repo }: { repo: DatasetRepository }) {
  const location = useLocation()
  return (
    <>
      <output aria-label="Current location">{`${location.pathname}${location.search}`}</output>
      <Link to="/outside">Go elsewhere</Link>
      {location.pathname === Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS ? (
        <Suspense fallback={<AppLoader />}>
          <DatasetThumbnailsAndWidgets
            datasetRepository={repo}
            backendUrl="https://backend.example.org/dataverse/"
          />
        </Suspense>
      ) : (
        <h1>Destination</h1>
      )}
    </>
  )
}

function mountPage(
  context: Partial<ContextType<typeof DatasetContext>> = {},
  repo = repository(),
  authenticated = true,
  sessionOverrides: Partial<ContextType<typeof SessionContext>> = {},
  initialEntry = initialUrl
) {
  cy.customMount(
    <SessionContext.Provider
      value={{
        user: authenticated ? UserMother.create() : null,
        isLoadingUser: false,
        setUser: () => undefined,
        sessionError: null,
        refetchUserSession: () => Promise.resolve(),
        ...sessionOverrides
      }}>
      <DatasetContext.Provider
        value={{
          dataset: editableDataset(),
          isLoading: false,
          isNotAuthorized: false,
          refreshDataset: () => undefined,
          ...context
        }}>
        <PageHarness repo={repo as unknown as DatasetRepository} />
      </DatasetContext.Provider>
    </SessionContext.Provider>,
    [initialEntry]
  )
  return repo
}

function stageUpload() {
  cy.findByLabelText('Upload thumbnail').selectFile(pngFixture)
  cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
}

function expectNoWrites(repo: ThumbnailRepository) {
  cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
  cy.wrap(repo.setThumbnailFromFile).should('not.have.been.called')
  cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
}

function expectNoReads(repo: ThumbnailRepository) {
  cy.wrap(repo.getThumbnail).should('not.have.been.called')
  cy.wrap(repo.getThumbnailCandidates).should('not.have.been.called')
}

function confirmLeave(button: 'Stay on this page' | 'Leave without saving') {
  cy.findByRole('dialog', { name: 'Unsaved Changes' }).within(() => {
    cy.findByRole('button', { name: button }).click()
  })
}

function expectUnloadBlocked(blocked: boolean) {
  cy.window().then((win) => {
    const event = new win.Event('beforeunload', { cancelable: true })
    win.dispatchEvent(event)
    expect(event.defaultPrevented).to.equal(blocked)
  })
}

function expectDatasetReturn(version = 'DRAFT') {
  cy.findByRole('heading', { name: 'Destination' }).should('be.visible')
  cy.findByLabelText('Current location').should(($location) => {
    const url = new URL($location.text(), 'https://frontend.example.org')
    expect(url.pathname).to.equal(Route.DATASETS)
    expect(url.searchParams.get(QueryParamKey.PERSISTENT_ID)).to.equal(persistentId)
    expect(url.searchParams.get(QueryParamKey.VERSION)).to.equal(version)
  })
  cy.findByRole('dialog').should('not.exist')
}

describe('DatasetThumbnailsAndWidgets', () => {
  beforeEach(() => cy.setLanguage('en'))

  it('waits for the dataset before showing the editor, a missing page or an authorization error', () => {
    const repo = mountPage({ dataset: undefined, isLoading: true })
    cy.findByTestId('app-loader').should('be.visible')
    cy.findByTestId('not-found-page').should('not.exist')
    cy.findByTestId('not-authorized-container').should('not.exist')
    cy.findByLabelText('Upload thumbnail').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('waits for the authenticated user before deciding whether editing is allowed', () => {
    const repo = mountPage({}, repository(), false, { isLoadingUser: true })
    cy.findByTestId('app-loader').should('be.visible')
    cy.findByTestId('not-authorized-container').should('not.exist')
    cy.findByLabelText('Upload thumbnail').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('keeps a staged image during a background refresh of the existing user session', () => {
    const repo = repository()
    const dataset = editableDataset()
    const user = UserMother.create()
    function RefreshingSession() {
      const [refreshing, setRefreshing] = useState(false)
      return (
        <>
          <button onClick={() => setRefreshing(true)}>Refresh user session</button>
          <SessionContext.Provider
            value={{
              user,
              isLoadingUser: refreshing,
              setUser: () => undefined,
              sessionError: null,
              refetchUserSession: () => Promise.resolve()
            }}>
            <DatasetContext.Provider
              value={{
                dataset,
                isLoading: false,
                isNotAuthorized: false,
                refreshDataset: () => undefined
              }}>
              <PageHarness repo={repo as unknown as DatasetRepository} />
            </DatasetContext.Provider>
          </SessionContext.Provider>
        </>
      )
    }
    cy.customMount(<RefreshingSession />, [initialUrl])
    stageUpload()
    cy.findByRole('button', { name: 'Refresh user session' }).click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByAltText('Dataset thumbnail preview').should('be.visible')
    expectNoWrites(repo)
    cy.wrap(repo.getThumbnail).should('have.been.calledOnce')
    cy.wrap(repo.getThumbnailCandidates).should('have.been.calledOnce')
  })

  it('shows a missing dataset without reading or writing thumbnails', () => {
    const repo = mountPage({ dataset: undefined })
    cy.findByTestId('not-found-page').should('be.visible')
    cy.findByRole('tab').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('does not expose the editor to an unauthenticated visitor', () => {
    const repo = repository()
    mountPage({}, repo, false)
    cy.findByTestId('not-authorized-container').should('be.visible')
    cy.findByRole('tab').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('requires update-dataset permission even for a logged-in user', () => {
    const repo = mountPage({
      dataset: editableDataset({
        permissions: DatasetPermissionsMother.createWithUpdateDatasetNotAllowed()
      })
    })
    cy.findByTestId('not-authorized-container').should('be.visible')
    cy.findByLabelText('Upload thumbnail').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('shows authorization rather than not-found when the dataset context denied access without a model', () => {
    const repo = mountPage({ dataset: undefined, isNotAuthorized: true })
    cy.findByTestId('not-authorized-container').should('be.visible')
    cy.findByTestId('not-found-page').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('does not edit a fallback version flagged as not authorized', () => {
    const dataset = editableDataset()
    dataset.alerts.push(new Alert('danger', AlertMessageKey.NOT_AUTHORIZED))
    const repo = mountPage({ dataset })
    cy.findByTestId('not-authorized-container').should('be.visible')
    cy.findByRole('tab').should('not.exist')
    expectNoReads(repo)
    expectNoWrites(repo)
  })

  it('honors dataset edit locks while allowing a clean return', () => {
    const repo = mountPage({
      dataset: editableDataset({ locks: [DatasetLockMother.createLockedInEditInProgress()] })
    })
    cy.findByRole('alert').should('contain.text', 'This dataset is locked.')
    cy.findByLabelText('Upload thumbnail').should('be.disabled')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.findByRole('button', { name: 'Cancel' }).click()
    expectDatasetReturn()
    expectNoWrites(repo)
  })

  it('stages an image without a write and Cancel discards it without a leave prompt', () => {
    const repo = mountPage()
    cy.findByRole('heading', { name: 'Thumbnails + Widgets' }).should('be.visible')
    stageUpload()
    cy.findByRole('img', { name: 'Dataset thumbnail preview' })
      .should('have.attr', 'src')
      .and('match', /^blob:/)
    expectNoWrites(repo)
    expectUnloadBlocked(true)
    cy.findByRole('button', { name: 'Cancel' }).click()
    expectDatasetReturn()
    expectNoWrites(repo)
    expectUnloadBlocked(false)
  })
  ;['Cancel', 'Done', 'Save Changes'].forEach((action) => {
    it(`returns to the viewed release after ${action} even when editing the latest draft`, () => {
      const releasedUrl = new URL(initialUrl, 'https://frontend.example.org')
      releasedUrl.searchParams.set(QueryParamKey.VERSION, '1.0')
      const repo = mountPage(
        {},
        repository(),
        true,
        {},
        `${releasedUrl.pathname}${releasedUrl.search}`
      )

      if (action === 'Done') cy.findByRole('tab', { name: 'Widgets' }).click()
      if (action === 'Save Changes') stageUpload()
      cy.findByRole('button', { name: action }).click()
      expectDatasetReturn('1.0')
      if (action === 'Save Changes') cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
      else expectNoWrites(repo)
    })
  })

  it('keeps a staged image when tab exit is canceled, then discards it only after confirmation', () => {
    const repo = mountPage()
    stageUpload()
    cy.findByRole('tab', { name: 'Widgets' }).click()
    confirmLeave('Stay on this page')
    cy.findByRole('tab', { name: 'Thumbnail' }).should('have.attr', 'aria-selected', 'true')
    cy.findByRole('img', { name: 'Dataset thumbnail preview' }).should('be.visible')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByRole('tab', { name: 'Widgets' }).click()
    confirmLeave('Leave without saving')
    cy.findByRole('textbox', { name: 'Dataset citation widget code' }).should('be.visible')
    expectNoWrites(repo)
    expectUnloadBlocked(false)
    cy.findByRole('tab', { name: 'Thumbnail' }).click()
    cy.findByRole('img', { name: 'Default dataset thumbnail' }).should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.findByRole('link', { name: 'Go elsewhere' }).click()
    cy.findByRole('heading', { name: 'Destination' }).should('be.visible')
    cy.findByRole('dialog').should('not.exist')
    expectNoWrites(repo)
  })

  it('blocks a dirty route exit, keeps edits on Stay and leaves the requested route only after discard', () => {
    const repo = mountPage()
    stageUpload()
    cy.findByRole('link', { name: 'Go elsewhere' }).click()
    cy.findByLabelText('Current location').should('have.text', initialUrl)
    confirmLeave('Stay on this page')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByRole('link', { name: 'Go elsewhere' }).click()
    confirmLeave('Leave without saving')
    cy.findByRole('heading', { name: 'Destination' }).should('be.visible')
    cy.findByLabelText('Current location').should('have.text', '/outside')
    expectNoWrites(repo)
    expectUnloadBlocked(false)
  })

  it('rejects duplicate save, tab switching and route exits until the save completes', () => {
    const pending = Promise.withResolvers<void>()
    const repo = repository()
    repo.uploadThumbnail.returns(pending.promise)
    mountPage({}, repo)
    stageUpload()
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByRole('button', { name: 'Saving…' }).should('be.disabled').click({ force: true })
    cy.findByRole('button', { name: 'Cancel' }).should('be.disabled').click({ force: true })
    cy.findByRole('tab', { name: 'Widgets' }).click({ force: true })
    cy.findByRole('tab', { name: 'Thumbnail' }).should('have.attr', 'aria-selected', 'true')
    cy.findByRole('textbox', { name: 'Dataset citation widget code' }).should('not.exist')
    cy.findByRole('link', { name: 'Go elsewhere' }).click()
    cy.findByLabelText('Current location').should('have.text', initialUrl)
    cy.findByRole('dialog').should('not.exist')
    expectUnloadBlocked(true)
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.then(() => {
      const [id, file] = repo.uploadThumbnail.firstCall.args as [number, File]
      expect(id).to.equal(42)
      expect(file.name).to.equal('harvard_uni.png')
      pending.resolve()
    })
    expectDatasetReturn()
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.wrap(repo.setThumbnailFromFile).should('not.have.been.called')
    cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
    expectUnloadBlocked(false)
  })

  it('offers Widgets for a draft when an earlier dataset version has been published', () => {
    const repo = mountPage()
    cy.findByRole('tab', { name: 'Widgets' }).click()
    cy.findByRole('textbox', { name: 'Dataset citation widget code' }).should('be.visible')
    cy.findByRole('textbox', { name: 'Full dataset widget code' }).should('be.visible')
    cy.findByRole('heading', { name: 'Publish this dataset to use widgets' }).should('not.exist')
    cy.findByRole('button', { name: 'Done' }).click()
    expectDatasetReturn()
    expectNoWrites(repo)
  })

  it('explains publication instead of offering embed code for a never-published dataset', () => {
    const repo = mountPage({
      dataset: editableDataset({ version: DatasetVersionMother.createNotReleased() })
    })
    cy.findByRole('tab', { name: 'Widgets' }).click()
    cy.findByRole('heading', { name: 'Publish this dataset to use widgets' }).should('be.visible')
    cy.findByRole('textbox').should('not.exist')
    cy.findByRole('button', { name: /Copy.*widget code/ }).should('not.exist')
    expectNoWrites(repo)
  })
})
