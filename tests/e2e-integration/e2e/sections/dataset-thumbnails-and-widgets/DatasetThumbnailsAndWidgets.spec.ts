import datasetData from '../../../fixtures/dataset-finch1.json'
import { FRONTEND_BASE_PATH } from '@tests/e2e-integration/shared/basePath'
import { ROOT_COLLECTION_ALIAS } from '@tests/e2e-integration/shared/collection/ROOT_COLLECTION_ALIAS'
import { TestsUtils } from '../../../shared/TestsUtils'
import { QueryParamKey, Route } from '@/sections/Route.enum'
import { CollectionItemsQueryParams } from '@/collection/domain/models/CollectionItemsQueryParams'
import { CollectionItemType } from '@/collection/domain/models/CollectionItemType'

interface DatasetFixture {
  id: number
  persistentId: string
  published: boolean
}

interface BrowserResourceTree {
  frame: { id: string; url: string; urlFragment?: string }
  childFrames?: BrowserResourceTree[]
  resources: { url: string; type: string }[]
}

const pngPath = 'tests/e2e-integration/fixtures/images/dataset-thumbnail.png'
const jpegPath = 'tests/e2e-integration/fixtures/images/dog-640x480.jpg'

describe('Dataset Thumbnails + Widgets', () => {
  let bearerToken: string
  const datasets: DatasetFixture[] = []
  const backend = () => TestsUtils.DATAVERSE_BACKEND_URL
  const authHeaders = () => ({ Authorization: `Bearer ${bearerToken}` })

  const request = <T>(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, body?: unknown) =>
    cy.request<T>({
      method,
      url: `${backend()}/api/v1${path}`,
      headers: authHeaders(),
      body,
      log: false,
      failOnStatusCode: false
    })

  const createDataset = (title: string) => {
    const payload = structuredClone(datasetData)
    payload.datasetVersion.metadataBlocks.citation.fields[0].value = title
    const collection =
      (Cypress.env('thumbnailQaCollectionAlias') as string | undefined) ?? ROOT_COLLECTION_ALIAS
    return request<{ data: { id: number; persistentId: string } }>(
      'POST',
      `/dataverses/${encodeURIComponent(collection)}/datasets`,
      payload
    ).then((response) => {
      expect(response.status, 'create isolated dataset').to.equal(201)
      const dataset = { ...response.body.data, published: false }
      datasets.push(dataset)
      return dataset
    })
  }

  const visitEditor = (dataset: DatasetFixture) => {
    const params = new URLSearchParams({ [QueryParamKey.PERSISTENT_ID]: dataset.persistentId })
    cy.visit(
      `${FRONTEND_BASE_PATH}${Route.EDIT_DATASET_THUMBNAILS_AND_WIDGETS}?${params.toString()}`
    )
    cy.findByRole('heading', { name: 'Thumbnails + Widgets' }).should('be.visible')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
  }

  const selectUpload = (path: string) => {
    cy.findByLabelText('Upload thumbnail').selectFile(path)
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByAltText('Dataset thumbnail preview').should(($image) => {
      expect(($image[0] as HTMLImageElement).naturalWidth).to.be.greaterThan(0)
    })
  }

  const thumbnail = (dataset: DatasetFixture) =>
    cy.request<string>({
      url: `${backend()}/api/v1/datasets/${dataset.id}/thumbnail`,
      headers: authHeaders(),
      encoding: 'binary',
      failOnStatusCode: false,
      log: false
    })

  const observeWrites = () => {
    const observed = { count: 0 }
    cy.intercept(/\/api(?:\/v1)?\/datasets\/[^/]+\/thumbnail(?:[/?]|$)/, (req) => {
      if (['POST', 'PUT', 'DELETE'].includes(req.method)) {
        observed.count++
        req.alias = 'thumbnailWrite'
      }
      req.continue()
    })
    return observed
  }

  const visitSearch = (title: string) => {
    const query = new URLSearchParams({
      [CollectionItemsQueryParams.QUERY]: `"${title}"`,
      [CollectionItemsQueryParams.TYPES]: CollectionItemType.DATASET
    })
    cy.visit(`${FRONTEND_BASE_PATH}${Route.COLLECTIONS_BASE}?${query.toString()}`)
    return cy.findByTestId('dataset-card').should('contain.text', title)
  }

  const readSearchThumbnail = (title: string) =>
    cy
      .findByTestId('dataset-card')
      .findByRole('img', { name: title })
      .should('be.visible')
      .should(($image) => {
        const image = $image[0] as HTMLImageElement
        expect(image.complete, 'search image has finished loading').to.equal(true)
        expect(image.naturalWidth, 'search image is decoded').to.be.greaterThan(0)
      })
      .then(($image) => {
        const image = $image[0] as HTMLImageElement
        const imageUrl = image.currentSrc
        const documentUrl = image.ownerDocument.URL
        const findFrame = (tree: BrowserResourceTree): BrowserResourceTree | undefined => {
          if (tree.frame.url + (tree.frame.urlFragment ?? '') === documentUrl) return tree
          for (const child of tree.childFrames ?? []) {
            const frame = findFrame(child)
            if (frame) return frame
          }
          return undefined
        }
        return Cypress.automation('remote:debugger:protocol', {
          command: 'Page.getResourceTree'
        }).then(({ frameTree }: { frameTree: BrowserResourceTree }) => {
          const frame = findFrame(frameTree)
          if (!frame) {
            throw new Error('Search image document is missing from the browser resource tree')
          }
          expect(
            frame.resources.some(
              (resource) => resource.url === imageUrl && resource.type === 'Image'
            ),
            'search image is a loaded resource of its document'
          ).to.equal(true)
          return Cypress.automation('remote:debugger:protocol', {
            command: 'Page.getResourceContent',
            params: { frameId: frame.frame.id, url: imageUrl }
          }).then(({ content, base64Encoded }: { content: string; base64Encoded: boolean }) => {
            expect(base64Encoded, 'loaded search image has binary content').to.equal(true)
            expect(content, 'loaded search image content is nonempty')
              .to.be.a('string')
              .and.not.equal('')
            return content
          })
        })
      })

  const expectNoSearchThumbnail = (title: string) =>
    visitSearch(title).within(() => {
      cy.findByRole('img', { name: title }).should('not.exist')
      cy.findByRole('link', { name: 'icon-dataset' })
        .findByRole('img', { name: 'icon-dataset' })
        .should('be.visible')
    })

  const expectNoHorizontalOverflow = () =>
    cy.window().then((win) => {
      expect(win.document.documentElement.scrollWidth, 'page fits the viewport').to.be.at.most(
        win.innerWidth
      )
    })

  const save = (title: string) => {
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.wait('@thumbnailWrite').then(({ response }) => {
      expect(response?.statusCode, 'real thumbnail mutation').to.be.oneOf([200, 201])
    })
    cy.findByRole('heading', { name: title }).should('be.visible')
  }

  const addImageFile = (dataset: DatasetFixture) =>
    cy.fixture('images/dog-640x480.jpg', 'binary').then((binary: string) => {
      const form = new FormData()
      form.append(
        'file',
        Cypress.Blob.binaryStringToBlob(binary, 'image/jpeg'),
        'thumbnail-source.jpg'
      )
      form.append('jsonData', JSON.stringify({ description: 'Synthetic thumbnail QA source' }))
      return fetch(`${backend()}/api/v1/datasets/${dataset.id}/add`, {
        method: 'POST',
        headers: authHeaders(),
        body: form
      }).then(async (response) => {
        expect(response.status, 'add isolated image file').to.equal(200)
        const body = (await response.json()) as { data: { files: { dataFile: { id: number } }[] } }
        return body.data.files[0].dataFile.id
      })
    })

  const waitForNoLocks = (dataset: DatasetFixture, remaining = 50): Cypress.Chainable =>
    request<{ data: unknown[] }>('GET', `/datasets/${dataset.id}/locks`).then((response) => {
      expect(response.status, 'read publish locks').to.equal(200)
      expect(response.body.data).to.be.an('array')
      if (response.body.data.length === 0) return
      if (remaining === 0) throw new Error('Dataset publication did not finish in time')
      return cy.wait(200, { log: false }).then(() => waitForNoLocks(dataset, remaining - 1))
    })

  beforeEach(() => {
    datasets.length = 0
    TestsUtils.login(
      Cypress.env('thumbnailQaUsername') as string | undefined,
      Cypress.env('thumbnailQaPassword') as string | undefined
    ).then((token) => {
      bearerToken = token
    })
  })

  afterEach(() => {
    const cleanupKey = Cypress.env('thumbnailQaCleanupApiKey') as string | undefined
    for (const dataset of datasets) {
      const path = dataset.published
        ? `/datasets/:persistentId/destroy?persistentId=${encodeURIComponent(dataset.persistentId)}`
        : `/datasets/${dataset.id}`
      cy.request({
        method: 'DELETE',
        url: `${backend()}/api/v1${path}`,
        headers: cleanupKey ? { 'X-Dataverse-key': cleanupKey } : authHeaders(),
        failOnStatusCode: false,
        log: false
      }).then((response) => {
        expect(response.status, `clean up owned dataset ${dataset.id}`).to.be.oneOf([200, 204])
      })
    }
  })

  it('stages PNG/JPEG replacements and removals, persists only Save, and refreshes the dataset image', () => {
    const title = `Thumbnail upload ${Date.now()}`
    createDataset(title).then((dataset) => {
      const writes = observeWrites()
      visitEditor(dataset)
      cy.findByRole('img', { name: 'Default dataset thumbnail' }).should('be.visible')
      selectUpload(pngPath)
      cy.then(() => expect(writes.count).to.equal(0))
      cy.findByRole('button', { name: 'Cancel' }).click()
      cy.findByRole('heading', { name: title }).should('be.visible')
      thumbnail(dataset).its('status').should('equal', 404)

      visitEditor(dataset)
      selectUpload(pngPath)
      save(title)
      cy.findByRole('img', { name: title }).should('be.visible')
      thumbnail(dataset).then((png) => {
        expect(png.status).to.equal(200)
        expect(png.headers['content-type']).to.contain('image/png')
        let searchPng: string
        visitSearch(title)
        readSearchThumbnail(title).then((image) => {
          searchPng = image
        })
        visitEditor(dataset)
        selectUpload(jpegPath)
        save(title)
        thumbnail(dataset).then((jpeg) => {
          expect(jpeg.status).to.equal(200)
          expect(jpeg.body).not.to.equal(png.body)
          visitSearch(title)
          readSearchThumbnail(title).should((image) => {
            expect(image, 'search renders the replacement image').not.to.equal(searchPng)
          })
          visitEditor(dataset)
          cy.findByRole('button', { name: 'Remove thumbnail' }).click()
          cy.findByRole('img', { name: 'Default dataset thumbnail' }).should('be.visible')
          cy.then(() => expect(writes.count).to.equal(2))
          cy.findByRole('button', { name: 'Cancel' }).click()
          thumbnail(dataset).its('body').should('equal', jpeg.body)
          visitEditor(dataset)
          cy.findByRole('button', { name: 'Remove thumbnail' }).click()
          save(title)
          thumbnail(dataset).its('status').should('equal', 404)
          cy.findByRole('img', { name: title }).should('not.exist')
          expectNoSearchThumbnail(title)
        })
      })
    })
  })

  it('selects a real dataset file and confirms removal without deleting the underlying file', () => {
    const title = `Thumbnail file ${Date.now()}`
    cy.viewport(390, 844)
    createDataset(title).then((dataset) => {
      addImageFile(dataset).then((fileId) => {
        request('DELETE', `/datasets/${dataset.id}/thumbnail`).its('status').should('equal', 200)
        const writes = observeWrites()
        visitEditor(dataset)
        cy.findByRole('button', { name: 'Select from dataset files' }).click()
        cy.findByRole('dialog', { name: 'Select a dataset file thumbnail' }).within(() => {
          expectNoHorizontalOverflow()
          cy.root().should(($dialog) => {
            expect($dialog[0].scrollWidth, 'file picker fits its container').to.be.at.most(
              $dialog[0].clientWidth
            )
          })
          cy.findByRole('radio', { name: `File ID ${fileId}` }).check()
          cy.findByRole('button', { name: 'Use selected image' }).click()
        })
        cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
        cy.then(() => expect(writes.count).to.equal(0))
        save(title)
        thumbnail(dataset).its('status').should('equal', 200)
        visitEditor(dataset)
        cy.findByRole('button', { name: 'Remove thumbnail' }).click()
        cy.findByRole('dialog', { name: 'Remove file thumbnail?' }).within(() => {
          cy.findByText(/underlying dataset file will not be deleted/).should('be.visible')
          cy.findByRole('button', { name: 'Remove thumbnail' }).click()
        })
        cy.then(() => expect(writes.count).to.equal(1))
        save(title)
        thumbnail(dataset).its('status').should('equal', 404)
        request('GET', `/files/${fileId}/versions/:draft`).its('status').should('equal', 200)
      })
    })
  })

  it('keeps published widgets and file-origin confirmation when the newer draft has no image files', () => {
    const title = `Thumbnail published ${Date.now()}`
    cy.viewport(390, 844)
    createDataset(title).then((dataset) => {
      addImageFile(dataset).then((fileId) => {
        dataset.published = true
        request('POST', `/datasets/${dataset.id}/actions/:publish?type=major`)
          .its('status')
          .should('equal', 200)
        waitForNoLocks(dataset)
        request('DELETE', `/files/${fileId}`).its('status').should('equal', 200)
        request('PUT', `/datasets/${dataset.id}/editMetadata?replace=true`, {
          fields: [{ typeName: 'title', value: `${title} newer draft` }]
        })
          .its('status')
          .should('equal', 200)
        visitEditor(dataset)
        cy.findByRole('button', { name: 'Select from dataset files' }).should('be.disabled')
        cy.findByAltText('Dataset thumbnail preview').should('be.visible')
        cy.findByRole('button', { name: 'Remove thumbnail' }).click()
        cy.findByRole('dialog', { name: 'Remove file thumbnail?' }).within(() => {
          cy.findByRole('button', { name: 'Cancel' }).click()
        })
        cy.findByRole('tab', { name: 'Widgets' }).click()
        expectNoHorizontalOverflow()
        cy.findByText(/This dataset has not been published/).should('not.exist')
        cy.findByRole('textbox', { name: 'Dataset citation widget code' }).should('be.visible')
        cy.findByRole('textbox', { name: 'Full dataset widget code' })
          .invoke('val')
          .then((code) => {
            const document = new DOMParser().parseFromString(String(code), 'text/html')
            const script = document.getElementById('dataverse-widget-js') as HTMLScriptElement
            const source = new URL(script.src)
            expect(source.origin).to.equal(new URL(backend()).origin)
            expect(source.searchParams.get('widget')).to.equal('iframe')
            expect(decodeURIComponent(source.searchParams.get('persistentId') as string)).to.equal(
              dataset.persistentId
            )
          })
      })
    })
  })
})
