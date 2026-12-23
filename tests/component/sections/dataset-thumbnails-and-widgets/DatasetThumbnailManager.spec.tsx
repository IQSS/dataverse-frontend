import { useState } from 'react'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { DatasetThumbnailCandidate } from '@/dataset/domain/models/DatasetThumbnailCandidate'
import { DatasetThumbnailManager } from '@/sections/dataset-thumbnails-and-widgets/DatasetThumbnailManager'
import { DatasetThumbnailManagerProps } from '@/sections/dataset-thumbnails-and-widgets/useDatasetThumbnail'
import en from '../../../../public/locales/en/dataset-thumbnails-and-widgets.json'
import es from '../../../../public/locales/es/dataset-thumbnails-and-widgets.json'

const pngFixture = 'tests/component/fixtures/images/harvard_uni.png'
const thumbnail = en.thumbnail

interface ThumbnailRepository {
  getThumbnail: sinon.SinonStub
  getThumbnailCandidates: sinon.SinonStub
  uploadThumbnail: sinon.SinonStub
  setThumbnailFromFile: sinon.SinonStub
  deleteThumbnail: sinon.SinonStub
}

function repository(image?: Blob, candidates: DatasetThumbnailCandidate[] = []) {
  return {
    getThumbnail: cy.stub().resolves(image),
    getThumbnailCandidates: cy.stub().resolves(candidates),
    uploadThumbnail: cy.stub().resolves(),
    setThumbnailFromFile: cy.stub().resolves(),
    deleteThumbnail: cy.stub().resolves()
  }
}

function mountManager(
  repo: ThumbnailRepository = repository(),
  overrides: Partial<DatasetThumbnailManagerProps> = {}
) {
  const props = {
    datasetId: 42,
    datasetRepository: repo as unknown as DatasetRepository,
    onSaved: cy.stub().as('saved'),
    onCancel: cy.stub().as('cancelled'),
    ...overrides
  }
  cy.customMount(<DatasetThumbnailManager {...props} />)
  return props
}

function saveButton() {
  return cy.findByRole('button', { name: thumbnail.save })
}

function uploadPng() {
  cy.findByLabelText(thumbnail.upload).selectFile(pngFixture)
  saveButton().should('be.enabled')
}

function expectNoWrites(repo: ThumbnailRepository) {
  cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
  cy.wrap(repo.setThumbnailFromFile).should('not.have.been.called')
  cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
}

function chooseFile(label = 'image.png') {
  cy.findByRole('button', { name: thumbnail.chooseFile }).click()
  cy.findByRole('radio', { name: label }).check()
  cy.findByRole('button', { name: thumbnail.useFile }).click()
}

function imageFixture() {
  return cy.fixture<string>('images/harvard_uni.png', 'base64').then((base64Image) => ({
    blob: Cypress.Blob.base64StringToBlob(base64Image, 'image/png'),
    candidate: { base64Image, dataFileId: 91, fileName: 'image.png' }
  }))
}

describe('DatasetThumbnailManager', () => {
  beforeEach(() => cy.setLanguage('en'))
  afterEach(() => cy.setLanguage('en'))

  it('shows the default image only after the authenticated read confirms no thumbnail', () => {
    const pending = Promise.withResolvers<Blob | undefined>()
    const repo = repository()
    repo.getThumbnail.returns(pending.promise)
    mountManager(repo)
    cy.findByRole('status').should('have.text', thumbnail.loading)
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('not.exist')
    cy.then(() => pending.resolve(undefined))
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    expectNoWrites(repo)
  })

  it('shows a read error rather than a successful default image and supports retry', () => {
    const repo = repository()
    repo.getThumbnail.rejects(new Error('Access denied'))
    mountManager(repo)
    cy.findByRole('alert').should('contain.text', thumbnail.loadError)
    cy.findByRole('alert').within(() => {
      cy.findByRole('button', { name: /close|dismiss/i }).should('not.exist')
    })
    cy.findByRole('button', { name: thumbnail.retry }).should('be.visible')
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('not.exist')
    saveButton().should('be.disabled')
    cy.then(() => repo.getThumbnail.resolves(undefined))
    cy.findByRole('button', { name: thumbnail.retry }).click()
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
  })

  it('does not interpret a candidate-list read error as an empty list', () => {
    const repo = repository()
    repo.getThumbnailCandidates.rejects(new Error('Network error'))
    mountManager(repo)
    cy.findByRole('alert').should('contain.text', thumbnail.loadError)
    cy.findByLabelText(thumbnail.upload).should('not.exist')
    expectNoWrites(repo)
  })

  it('previews a local PNG without writes and uploads only when saved', () => {
    const repo = repository()
    const dirty = cy.stub()
    const saved = cy.stub().callsFake(() => {
      expect(dirty.lastCall.args).to.deep.equal([false])
    })
    mountManager(repo, { onDirtyChange: dirty, onSaved: saved })
    uploadPng()
    cy.findByRole('img', { name: thumbnail.previewAlt })
      .should('have.attr', 'src')
      .and('match', /^blob:/)
    expectNoWrites(repo)
    cy.wrap(dirty).should('have.been.calledWith', true)
    saveButton().click()
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.then(() => {
      const [id, file] = repo.uploadThumbnail.firstCall.args as [number, File]
      expect(id).to.equal(42)
      expect(file.name).to.equal('harvard_uni.png')
      expect(file.type).to.equal('image/png')
      expect(dirty.lastCall.args).to.deep.equal([false])
    })
    cy.wrap(saved).should('have.been.calledOnce')
    saveButton().should('be.disabled')
    cy.wrap(repo.setThumbnailFromFile).should('not.have.been.called')
    cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
  })

  it('accepts JPEG content even when the browser provides an empty MIME type', () => {
    const repo = repository()
    mountManager(repo)
    cy.document().then((document) => {
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 2
      const data = canvas.toDataURL('image/jpeg').split(',')[1]
      cy.findByLabelText(thumbnail.upload).selectFile({
        contents: Cypress.Buffer.from(data, 'base64'),
        fileName: 'picture.jpeg',
        mimeType: ''
      })
    })
    saveButton().should('be.enabled').click()
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.then(() =>
      expect((repo.uploadThumbnail.firstCall.args[1] as File).type).to.equal('image/jpeg')
    )
  })

  it('cancels a staged upload without any server update', () => {
    const repo = repository()
    mountManager(repo)
    uploadPng()
    cy.findByRole('button', { name: thumbnail.cancel }).click()
    cy.get('@cancelled').should('have.been.calledOnce')
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    expectNoWrites(repo)
  })

  it('removing a staged upload over a missing thumbnail returns to a clean default', () => {
    const repo = repository()
    mountManager(repo)
    uploadPng()
    cy.findByRole('button', { name: thumbnail.remove }).click()
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    saveButton().should('be.disabled')
    expectNoWrites(repo)
  })

  it('rejects files over 500000 bytes and accepts the exact boundary', () => {
    const repo = repository()
    mountManager(repo)
    cy.findByLabelText(thumbnail.upload).selectFile({
      contents: Cypress.Buffer.alloc(500001),
      fileName: 'large.png',
      mimeType: 'image/png'
    })
    cy.findByRole('alert').should('contain.text', thumbnail.sizeError)
    cy.fixture<string>('images/harvard_uni.png', 'base64').then((base64) => {
      const bytes = Cypress.Buffer.alloc(500000)
      Cypress.Buffer.from(base64, 'base64').copy(bytes)
      cy.findByLabelText(thumbnail.upload).selectFile({
        contents: bytes,
        fileName: 'boundary.png',
        mimeType: 'image/png'
      })
    })
    saveButton().should('be.enabled').click()
    cy.then(() => expect((repo.uploadThumbnail.firstCall.args[1] as File).size).to.equal(500000))
  })

  it('rejects a fake MIME type and corrupt image content, allowing the same file to be retried', () => {
    const repo = repository()
    mountManager(repo)
    cy.findByLabelText(thumbnail.upload).selectFile({
      contents: Cypress.Buffer.from('not an image'),
      fileName: 'fake.png',
      mimeType: 'image/png'
    })
    cy.findByRole('alert').should('contain.text', thumbnail.typeError)
    const corrupt = {
      contents: Cypress.Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      fileName: 'corrupt.png',
      mimeType: 'image/png'
    }
    cy.findByLabelText(thumbnail.upload).selectFile(corrupt)
    cy.findByRole('alert').should('contain.text', thumbnail.invalidImage)
    cy.findByLabelText(thumbnail.upload).should('have.value', '').selectFile(corrupt)
    cy.findByRole('alert').should('contain.text', thumbnail.invalidImage)
    saveButton().should('be.disabled')
    expectNoWrites(repo)
  })

  it('reports an unreadable local image without staging it and allows the same file to be retried', () => {
    const repo = repository()
    const read = cy.stub(Blob.prototype, 'arrayBuffer')
    read.callThrough()
    read.onFirstCall().rejects(new Error('File is no longer readable'))
    mountManager(repo)

    cy.findByLabelText(thumbnail.upload).selectFile(pngFixture)
    cy.findByRole('alert').should('contain.text', thumbnail.invalidImage)
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    saveButton().should('be.disabled')
    expectNoWrites(repo)

    uploadPng()
    cy.findByRole('alert').should('not.exist')
    saveButton().click()
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.get('@saved').should('have.been.calledOnce')
  })

  it('keeps a staged image after invalid input and a save failure, allowing retry', () => {
    const repo = repository()
    repo.uploadThumbnail.rejects(new Error('Write failed'))
    mountManager(repo)
    uploadPng()
    cy.findByRole('img', { name: thumbnail.previewAlt })
      .invoke('attr', 'src')
      .then((source) => {
        cy.findByLabelText(thumbnail.upload).selectFile({
          contents: Cypress.Buffer.from('bad image'),
          fileName: 'bad.png',
          mimeType: 'image/png'
        })
        cy.findByRole('alert').should('contain.text', thumbnail.typeError)
        saveButton().click()
        cy.findByRole('alert').should('contain.text', thumbnail.saveError)
        cy.findByRole('img', { name: thumbnail.previewAlt }).should('have.attr', 'src', source)
      })
    cy.get('@saved').should('not.have.been.called')
    cy.then(() => repo.uploadThumbnail.resolves())
    saveButton().click()
    cy.get('@saved').should('have.been.calledOnce')
  })

  it('suppresses duplicate Save and disables all edits and Cancel during a save', () => {
    const pending = Promise.withResolvers<void>()
    const repo = repository()
    repo.uploadThumbnail.returns(pending.promise)
    mountManager(repo)
    uploadPng()
    saveButton().click()
    cy.findByRole('button', { name: thumbnail.saving }).should('be.disabled').click({ force: true })
    cy.findByRole('button', { name: thumbnail.cancel }).should('be.disabled')
    cy.findByLabelText(thumbnail.upload).should('be.disabled')
    cy.findByRole('button', { name: thumbnail.remove }).should('be.disabled')
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.then(() => pending.resolve())
    cy.get('@saved').should('have.been.calledOnce')
  })

  it('offers only file candidates, with truthful labels and a cancellable selection', () => {
    imageFixture().then(({ blob, candidate }) => {
      const repo = repository(blob, [
        { base64Image: candidate.base64Image },
        candidate,
        { base64Image: candidate.base64Image, dataFileId: 92 }
      ])
      mountManager(repo)
      cy.findByRole('button', { name: thumbnail.chooseFile }).click()
      cy.findAllByRole('radio').should('have.length', 2)
      cy.findByRole('radio', { name: 'File ID 92' }).check().should('be.checked')
      cy.findByRole('dialog').within(() => {
        cy.findByRole('button', { name: thumbnail.cancel }).click()
      })
      saveButton().should('be.disabled')
      expectNoWrites(repo)
    })
  })

  it('saves only the final file selection after a staged upload', () => {
    imageFixture().then(({ candidate }) => {
      const repo = repository(undefined, [candidate])
      mountManager(repo)
      uploadPng()
      chooseFile()
      expectNoWrites(repo)
      saveButton().click()
      cy.wrap(repo.setThumbnailFromFile).should('have.been.calledOnceWithExactly', 42, 91)
      cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
      cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
    })
  })

  it('previews a data-URI file candidate and retains its selection when reopening the picker', () => {
    imageFixture().then(({ candidate }) => {
      const source = `data:image/png;base64,${candidate.base64Image}`
      const repo = repository(undefined, [{ ...candidate, base64Image: source }])
      mountManager(repo)
      chooseFile()

      cy.findByRole('img', { name: thumbnail.previewAlt }).should('have.attr', 'src', source)
      cy.findByRole('img', { name: thumbnail.previewAlt })
        .should('have.prop', 'naturalWidth')
        .and('be.greaterThan', 0)
      cy.findByRole('button', { name: thumbnail.chooseFile }).click()
      cy.findByRole('radio', { name: candidate.fileName }).should('be.checked')
      cy.findByRole('button', { name: thumbnail.useFile }).should('be.enabled').click()
      expectNoWrites(repo)

      saveButton().click()
      cy.wrap(repo.setThumbnailFromFile).should('have.been.calledOnceWithExactly', 42, 91)
      cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
      cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
    })
  })

  it('asks before removing a file-origin thumbnail and never deletes its file', () => {
    imageFixture().then(({ blob, candidate }) => {
      const repo = repository(blob, [candidate])
      mountManager(repo)
      cy.findByRole('img', { name: thumbnail.previewAlt })
        .should('have.attr', 'src')
        .and('match', /^blob:/)
      cy.findByRole('button', { name: thumbnail.remove }).click()
      cy.findByRole('dialog').should('contain.text', thumbnail.removeMessage)
      cy.findByRole('dialog').within(() => {
        cy.findByRole('button', { name: thumbnail.cancel }).click()
      })
      saveButton().should('be.disabled')
      cy.findByRole('img', { name: thumbnail.previewAlt }).should('exist')
      cy.findByRole('button', { name: thumbnail.remove }).click()
      cy.findByRole('dialog').within(() => {
        cy.findByRole('button', { name: thumbnail.confirmRemove }).click()
      })
      cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
      expectNoWrites(repo)
      saveButton().click()
      cy.wrap(repo.deleteThumbnail).should('have.been.calledOnceWithExactly', 42)
      cy.wrap(repo.setThumbnailFromFile).should('not.have.been.called')
      cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
    })
  })
  ;[false, true].forEach((stageUpload) => {
    it(`confirms removal with no selectable files${
      stageUpload ? ' after staging an upload' : ''
    }`, () => {
      imageFixture().then(({ blob }) => {
        const repo = repository(blob)
        mountManager(repo)
        cy.findByRole('img', { name: thumbnail.previewAlt }).should('exist')
        if (stageUpload) uploadPng()
        cy.findByRole('button', { name: thumbnail.remove }).click()
        cy.findByRole('dialog').should('contain.text', thumbnail.removeMessage)
        cy.findByRole('dialog').within(() => {
          cy.findByRole('button', { name: thumbnail.confirmRemove }).click()
        })
        cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
        expectNoWrites(repo)
        saveButton().click()
        cy.wrap(repo.deleteThumbnail).should('have.been.calledOnceWithExactly', 42)
        cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
      })
    })
  })

  it('validates and saves images when Promise.withResolvers is unavailable', () => {
    cy.stub(Promise, 'withResolvers').value(undefined)
    const repo = repository()
    mountManager(repo)
    uploadPng()
    saveButton().click()
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
    cy.get('@saved').should('have.been.calledOnce')
  })

  it('clears the retained parent dirty state when the manager unmounts', () => {
    const repo = repository()
    function Harness() {
      const [visible, setVisible] = useState(true)
      const [dirty, setDirty] = useState(false)
      return (
        <>
          <output aria-label="Parent dirty state">{String(dirty)}</output>
          <button onClick={() => setVisible(false)}>Unmount manager</button>
          {visible && (
            <DatasetThumbnailManager
              datasetId={42}
              datasetRepository={repo as unknown as DatasetRepository}
              onSaved={() => undefined}
              onCancel={() => undefined}
              onDirtyChange={setDirty}
            />
          )}
        </>
      )
    }
    cy.customMount(<Harness />)
    uploadPng()
    cy.findByLabelText('Parent dirty state').should('have.text', 'true')
    cy.findByRole('button', { name: 'Unmount manager' }).click()
    cy.findByLabelText('Parent dirty state').should('have.text', 'false')
    expectNoWrites(repo)
  })

  it('also confirms removal of a staged file, with no unnecessary write over a missing image', () => {
    imageFixture().then(({ candidate }) => {
      const repo = repository(undefined, [candidate])
      mountManager(repo)
      chooseFile()
      cy.findByRole('button', { name: thumbnail.remove }).click()
      cy.findByRole('dialog').within(() => {
        cy.findByRole('button', { name: thumbnail.confirmRemove }).click()
      })
      saveButton().should('be.disabled')
      expectNoWrites(repo)
    })
  })

  it('removes a custom thumbnail without the file-removal confirmation and stages only the final upload', () => {
    imageFixture().then(({ blob, candidate }) => {
      const repo = repository(blob, [{ base64Image: candidate.base64Image }, candidate])
      mountManager(repo)
      cy.findByRole('img', { name: thumbnail.previewAlt }).should('exist')
      cy.findByRole('button', { name: thumbnail.remove }).click()
      cy.findByRole('dialog').should('not.exist')
      expectNoWrites(repo)
      uploadPng()
      saveButton().click()
      cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
      cy.wrap(repo.deleteThumbnail).should('not.have.been.called')
    })
  })

  it('disables edits while locked but still permits cancellation', () => {
    const repo = repository()
    mountManager(repo, { isLocked: true })
    cy.findByRole('alert').should('contain.text', thumbnail.locked)
    cy.findByLabelText(thumbnail.upload).should('be.disabled')
    cy.findByRole('button', { name: thumbnail.chooseFile }).should('be.disabled')
    saveButton().should('be.disabled')
    cy.findByRole('button', { name: thumbnail.cancel }).click()
    cy.get('@cancelled').should('have.been.calledOnce')
    expectNoWrites(repo)
  })

  it('uses the actual Spanish resources for controls and errors', () => {
    cy.setLanguage('es')
    mountManager()
    cy.findByRole('heading', { name: es.thumbnail.title }).should('exist')
    cy.findByRole('button', { name: es.thumbnail.save }).should('be.disabled')
    cy.findByLabelText(es.thumbnail.upload).selectFile({
      contents: Cypress.Buffer.from('not an image'),
      fileName: 'fake.jpg',
      mimeType: 'image/jpeg'
    })
    cy.findByRole('alert').should('contain.text', es.thumbnail.typeError)
  })

  it('ignores late reads and saves from a previously selected dataset', () => {
    const oldRead = Promise.withResolvers<Blob | undefined>()
    const oldSave = Promise.withResolvers<void>()
    const repo = repository()
    repo.getThumbnail.onFirstCall().returns(oldRead.promise)
    repo.uploadThumbnail.returns(oldSave.promise)
    const saved = cy.stub()
    function Harness() {
      const [id, setId] = useState(1)
      return (
        <>
          <button onClick={() => setId((value) => value + 1)}>Next dataset</button>
          <DatasetThumbnailManager
            datasetId={id}
            datasetRepository={repo as unknown as DatasetRepository}
            onSaved={saved}
            onCancel={() => undefined}
          />
        </>
      )
    }
    cy.customMount(<Harness />)
    cy.findByRole('button', { name: 'Next dataset' }).click()
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    imageFixture().then(({ blob }) => oldRead.resolve(blob))
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    uploadPng()
    saveButton().click()
    cy.findByRole('button', { name: 'Next dataset' }).click()
    cy.then(() => oldSave.resolve())
    cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
    saveButton().should('be.disabled')
    cy.wrap(saved).should('not.have.been.called')
  })

  it('does not misreport a navigation callback failure as a failed thumbnail write', () => {
    cy.on('uncaught:exception', (error) => {
      if (error.message.includes('Navigation failed')) return false
    })
    const repo = repository()
    mountManager(repo, {
      onSaved: () => {
        throw new Error('Navigation failed')
      }
    })
    uploadPng()
    saveButton().click()
    saveButton().should('be.disabled')
    cy.findByRole('alert').should('not.exist')
    cy.wrap(repo.uploadThumbnail).should('have.been.calledOnce')
  })

  it('does not let late validation replace a newer candidate choice', () => {
    imageFixture().then(({ candidate }) => {
      const pending = Promise.withResolvers<ArrayBuffer>()
      const repo = repository(undefined, [candidate])
      const revoke = cy.spy(URL, 'revokeObjectURL')
      const read = cy.stub(Blob.prototype, 'arrayBuffer')
      read.callThrough()
      read.onFirstCall().returns(pending.promise)
      mountManager(repo)
      cy.findByLabelText(thumbnail.upload).selectFile(pngFixture)
      cy.findByRole('status').should('have.text', thumbnail.validating)
      chooseFile()
      cy.then(() => pending.resolve(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer))
      cy.wrap(revoke).should('have.been.calledOnce')
      cy.findByRole('img', { name: thumbnail.previewAlt }).should(
        'have.attr',
        'src',
        `data:image/png;base64,${candidate.base64Image}`
      )
      saveButton().click()
      cy.wrap(repo.setThumbnailFromFile).should('have.been.calledOnceWithExactly', 42, 91)
      cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
    })
  })

  it('ignores late file validation after another dataset is selected', () => {
    imageFixture().then(({ candidate }) => {
      const pending = Promise.withResolvers<ArrayBuffer>()
      const repo = repository(undefined, [candidate])
      const revoke = cy.spy(URL, 'revokeObjectURL')
      const read = cy.stub(Blob.prototype, 'arrayBuffer')
      read.callThrough()
      read.onFirstCall().returns(pending.promise)
      function Harness() {
        const [id, setId] = useState(1)
        return (
          <>
            <button onClick={() => setId(2)}>Next dataset</button>
            <DatasetThumbnailManager
              datasetId={id}
              datasetRepository={repo as unknown as DatasetRepository}
              onSaved={() => undefined}
              onCancel={() => undefined}
            />
          </>
        )
      }
      cy.customMount(<Harness />)
      cy.findByLabelText(thumbnail.upload).selectFile(pngFixture)
      cy.findByRole('status').should('have.text', thumbnail.validating)
      cy.findByRole('button', { name: 'Next dataset' }).click()
      cy.findByRole('img', { name: thumbnail.defaultAlt }).should('exist')
      chooseFile()
      cy.findByRole('img', { name: thumbnail.previewAlt }).should(
        'have.attr',
        'src',
        `data:image/png;base64,${candidate.base64Image}`
      )
      cy.then(() => pending.resolve(new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]).buffer))
      cy.wrap(revoke).should('have.been.calledOnce')
      cy.findByRole('img', { name: thumbnail.previewAlt }).should(
        'have.attr',
        'src',
        `data:image/png;base64,${candidate.base64Image}`
      )
      saveButton().click()
      cy.wrap(repo.setThumbnailFromFile).should('have.been.calledOnceWithExactly', 2, 91)
      cy.wrap(repo.uploadThumbnail).should('not.have.been.called')
    })
  })

  it('revokes replaced and unmounted object URLs without revoking the active preview', () => {
    const revoke = cy.spy(URL, 'revokeObjectURL')
    imageFixture().then(({ blob, candidate }) => {
      const repo = repository(blob, [{ base64Image: candidate.base64Image }])
      function Harness() {
        const [visible, setVisible] = useState(true)
        return (
          <>
            <button onClick={() => setVisible(false)}>Unmount manager</button>
            {visible && (
              <DatasetThumbnailManager
                datasetId={42}
                datasetRepository={repo as unknown as DatasetRepository}
                onSaved={() => undefined}
                onCancel={() => undefined}
              />
            )}
          </>
        )
      }
      cy.customMount(<Harness />)
      cy.findByRole('img', { name: thumbnail.previewAlt })
        .invoke('attr', 'src')
        .then((oldUrl) => {
          uploadPng()
          cy.wrap(revoke).should('have.been.calledWith', oldUrl)
        })
      cy.findByRole('img', { name: thumbnail.previewAlt })
        .invoke('attr', 'src')
        .then((activeUrl) => {
          expect(revoke).not.to.have.been.calledWith(activeUrl)
          cy.findByRole('button', { name: 'Unmount manager' }).click()
          cy.wrap(revoke).should('have.been.calledWith', activeUrl)
        })
    })
  })
})
