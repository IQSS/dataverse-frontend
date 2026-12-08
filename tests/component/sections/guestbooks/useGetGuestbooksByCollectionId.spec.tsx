import { act, renderHook, waitFor } from '@testing-library/react'
import { ReadError } from '@iqss/dataverse-client-javascript'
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
