import { act, renderHook, waitFor } from '@testing-library/react'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { useDatasetThumbnailImage } from '@/sections/dataset/dataset-thumbnail/useDatasetThumbnailImage'

describe('useDatasetThumbnailImage', () => {
  let sandbox: sinon.SinonSandbox

  beforeEach(() => {
    sandbox = Cypress.sinon.createSandbox()
  })

  afterEach(() => sandbox.restore())

  function repository() {
    const getThumbnail = sandbox.stub().resolves(undefined)
    return {
      getThumbnail,
      repository: { getThumbnail } as unknown as DatasetRepository
    }
  }

  it('creates usable Blob URLs, revokes replaced URLs and releases the active URL on unmount', async () => {
    const first = new Blob(['first image'], { type: 'image/png' })
    const second = new Blob(['second image'], { type: 'image/jpeg' })
    const repo = repository()
    repo.getThumbnail.onFirstCall().resolves(first)
    repo.getThumbnail.onSecondCall().resolves(second)
    const create = sandbox.spy(URL, 'createObjectURL')
    const revoke = sandbox.spy(URL, 'revokeObjectURL')
    const hook = renderHook(({ id }) => useDatasetThumbnailImage(id, repo.repository), {
      initialProps: { id: 42 }
    })

    try {
      await waitFor(() => expect(hook.result.current.thumbnail).to.match(/^blob:/))
      const firstUrl = hook.result.current.thumbnail as string
      expect(await (await fetch(firstUrl)).text()).to.equal('first image')
      expect(create).to.have.been.calledOnceWithExactly(first)
      expect(revoke).not.to.have.been.calledWith(firstUrl)
      expect(hook.result.current.failed).to.equal(false)

      hook.rerender({ id: 43 })
      expect(hook.result.current.thumbnail).to.equal(undefined)
      await waitFor(() => expect(hook.result.current.thumbnail).to.match(/^blob:/))
      const secondUrl = hook.result.current.thumbnail as string
      expect(secondUrl).not.to.equal(firstUrl)
      expect(await (await fetch(secondUrl)).text()).to.equal('second image')
      expect(create).to.have.been.calledWithExactly(second)
      expect(revoke).to.have.been.calledOnceWithExactly(firstUrl)
      expect(revoke).not.to.have.been.calledWith(secondUrl)
      expect(repo.getThumbnail).to.have.been.calledWithExactly(42)
      expect(repo.getThumbnail).to.have.been.calledWithExactly(43)

      hook.unmount()
      expect(revoke).to.have.been.calledWithExactly(secondUrl)
      expect(revoke).to.have.been.calledTwice
    } finally {
      hook.unmount()
    }
  })

  it('skips undefined identifiers and distinguishes a failed read from confirmed absence', async () => {
    const repo = repository()
    repo.getThumbnail.onFirstCall().rejects(new Error('Thumbnail access denied'))
    const create = sandbox.spy(URL, 'createObjectURL')
    const hook = renderHook(
      ({ id }: { id: string | number | undefined }) =>
        useDatasetThumbnailImage(id, repo.repository),
      { initialProps: { id: undefined as string | number | undefined } }
    )

    try {
      expect(repo.getThumbnail).not.to.have.been.called
      expect(hook.result.current).to.deep.equal({ thumbnail: undefined, failed: false })
      hook.rerender({ id: 'doi:10.5072/FK2/PRIVATE' })
      await waitFor(() => expect(hook.result.current.failed).to.equal(true))
      expect(hook.result.current.thumbnail).to.equal(undefined)
      expect(repo.getThumbnail).to.have.been.calledOnceWithExactly('doi:10.5072/FK2/PRIVATE')

      hook.rerender({ id: 43 })
      await waitFor(() => expect(repo.getThumbnail).to.have.been.calledWithExactly(43))
      await act(() => Promise.resolve())
      expect(hook.result.current).to.deep.equal({ thumbnail: undefined, failed: false })
      expect(create).not.to.have.been.called
    } finally {
      hook.unmount()
    }
  })
  ;['resolve', 'reject'].forEach((settlement) => {
    it(`ignores a stale dataset read that later ${settlement}s`, async () => {
      const oldRead = Promise.withResolvers<Blob | undefined>()
      const activeImage = new Blob(['active image'], { type: 'image/png' })
      const repo = repository()
      repo.getThumbnail.onFirstCall().returns(oldRead.promise)
      repo.getThumbnail.onSecondCall().resolves(activeImage)
      const create = sandbox.spy(URL, 'createObjectURL')
      const hook = renderHook(({ id }) => useDatasetThumbnailImage(id, repo.repository), {
        initialProps: { id: 1 }
      })

      try {
        hook.rerender({ id: 2 })
        await waitFor(() => expect(hook.result.current.thumbnail).to.match(/^blob:/))
        const activeUrl = hook.result.current.thumbnail
        await act(async () => {
          if (settlement === 'resolve') oldRead.resolve(new Blob(['stale image']))
          else oldRead.reject(new Error('Old dataset is forbidden'))
          await oldRead.promise.catch(() => undefined)
        })
        expect(hook.result.current).to.deep.equal({ thumbnail: activeUrl, failed: false })
        expect(create).to.have.been.calledOnceWithExactly(activeImage)
      } finally {
        hook.unmount()
      }
    })
  })

  it('ignores the previous repository when its read resolves for the same dataset ID', async () => {
    const oldRead = Promise.withResolvers<Blob | undefined>()
    const oldRepo = repository()
    const newRepo = repository()
    oldRepo.getThumbnail.returns(oldRead.promise)
    const currentImage = new Blob(['current repository image'])
    newRepo.getThumbnail.resolves(currentImage)
    const create = sandbox.spy(URL, 'createObjectURL')
    const hook = renderHook(({ repo }) => useDatasetThumbnailImage(42, repo), {
      initialProps: { repo: oldRepo.repository }
    })

    try {
      hook.rerender({ repo: newRepo.repository })
      await waitFor(() => expect(hook.result.current.thumbnail).to.match(/^blob:/))
      const currentUrl = hook.result.current.thumbnail
      await act(async () => {
        oldRead.resolve(new Blob(['old repository image']))
        await oldRead.promise
      })
      expect(hook.result.current).to.deep.equal({ thumbnail: currentUrl, failed: false })
      expect(create).to.have.been.calledOnceWithExactly(currentImage)
    } finally {
      hook.unmount()
    }
  })

  it('does not reuse a private image while reauthorizing the same dataset', async () => {
    const repo = repository()
    const reread = Promise.withResolvers<Blob | undefined>()
    repo.getThumbnail.onFirstCall().resolves(new Blob(['private image']))
    repo.getThumbnail.onSecondCall().returns(reread.promise)
    const create = sandbox.spy(URL, 'createObjectURL')
    const revoke = sandbox.spy(URL, 'revokeObjectURL')
    const hook = renderHook(
      ({ id }: { id: number | undefined }) => useDatasetThumbnailImage(id, repo.repository),
      { initialProps: { id: 42 as number | undefined } }
    )

    try {
      await waitFor(() => expect(hook.result.current.thumbnail).to.match(/^blob:/))
      const url = hook.result.current.thumbnail
      hook.rerender({ id: undefined })
      expect(hook.result.current).to.deep.equal({ thumbnail: undefined, failed: false })
      expect(revoke).to.have.been.calledOnceWithExactly(url)
      expect(repo.getThumbnail).to.have.been.calledOnceWithExactly(42)

      hook.rerender({ id: 42 })
      expect(hook.result.current).to.deep.equal({ thumbnail: undefined, failed: false })
      expect(create).to.have.been.calledOnce
      await act(async () => {
        reread.reject(new Error('Thumbnail access denied'))
        await reread.promise.catch(() => undefined)
      })
      await waitFor(() => expect(hook.result.current.failed).to.equal(true))
      expect(hook.result.current.thumbnail).to.equal(undefined)
      expect(create).to.have.been.calledOnce
    } finally {
      hook.unmount()
    }
  })

  it('does not allocate a Blob URL when a pending read resolves after unmount', async () => {
    const pending = Promise.withResolvers<Blob | undefined>()
    const repo = repository()
    repo.getThumbnail.returns(pending.promise)
    const create = sandbox.spy(URL, 'createObjectURL')
    const revoke = sandbox.spy(URL, 'revokeObjectURL')
    const hook = renderHook(() => useDatasetThumbnailImage(42, repo.repository))

    hook.unmount()
    await act(async () => {
      pending.resolve(new Blob(['too late']))
      await pending.promise
    })
    expect(create).not.to.have.been.called
    expect(revoke).not.to.have.been.called
  })
})
