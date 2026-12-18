import { act, renderHook, waitFor } from '@testing-library/react'
import { ReadError } from '@iqss/dataverse-client-javascript'
import { Collection } from '@/collection/domain/models/Collection'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import {
  DvObjectType,
  UpwardHierarchyNode
} from '@/shared/hierarchy/domain/models/UpwardHierarchyNode'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { useGetGuestbooksByCollectionId } from '@/sections/guestbooks/useGetGuestbooksByCollectionId'
import { createGuestbookRepositoryStub } from './createGuestbookRepositoryStub'

const guestbook: Guestbook = {
  id: 10,
  name: 'Guestbook Test',
  enabled: true,
  nameRequired: true,
  emailRequired: true,
  institutionRequired: false,
  positionRequired: false,
  customQuestions: [],
  createTime: '2026-01-01T00:00:00.000Z',
  dataverseId: 1,
  usageCount: 2,
  responseCount: 4
}

describe('useGetGuestbooksByCollectionId', () => {
  let guestbookRepository: GuestbookRepository

  beforeEach(() => {
    guestbookRepository = createGuestbookRepositoryStub()
  })

  const createHierarchy = (settings: (boolean | undefined)[]) => {
    const collections = new Map<string, Collection>()
    let parent: UpwardHierarchyNode | undefined
    settings.forEach((guestbookRoot, index) => {
      const id = `collection-${index + 1}`
      const hierarchy = new UpwardHierarchyNode(
        id,
        DvObjectType.COLLECTION,
        id,
        undefined,
        undefined,
        true,
        parent
      )
      collections.set(
        id,
        CollectionMother.create({
          id,
          numericId: index + 1,
          guestbookRoot,
          hierarchy
        })
      )
      parent = hierarchy
    })
    const collectionRepository = {} as CollectionRepository
    collectionRepository.getById = cy
      .stub()
      .callsFake((id: string) => Promise.resolve(collections.get(id)))
    const guestbooks = settings.map((_, index) => ({
      ...guestbook,
      id: index + 10,
      name: `Guestbook ${index + 1}`,
      dataverseId: index + 1
    }))
    ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>).callsFake(
      (id: string, _includeStats, includeInherited) =>
        Promise.resolve(
          includeInherited
            ? guestbooks
            : guestbooks.filter((book) => book.dataverseId === collections.get(id)?.numericId)
        )
    )
    return {
      collections,
      collectionRepository,
      guestbooks,
      currentId: `collection-${settings.length}`
    }
  }

  const inheritanceCases: {
    description: string
    settings: (boolean | undefined)[]
    expectedOrigins: number[]
  }[] = [
    {
      description: 'includes the stopping parent but not its ancestors',
      settings: [true, true, false],
      expectedOrigins: [2, 3]
    },
    {
      description: 'keeps all ancestors when there is no intermediate boundary',
      settings: [true, false, false],
      expectedOrigins: [1, 2, 3]
    },
    {
      description: 'stops at a more distant boundary through an inheriting parent',
      settings: [true, true, false, false],
      expectedOrigins: [2, 3, 4]
    },
    {
      description: 'keeps the legacy inherited list when the setting is unavailable',
      settings: [undefined, undefined, undefined],
      expectedOrigins: [1, 2, 3]
    },
    {
      description: 'keeps only local guestbooks when the current collection stops inheritance',
      settings: [true, false, true],
      expectedOrigins: [3]
    }
  ]

  inheritanceCases.forEach(({ description, settings, expectedOrigins }) => {
    it(description, async () => {
      const { collectionRepository, guestbooks, currentId } = createHierarchy(settings)
      const { result } = renderHook(() =>
        useGetGuestbooksByCollectionId({
          guestbookRepository,
          collectionRepository,
          collectionIdOrAlias: currentId,
          includeInherited: true,
          includeStats: true
        })
      )

      await waitFor(() => {
        expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
      })

      expect(result.current.errorGetGuestbooksByCollectionId).to.equal(null)
      expect(result.current.guestbooks).to.deep.equal(
        guestbooks.filter((book) => expectedOrigins.includes(book.dataverseId))
      )
    })
  })

  it('does not display an unbounded list when reading an ancestor setting fails', async () => {
    const { collectionRepository, currentId } = createHierarchy([true, true, false])
    ;(collectionRepository.getById as Cypress.Agent<sinon.SinonStub>)
      .withArgs('collection-2')
      .rejects(new ReadError('[403] Forbidden'))
    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionRepository,
        collectionIdOrAlias: currentId,
        includeInherited: true
      })
    )

    await waitFor(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
    })

    expect(result.current.guestbooks).to.deep.equal([])
    expect(result.current.errorGetGuestbooksByCollectionId).to.equal(
      'Something went wrong getting guestbooks by collection id. Try again later.'
    )
  })
  ;['succeeds', 'fails'].forEach((outcome) => {
    it(`ignores an old ancestor lookup that ${outcome} after switching collections`, async () => {
      const { collectionRepository, collections, currentId } = createHierarchy([true, true, false])
      const { promise, resolve, reject } = Promise.withResolvers<Collection>()
      const oldParent = collections.get('collection-2') as Collection
      ;(collectionRepository.getById as Cypress.Agent<sinon.SinonStub>)
        .withArgs('collection-2')
        .returns(promise)
      const otherCollection = CollectionMother.create({
        id: 'other',
        numericId: 99,
        guestbookRoot: true
      })
      const otherGuestbook = { ...guestbook, id: 99, dataverseId: 99, name: 'Other Guestbook' }
      collections.set('other', otherCollection)
      ;(guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>)
        .withArgs('other')
        .resolves([otherGuestbook])
      const { result, rerender } = renderHook(
        ({ id }) =>
          useGetGuestbooksByCollectionId({
            guestbookRepository,
            collectionRepository,
            collectionIdOrAlias: id,
            includeInherited: true
          }),
        { initialProps: { id: currentId } }
      )

      await waitFor(() => {
        expect(collectionRepository.getById).to.have.been.calledWith('collection-2')
      })
      rerender({ id: 'other' })
      await waitFor(() => {
        expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
        expect(result.current.guestbooks).to.deep.equal([otherGuestbook])
      })

      await act(async () => {
        if (outcome === 'succeeds') {
          resolve(oldParent)
        } else {
          reject(new Error('old ancestor lookup failed'))
        }
        await promise.catch(() => undefined)
      })

      expect(result.current.guestbooks).to.deep.equal([otherGuestbook])
      expect(result.current.errorGetGuestbooksByCollectionId).to.equal(null)
      expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
    })
  })

  it('returns guestbooks when request succeeds', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.resolves([guestbook])

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({ guestbookRepository, collectionIdOrAlias: 1 })
    )

    expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(true)
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)
    expect(result.current.guestbooks).to.deep.equal([])

    await waitFor(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
      expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)
      expect(result.current.guestbooks).to.deep.equal([guestbook])
    })

    cy.wrap(getGuestbooksByCollectionIdStub).should('have.been.calledOnceWith', 1, false, false)
  })

  it('returns an empty array when request succeeds with a non-array payload', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.resolves({ guestbook })

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({ guestbookRepository, collectionIdOrAlias: 1 })
    )

    expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(true)
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)
    expect(result.current.guestbooks).to.deep.equal([])

    await waitFor(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
      expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)
      expect(result.current.guestbooks).to.deep.equal([])
    })

    cy.wrap(getGuestbooksByCollectionIdStub).should('have.been.calledOnceWith', 1, false, false)
  })

  it('passes includeStats=true when explicitly requested', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.resolves([guestbook])

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionIdOrAlias: 1,
        includeStats: true
      })
    )

    await waitFor(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
      expect(result.current.guestbooks).to.deep.equal([guestbook])
    })

    cy.wrap(getGuestbooksByCollectionIdStub).should('have.been.calledOnceWith', 1, true, false)
  })

  it('passes includeInherited=true when explicitly requested', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.resolves([guestbook])

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionIdOrAlias: 1,
        includeInherited: true
      })
    )

    await waitFor(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
      expect(result.current.guestbooks).to.deep.equal([guestbook])
    })

    cy.wrap(getGuestbooksByCollectionIdStub).should('have.been.calledOnceWith', 1, false, true)
  })
  ;['succeeds', 'fails'].forEach((outcome) => {
    it(`keeps the latest inheritance list when an older request ${outcome} afterward`, async () => {
      const {
        promise: inheritedGuestbooks,
        resolve: resolveInheritedGuestbooks,
        reject: rejectInheritedGuestbooks
      } = Promise.withResolvers<Guestbook[]>()
      const localGuestbook = { ...guestbook, id: 11, name: 'Local Guestbook' }
      const getGuestbooksByCollectionIdStub =
        guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
      getGuestbooksByCollectionIdStub.onFirstCall().returns(inheritedGuestbooks)
      getGuestbooksByCollectionIdStub.onSecondCall().resolves([localGuestbook])

      const { result, rerender } = renderHook(
        ({ includeInherited }) =>
          useGetGuestbooksByCollectionId({
            guestbookRepository,
            collectionIdOrAlias: 1,
            includeInherited
          }),
        { initialProps: { includeInherited: true } }
      )

      rerender({ includeInherited: false })

      await waitFor(() => {
        expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
        expect(result.current.guestbooks).to.deep.equal([localGuestbook])
      })

      await act(async () => {
        if (outcome === 'succeeds') {
          resolveInheritedGuestbooks([guestbook, localGuestbook])
        } else {
          rejectInheritedGuestbooks(new ReadError('old inheritance request failed'))
        }
        await inheritedGuestbooks.catch(() => undefined)
      })

      expect(result.current.guestbooks).to.deep.equal([localGuestbook])
      expect(result.current.errorGetGuestbooksByCollectionId).to.equal(null)
      expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
    })
  })

  it('keeps loading the latest inheritance list when an older request finishes first', async () => {
    const { promise: inheritedGuestbooks, resolve: resolveInheritedGuestbooks } =
      Promise.withResolvers<Guestbook[]>()
    const { promise: localGuestbooks, resolve: resolveLocalGuestbooks } =
      Promise.withResolvers<Guestbook[]>()
    const localGuestbook = { ...guestbook, id: 11, name: 'Local Guestbook' }
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.onFirstCall().returns(inheritedGuestbooks)
    getGuestbooksByCollectionIdStub.onSecondCall().returns(localGuestbooks)

    const { result, rerender } = renderHook(
      ({ includeInherited }) =>
        useGetGuestbooksByCollectionId({
          guestbookRepository,
          collectionIdOrAlias: 1,
          includeInherited
        }),
      { initialProps: { includeInherited: true } }
    )

    rerender({ includeInherited: false })

    await act(async () => {
      resolveInheritedGuestbooks([guestbook, localGuestbook])
      await inheritedGuestbooks
    })

    expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(true)
    expect(result.current.guestbooks).to.deep.equal([])
    expect(result.current.errorGetGuestbooksByCollectionId).to.equal(null)

    await act(async () => {
      resolveLocalGuestbooks([localGuestbook])
      await localGuestbooks
    })

    expect(result.current.isLoadingGuestbooksByCollectionId).to.equal(false)
    expect(result.current.guestbooks).to.deep.equal([localGuestbook])
  })

  it('does not fetch when collection id is undefined', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.resolves([guestbook])

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({ guestbookRepository, collectionIdOrAlias: undefined })
    )

    await act(() => {
      expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
      expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)
      return expect(result.current.guestbooks).to.deep.equal([])
    })

    cy.wrap(getGuestbooksByCollectionIdStub).should('not.have.been.called')
  })

  it('resets guestbooks and sets formatted message when request fails with ReadError', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.onFirstCall().resolves([guestbook])
    getGuestbooksByCollectionIdStub.onSecondCall().rejects(new ReadError('ReadError message'))

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionIdOrAlias: 1,
        autoFetch: false
      })
    )

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([guestbook])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal('ReadError message')
    expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
  })

  it('falls back to the raw ReadError message when no reason can be extracted', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.onFirstCall().resolves([guestbook])
    getGuestbooksByCollectionIdStub.onSecondCall().rejects(new ReadError('Raw read error message'))

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionIdOrAlias: 1,
        autoFetch: false
      })
    )

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([guestbook])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal('Raw read error message')
    expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
  })

  it('resets guestbooks and sets default message when request fails with non-ReadError', async () => {
    const getGuestbooksByCollectionIdStub =
      guestbookRepository.getGuestbooksByCollectionId as Cypress.Agent<sinon.SinonStub>
    getGuestbooksByCollectionIdStub.onFirstCall().resolves([guestbook])
    getGuestbooksByCollectionIdStub.onSecondCall().rejects(new Error('unexpected'))

    const { result } = renderHook(() =>
      useGetGuestbooksByCollectionId({
        guestbookRepository,
        collectionIdOrAlias: 1,
        autoFetch: false
      })
    )

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([guestbook])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(null)

    await act(async () => {
      await result.current.fetchGuestbooksByCollectionId()
    })

    expect(result.current.guestbooks).to.deep.equal([])
    expect(result.current.errorGetGuestbooksByCollectionId).to.deep.equal(
      'Something went wrong getting guestbooks by collection id. Try again later.'
    )
    expect(result.current.isLoadingGuestbooksByCollectionId).to.deep.equal(false)
  })
})
