import { ReactNode, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { WriteError } from '@iqss/dataverse-client-javascript'
import { toast } from 'react-toastify'
import { Collection } from '@/collection/domain/models/Collection'
import { CollectionDTO } from '@/collection/domain/useCases/DTOs/CollectionDTO'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { Guestbooks } from '@/sections/guestbooks/ManageGuestbooks'
import { UpwardHierarchyNodeMother } from '@tests/component/shared/hierarchy/domain/models/UpwardHierarchyNodeMother'
import {
  DvObjectType,
  UpwardHierarchyNode
} from '@/shared/hierarchy/domain/models/UpwardHierarchyNode'
import { WithRepositories } from '@tests/component/WithRepositories'

describe('ManageGuestbooks', () => {
  const collectionRepository = {} as CollectionRepository
  let guestbookRepository: GuestbookRepository
  let collection: Collection

  const guestbook: Guestbook = {
    id: 10,
    name: 'Downloadable Guestbook',
    enabled: true,
    emailRequired: true,
    nameRequired: true,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [],
    createTime: '2026-01-01T00:00:00.000Z',
    dataverseId: 17,
    usageCount: 5,
    responseCount: 1
  }
  const rootGuestbook: Guestbook = {
    id: 11,
    name: 'Alpha Root Guestbook',
    enabled: true,
    emailRequired: true,
    nameRequired: false,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [],
    createTime: '2025-01-01T00:00:00.000Z',
    dataverseId: 1,
    usageCount: 1,
    responseCount: 2
  }
  const localGuestbookLater: Guestbook = {
    id: 12,
    name: 'zeta local guestbook',
    enabled: true,
    emailRequired: true,
    nameRequired: false,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [
      { question: 'Q1', required: false, displayOrder: 1, type: 'text', hidden: false }
    ],
    createTime: '2027-01-01T00:00:00.000Z',
    dataverseId: 17,
    usageCount: 3,
    responseCount: 4
  }
  const localGuestbookMostQuestions: Guestbook = {
    id: 13,
    name: 'Beta Local Guestbook',
    enabled: false,
    emailRequired: true,
    nameRequired: false,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [
      { question: 'Q1', required: false, displayOrder: 1, type: 'text', hidden: false },
      { question: 'Q2', required: false, displayOrder: 2, type: 'text', hidden: false }
    ],
    createTime: '2024-01-01T00:00:00.000Z',
    dataverseId: 17,
    usageCount: 8,
    responseCount: 6
  }
  const guestbookWithoutStats: Guestbook = {
    id: 14,
    name: 'Stats Missing Guestbook',
    enabled: true,
    emailRequired: false,
    nameRequired: false,
    institutionRequired: false,
    positionRequired: false,
    customQuestions: [],
    createTime: '2026-06-01T00:00:00.000Z',
    dataverseId: 17
  }

  const TranslationPreloader = ({ children }: { children: ReactNode }) => {
    useTranslation('guestbooks')

    return <>{children}</>
  }

  const LocationDisplay = () => {
    const location = useLocation()

    return <div data-testid="location-display">{location.pathname}</div>
  }

  const defaultGuestbooks = [
    guestbook,
    rootGuestbook,
    localGuestbookLater,
    localGuestbookMostQuestions
  ]
  const currentCollectionGuestbooks = [
    guestbook,
    localGuestbookLater,
    localGuestbookMostQuestions,
    guestbookWithoutStats
  ]

  beforeEach(() => {
    toast.dismiss()
    collection = CollectionMother.create({
      id: '17',
      name: 'SubCollection',
      guestbookRoot: false,
      hierarchy: UpwardHierarchyNodeMother.createSubCollection({
        id: '17',
        name: 'SubCollection',
        parent: UpwardHierarchyNodeMother.createCollection({
          id: 'root',
          name: 'Root'
        })
      })
    })
    collectionRepository.getById = cy.stub().callsFake(() => Promise.resolve({ ...collection }))
    collectionRepository.edit = cy
      .stub()
      .as('editCollection')
      .callsFake((_collectionId: string, updatedCollection: Partial<CollectionDTO>) => {
        collection = { ...collection, guestbookRoot: updatedCollection.guestbookRoot }
        return Promise.resolve()
      })

    guestbookRepository = {
      createGuestbook: cy.stub(),
      editGuestbook: cy.stub(),
      getGuestbook: cy.stub(),
      getGuestbooksByCollectionId: cy
        .stub()
        .callsFake(
          (
            _collectionIdOrAlias: number | string,
            _includeStats = false,
            includeInherited = false
          ) => Promise.resolve(includeInherited ? defaultGuestbooks : currentCollectionGuestbooks)
        ),
      getGuestbookResponsesByGuestbookId: cy.stub(),
      setGuestbookEnabled: cy.stub().as('setGuestbookEnabled').resolves(undefined),
      downloadGuestbookResponsesByCollectionId: cy
        .stub()
        .as('downloadGuestbookResponsesByCollectionId')
        .resolves('name,email\nJane Doe,jane@example.com'),
      downloadGuestbookResponsesByGuestbookId: cy
        .stub()
        .as('downloadGuestbookResponsesByGuestbookId')
        .resolves('name,email\nJane Doe,jane@example.com'),
      assignDatasetGuestbook: cy.stub(),
      removeDatasetGuestbook: cy.stub()
    }

    cy.window().then((win) => {
      cy.stub(win.URL, 'createObjectURL').returns('blob:guestbook-download')
      cy.stub(win.URL, 'revokeObjectURL')
    })
  })

  afterEach(() => {
    toast.dismiss()
  })

  const mountComponent = (collectionId = '17') =>
    cy.customMount(
      <WithRepositories guestbookRepository={guestbookRepository}>
        <Suspense fallback="loading">
          <TranslationPreloader>
            <Guestbooks collectionRepository={collectionRepository} collectionId={collectionId} />
            <LocationDisplay />
          </TranslationPreloader>
        </Suspense>
      </WithRepositories>
    )

  const getRenderedGuestbookNames = () =>
    cy
      .get('tbody tr td:first-child')
      .then(($cells) => [...$cells].map((cell) => cell.textContent?.trim() ?? ''))

  it('downloads guestbook responses from the guestbook page ui', () => {
    const createElementSpy = cy.spy(document, 'createElement')

    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'Download responses' })
      .click()

    cy.get('@downloadGuestbookResponsesByGuestbookId').should('have.been.calledOnceWith', 17, 10)
    cy.then(() => {
      expect(createElementSpy).to.have.been.calledWith('a')
    })
    cy.window().then((win) => {
      expect(win.URL['createObjectURL']).to.have.been.called
      expect(win.URL['revokeObjectURL']).to.have.been.called
    })
    cy.findByText('Your download has started.').should('exist')
  })

  it('navigates to the guestbook responses page from the view responses action', () => {
    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'View Responses' })
      .click()

    cy.findByTestId('location-display').should('have.text', '/17/guestbooks/10/responses')
  })

  it('navigates to the create guestbook page from the copy action', () => {
    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook').findByRole('button', { name: 'Copy' }).click()

    cy.findByTestId('location-display').should('have.text', '/17/guestbooks/create')
  })

  it('sorts guestbooks by name and toggles sort direction on repeated clicks', () => {
    mountComponent()

    cy.findByRole('button', { name: /Guestbook Name/i }).click()
    cy.findByRole('button', { name: /Guestbook Name/i })
      .should('have.attr', 'aria-pressed', 'true')
      .invoke('attr', 'class')
      .should('include', 'sort-button-active')
    cy.findByRole('button', { name: /Guestbook Name/i })
      .closest('th')
      .invoke('attr', 'class')
      .should('include', 'sort-header-active')
    getRenderedGuestbookNames().should('deep.equal', [
      'Alpha Root Guestbook',
      'Beta Local Guestbook',
      'Downloadable Guestbook',
      'zeta local guestbook'
    ])

    cy.findByRole('button', { name: /Guestbook Name/i }).click()
    getRenderedGuestbookNames().should('deep.equal', [
      'zeta local guestbook',
      'Downloadable Guestbook',
      'Beta Local Guestbook',
      'Alpha Root Guestbook'
    ])
  })

  it('sorts guestbooks by created date', () => {
    mountComponent()

    cy.findByRole('button', { name: /Created/i }).click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Beta Local Guestbook',
      'Alpha Root Guestbook',
      'Downloadable Guestbook',
      'zeta local guestbook'
    ])
  })

  it('sorts guestbooks by usage count', () => {
    mountComponent()

    cy.get('thead')
      .findByRole('button', { name: /^Usage$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Alpha Root Guestbook',
      'zeta local guestbook',
      'Downloadable Guestbook',
      'Beta Local Guestbook'
    ])
  })

  it('sorts guestbooks by usage count with missing stats treated as zero and toggles direction', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves([
      guestbook,
      guestbookWithoutStats,
      localGuestbookLater
    ])

    mountComponent()

    cy.get('thead')
      .findByRole('button', { name: /^Usage$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Stats Missing Guestbook',
      'zeta local guestbook',
      'Downloadable Guestbook'
    ])

    cy.contains('tbody tr', 'Stats Missing Guestbook').within(() => {
      cy.get('td').eq(2).should('have.text', '0')
      cy.get('td').eq(3).should('have.text', '0')
    })

    cy.get('thead')
      .findByRole('button', { name: /^Usage$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Downloadable Guestbook',
      'zeta local guestbook',
      'Stats Missing Guestbook'
    ])
  })

  it('sorts guestbooks by response count', () => {
    mountComponent()

    cy.get('thead')
      .findByRole('button', { name: /^Responses$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Downloadable Guestbook',
      'Alpha Root Guestbook',
      'zeta local guestbook',
      'Beta Local Guestbook'
    ])
  })

  it('sorts guestbooks by response count with missing stats treated as zero and toggles direction', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves([
      guestbook,
      guestbookWithoutStats,
      localGuestbookLater
    ])

    mountComponent()

    cy.get('thead')
      .findByRole('button', { name: /^Responses$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'Stats Missing Guestbook',
      'Downloadable Guestbook',
      'zeta local guestbook'
    ])

    cy.get('thead')
      .findByRole('button', { name: /^Responses$/i })
      .click()

    getRenderedGuestbookNames().should('deep.equal', [
      'zeta local guestbook',
      'Downloadable Guestbook',
      'Stats Missing Guestbook'
    ])
  })

  it('prefills usage and response counts from the guestbooks stats payload', () => {
    mountComponent()

    cy.get('tbody tr')
      .eq(0)
      .within(() => {
        cy.get('td').eq(2).should('have.text', '5')
        cy.get('td').eq(3).should('have.text', '1')
      })

    cy.get('tbody tr')
      .eq(3)
      .within(() => {
        cy.get('td').eq(2).should('have.text', '8')
        cy.get('td').eq(3).should('have.text', '6')
      })

    cy.wrap(
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    ).should('have.been.calledWith', '17', true, true)
    cy.wrap(
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    ).should('have.been.calledWith', '17', false, false)
  })

  it('reads inherited guestbooks from the saved setting and persists only the inverse checkbox value across remounts', () => {
    mountComponent()

    cy.findByLabelText('Include Guestbooks from Root').should('be.checked')
    cy.findByText('Alpha Root Guestbook').should('exist')
    cy.get('@editCollection').should('not.have.been.called')

    cy.findByLabelText('Include Guestbooks from Root').click()

    cy.get('@editCollection').should('have.been.calledOnceWithExactly', '17', {
      guestbookRoot: true
    })
    cy.findByLabelText('Include Guestbooks from Root').should('not.be.checked').and('be.enabled')
    cy.findByText('Guestbook inheritance updated.').should('be.visible')
    cy.findByText('Stats Missing Guestbook').should('exist')
    getRenderedGuestbookNames().should('deep.equal', [
      'Downloadable Guestbook',
      'zeta local guestbook',
      'Beta Local Guestbook',
      'Stats Missing Guestbook'
    ])

    mountComponent()

    cy.findByLabelText('Include Guestbooks from Root').should('not.be.checked')
    cy.findByText('Alpha Root Guestbook').should('not.exist')
    cy.findByText('Stats Missing Guestbook').should('exist')
    cy.get('@editCollection').should('have.been.calledOnce')

    cy.findByLabelText('Include Guestbooks from Root').click()

    cy.get('@editCollection').should('have.been.calledTwice')
    cy.get('@editCollection')
      .its('secondCall.args')
      .should('deep.equal', ['17', { guestbookRoot: false }])
    cy.findByLabelText('Include Guestbooks from Root').should('be.checked').and('be.enabled')
    cy.findByText('Alpha Root Guestbook').should('exist')
    getRenderedGuestbookNames().should('deep.equal', [
      'Downloadable Guestbook',
      'Alpha Root Guestbook',
      'zeta local guestbook',
      'Beta Local Guestbook'
    ])
  })

  it('starts unchecked with only local guestbooks when the backend stops inheritance', () => {
    collection.guestbookRoot = true

    mountComponent()

    cy.findByLabelText('Include Guestbooks from Root').should('not.be.checked')
    cy.findByText('Stats Missing Guestbook').should('exist')
    getRenderedGuestbookNames().should('deep.equal', [
      'Downloadable Guestbook',
      'zeta local guestbook',
      'Beta Local Guestbook',
      'Stats Missing Guestbook'
    ])
    cy.findByText('Alpha Root Guestbook').should('not.exist')
    cy.get('@editCollection').should('not.have.been.called')
  })

  it('disables further changes and keeps the confirmed checkbox and list until the save succeeds', () => {
    const { promise: pendingSave, resolve: resolveSave } = Promise.withResolvers<void>()
    ;(collectionRepository.edit as Cypress.Agent<sinon.SinonStub>).returns(pendingSave)

    mountComponent()

    cy.findByLabelText('Include Guestbooks from Root').should('be.checked').click()
    cy.findByLabelText('Include Guestbooks from Root')
      .should('be.disabled')
      .and('be.checked')
      .then(($checkbox) => {
        $checkbox[0].click()
      })
    cy.findByText('Alpha Root Guestbook').should('exist')
    cy.findByText('Stats Missing Guestbook').should('not.exist')
    cy.findByText('Guestbook inheritance updated.').should('not.exist')
    cy.get('@editCollection').should('have.been.calledOnceWithExactly', '17', {
      guestbookRoot: true
    })

    cy.then(() => {
      resolveSave()
    })

    cy.findByLabelText('Include Guestbooks from Root').should('be.enabled').and('not.be.checked')
    cy.findByText('Stats Missing Guestbook').should('exist')
    cy.findByText('Alpha Root Guestbook').should('not.exist')
    cy.findByText('Guestbook inheritance updated.').should('be.visible')
    cy.get('@editCollection').should('have.been.calledOnce')
  })

  const failedInheritanceSaves = [
    {
      description: 'keeps inheritance enabled when saving its exclusion fails',
      guestbookRoot: false,
      checked: true,
      attemptedGuestbookRoot: true,
      error: new Error('update failed'),
      guestbookNames: [
        'Downloadable Guestbook',
        'Alpha Root Guestbook',
        'zeta local guestbook',
        'Beta Local Guestbook'
      ]
    },
    {
      description: 'keeps inheritance disabled when enabling it is rejected for lack of permission',
      guestbookRoot: true,
      checked: false,
      attemptedGuestbookRoot: false,
      error: new WriteError('[403] Not authorized to modify this Dataverse'),
      guestbookNames: [
        'Downloadable Guestbook',
        'zeta local guestbook',
        'Beta Local Guestbook',
        'Stats Missing Guestbook'
      ]
    }
  ]

  failedInheritanceSaves.forEach(
    ({ description, guestbookRoot, checked, attemptedGuestbookRoot, error, guestbookNames }) => {
      it(description, () => {
        collection.guestbookRoot = guestbookRoot
        ;(collectionRepository.edit as Cypress.Agent<sinon.SinonStub>).rejects(error)

        mountComponent()

        cy.findByLabelText('Include Guestbooks from Root')
          .should('have.prop', 'checked', checked)
          .click()

        cy.findByRole('alert')
          .should('be.visible')
          .and(
            'contain.text',
            'Failed to update guestbook inheritance. Your previous setting has been kept.'
          )
        cy.findByLabelText('Include Guestbooks from Root')
          .should('have.prop', 'checked', checked)
          .and('be.enabled')
        getRenderedGuestbookNames().should('deep.equal', guestbookNames)
        cy.findByText('Guestbook inheritance updated.').should('not.exist')
        cy.get('@editCollection').should('have.been.calledOnceWithExactly', '17', {
          guestbookRoot: attemptedGuestbookRoot
        })
      })
    }
  )

  it('preserves inherited guestbooks but disables saving when the backend omits the setting', () => {
    collection.guestbookRoot = undefined

    mountComponent()

    cy.findByRole('alert')
      .should('be.visible')
      .and(
        'contain.text',
        'This Dataverse installation does not expose the guestbook inheritance setting.'
      )
    cy.findByLabelText('Include Guestbooks from Root')
      .should('be.checked')
      .and('be.disabled')
      .then(($checkbox) => {
        $checkbox[0].click()
      })
    cy.findByText('Downloadable Guestbook').should('exist')
    cy.findByText('Alpha Root Guestbook').should('exist')
    cy.get('@editCollection').should('not.have.been.called')
    cy.findByText('Guestbook inheritance updated.').should('not.exist')
  })

  it('stops inherited guestbooks at a parent that disables inheritance', () => {
    const parentHierarchy = UpwardHierarchyNodeMother.createSubCollection({
      id: 'parent-alias',
      name: 'Parent',
      parent: UpwardHierarchyNodeMother.createCollection({ id: 'root', name: 'Root' })
    })
    collection = CollectionMother.create({
      id: '17',
      numericId: 17,
      guestbookRoot: false,
      hierarchy: UpwardHierarchyNodeMother.createSubCollection({
        id: '17',
        name: 'SubCollection',
        parent: parentHierarchy
      })
    })
    const parentCollection = CollectionMother.create({
      id: 'parent-alias',
      numericId: 18,
      guestbookRoot: true,
      hierarchy: parentHierarchy
    })
    collectionRepository.getById = cy
      .stub()
      .callsFake((id: string) =>
        Promise.resolve(id === 'parent-alias' ? parentCollection : { ...collection })
      )
    const parentGuestbook = {
      ...rootGuestbook,
      id: 21,
      dataverseId: 18,
      name: 'Parent Guestbook'
    }
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (_id, _includeStats, includeInherited) =>
        Promise.resolve(
          includeInherited ? [rootGuestbook, parentGuestbook, guestbook] : [guestbook]
        )
    )

    mountComponent()

    cy.findByText('Downloadable Guestbook').should('exist')
    cy.findByText('Parent Guestbook').should('exist')
    cy.findByText('Alpha Root Guestbook').should('not.exist')
    cy.findByLabelText('Include Guestbooks from Parent').should('be.checked')
  })
  ;['succeeds', 'fails'].forEach((outcome) => {
    it(`ignores the old collection save when it ${outcome} after switching collections`, () => {
      const {
        promise: pendingSave,
        resolve: resolveSave,
        reject: rejectSave
      } = Promise.withResolvers<void>()
      ;(collectionRepository.edit as Cypress.Agent<sinon.SinonStub>).returns(pendingSave)
      const otherCollection = CollectionMother.create({
        id: '18',
        name: 'OtherCollection',
        guestbookRoot: false,
        hierarchy: UpwardHierarchyNodeMother.createSubCollection({
          id: '18',
          name: 'OtherCollection',
          parent: UpwardHierarchyNodeMother.createCollection({
            id: 'root',
            name: 'Root'
          })
        })
      })
      collectionRepository.getById = cy
        .stub()
        .callsFake((collectionId: string) =>
          Promise.resolve(collectionId === '18' ? otherCollection : { ...collection })
        )
      ;(
        guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
      ).callsFake((collectionId: string, _includeStats = false, includeInherited = false) => {
        if (collectionId === '18') {
          return Promise.resolve([
            { ...guestbook, id: 20, name: 'Other Collection Guestbook', dataverseId: 18 }
          ])
        }
        return Promise.resolve(includeInherited ? defaultGuestbooks : currentCollectionGuestbooks)
      })
      const CollectionSwitcher = () => {
        const [collectionId, setCollectionId] = useState('17')

        return (
          <>
            <button onClick={() => setCollectionId('18')}>Switch collection</button>
            <Guestbooks collectionRepository={collectionRepository} collectionId={collectionId} />
          </>
        )
      }

      cy.customMount(
        <WithRepositories guestbookRepository={guestbookRepository}>
          <Suspense fallback="loading">
            <TranslationPreloader>
              <CollectionSwitcher />
            </TranslationPreloader>
          </Suspense>
        </WithRepositories>
      )

      cy.findByLabelText('Include Guestbooks from Root').should('be.checked').click()
      cy.findByLabelText('Include Guestbooks from Root').should('be.disabled')
      cy.findByRole('button', { name: 'Switch collection' }).click()
      cy.findByRole('heading', { name: 'OtherCollection' }).should('be.visible')
      cy.findByLabelText('Include Guestbooks from Root').should('be.checked').and('be.enabled')
      cy.findByText('Other Collection Guestbook').should('exist')

      cy.then(() => {
        if (outcome === 'succeeds') {
          resolveSave()
        } else {
          rejectSave(new Error('old collection update failed'))
        }
        return pendingSave.catch(() => undefined)
      })

      cy.findByLabelText('Include Guestbooks from Root').should('be.checked').and('be.enabled')
      getRenderedGuestbookNames().should('deep.equal', ['Other Collection Guestbook'])
      cy.findByText('Guestbook inheritance updated.').should('not.exist')
      cy.findByText(
        'Failed to update guestbook inheritance. Your previous setting has been kept.'
      ).should('not.exist')
      cy.get('@editCollection').should('have.been.calledOnceWithExactly', '17', {
        guestbookRoot: true
      })
    })
  })

  it('hides the include guestbooks checkbox at the root collection', () => {
    collectionRepository.getById = cy.stub().resolves(
      CollectionMother.create({
        id: 'root',
        name: 'Root',
        hierarchy: UpwardHierarchyNodeMother.createCollection({
          id: 'root',
          name: 'Root'
        })
      })
    )

    cy.customMount(
      <WithRepositories guestbookRepository={guestbookRepository}>
        <Suspense fallback="loading">
          <TranslationPreloader>
            <Guestbooks collectionRepository={collectionRepository} collectionId="root" />
          </TranslationPreloader>
        </Suspense>
      </WithRepositories>
    )

    cy.findByLabelText('Include Guestbooks from Root').should('not.exist')
  })

  it('uses Parent in the include guestbooks checkbox label when the parent hierarchy name is missing', () => {
    const parentNodeWithoutName = new UpwardHierarchyNode(
      undefined as unknown as string,
      DvObjectType.COLLECTION,
      'root'
    )
    const subCollectionNode = new UpwardHierarchyNode(
      'SubCollection',
      DvObjectType.COLLECTION,
      '17',
      undefined,
      undefined,
      true,
      parentNodeWithoutName
    )
    collectionRepository.getById = cy.stub().resolves(
      CollectionMother.create({
        id: '17',
        name: 'SubCollection',
        hierarchy: subCollectionNode
      })
    )

    mountComponent()

    cy.findByLabelText('Include Guestbooks from Parent').should('exist')
  })

  it('renders the collection not found page when the collection cannot be fetched', () => {
    collectionRepository.getById = cy.stub().rejects(new Error('missing collection'))

    mountComponent()

    cy.findByTestId('not-found-page').should('exist')
    cy.findByText(/We can't find the/i).should('exist')
    cy.findByText('Collection').should('exist')
  })

  it('opens and closes the preview guestbook modal from the page ui', () => {
    mountComponent()

    cy.findAllByRole('button', { name: 'Preview' }).first().click()
    cy.findByRole('dialog').should('be.visible')
    cy.findByText('Preview Guestbook').should('exist')
    cy.findByText('Close').click()
    cy.findByRole('dialog').should('not.exist')
  })

  it('downloads all guestbook responses from the dataverse use case', () => {
    const createElementSpy = cy.spy(document, 'createElement')

    mountComponent()

    cy.findByText('Download All Responses').click()

    cy.get('@downloadGuestbookResponsesByCollectionId').should('have.been.calledOnceWith', '17')
    cy.then(() => {
      expect(createElementSpy).to.have.been.calledWith('a')
    })
    cy.window().then((win) => {
      expect(win.URL['createObjectURL']).to.have.been.called
      expect(win.URL['revokeObjectURL']).to.have.been.called
    })
    cy.findByText('Your download has started.').should('exist')
  })

  it('hides download all responses when there are no guestbooks', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves(
      []
    )

    mountComponent()

    cy.findByText('Download All Responses').should('not.exist')
    cy.findByText('Why Use Guestbooks?').should('exist')
  })

  it('hides download all responses when no guestbook has responses', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).resolves([
      {
        ...guestbook,
        responseCount: 0
      },
      {
        ...localGuestbookLater,
        responseCount: undefined
      }
    ])

    mountComponent()

    cy.findByText('Download All Responses').should('not.exist')
    cy.findByText('Downloadable Guestbook').should('exist')
    cy.findByText('zeta local guestbook').should('exist')
  })

  it('toggles a guestbook through the setGuestbookEnabled use case and refreshes the table', () => {
    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'Disable' })
      .click()

    cy.get('@setGuestbookEnabled').should('have.been.calledOnceWith', 17, 10, false)
    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'Enable' })
      .should('exist')
    cy.findByText('The guestbook status has been updated.').should('exist')
  })

  it('only shows preview, copy, download, and view responses actions for inherited guestbooks from a parent collection', () => {
    mountComponent()

    cy.contains('tbody tr', 'Alpha Root Guestbook').within(() => {
      cy.findByText('Guestbook created at root').should('exist')
      cy.findByRole('button', { name: 'Disable' }).should('not.exist')
      cy.findByRole('button', { name: 'Enable' }).should('not.exist')
      cy.findByRole('button', { name: 'Preview' }).should('exist')
      cy.findByRole('button', { name: 'Copy' }).should('exist')
      cy.findByRole('button', { name: 'Edit' }).should('not.exist')
      cy.findByRole('button', { name: 'Download responses' }).should('exist')
      cy.findByRole('button', { name: 'View Responses' }).should('exist')
    })

    cy.contains('tbody tr', 'Downloadable Guestbook').within(() => {
      cy.findByRole('button', { name: 'Disable' }).should('exist')
      cy.findByRole('button', { name: 'Edit' }).should('exist')
    })
  })

  it('keeps current collection guestbook actions when the collection id is an alias', () => {
    collectionRepository.getById = cy.stub().resolves(
      CollectionMother.create({
        id: 'subcollection',
        name: 'SubCollection',
        guestbookRoot: false,
        hierarchy: UpwardHierarchyNodeMother.createSubCollection({
          id: 'subcollection',
          name: 'SubCollection',
          parent: UpwardHierarchyNodeMother.createCollection({
            id: 'root',
            name: 'Root'
          })
        })
      })
    )

    mountComponent('subcollection')

    cy.contains('tbody tr', 'Downloadable Guestbook').within(() => {
      cy.findByText(/Guestbook created at/i).should('not.exist')
      cy.findByRole('button', { name: 'Disable' }).should('exist')
      cy.findByRole('button', { name: 'Edit' }).should('exist')
    })

    cy.contains('tbody tr', 'Alpha Root Guestbook').within(() => {
      cy.findByText('Guestbook created at root').should('exist')
      cy.findByRole('button', { name: 'Disable' }).should('not.exist')
      cy.findByRole('button', { name: 'Edit' }).should('not.exist')
    })
  })

  it('shows an error when toggling guestbook status fails', () => {
    ;(guestbookRepository.setGuestbookEnabled as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('toggle failed')
    )

    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'Disable' })
      .click()

    cy.findByText(/Something went wrong updating the guestbook status. Try again later.*/i).should(
      'exist'
    )
  })

  it('shows an error when guestbook response download fails', () => {
    ;(
      guestbookRepository.downloadGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).rejects(new Error('download failed'))

    mountComponent()

    cy.contains('tbody tr', 'Downloadable Guestbook')
      .findByRole('button', { name: 'Download responses' })
      .click()

    cy.findByText(
      /Something went wrong downloading guestbook responses. Try again later.*/i
    ).should('exist')
  })

  it('shows an error when downloading all guestbook responses fails', () => {
    ;(
      guestbookRepository.downloadGuestbookResponsesByCollectionId as Cypress.Agent<sinon.SinonStub>
    ).rejects(new Error('download failed'))

    mountComponent()

    cy.findByText('Download All Responses').click()

    cy.findByText(
      /Something went wrong downloading guestbook responses. Try again later.*/i
    ).should('exist')
  })

  it('shows an error alert when fetching guestbooks fails', () => {
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('unexpected')
    )

    mountComponent()

    cy.findByRole('alert')
      .should('exist')
      .and(
        'contain.text',
        'Something went wrong getting guestbooks by collection id. Try again later.'
      )
  })
})
