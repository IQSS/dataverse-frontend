import { Collection as JSCollection, DvObjectType } from '@iqss/dataverse-client-javascript'
import { JSCollectionMapper } from '@/collection/infrastructure/mappers/JSCollectionMapper'

const sdkCollection: JSCollection = {
  id: 17,
  alias: 'subcollection',
  name: 'SubCollection',
  isReleased: true,
  isPartOf: {
    type: DvObjectType.DATAVERSE,
    identifier: 'root',
    displayName: 'Root',
    isReleased: true
  },
  type: 'UNCATEGORIZED',
  isMetadataBlockRoot: false,
  isFacetRoot: false,
  childCount: 0
}

describe('JSCollectionMapper guestbook inheritance', () => {
  it('keeps the numeric collection identifier separately from its routing alias', () => {
    const collection = JSCollectionMapper.toCollection(sdkCollection)

    expect(collection.id).to.equal('subcollection')
    expect(collection.numericId).to.equal(17)
  })

  it('preserves true when the SDK collection stops guestbook inheritance', () => {
    const collection = JSCollectionMapper.toCollection({ ...sdkCollection, guestbookRoot: true })

    expect(collection.guestbookRoot).to.equal(true)
  })

  it('preserves false when the SDK collection includes inherited guestbooks', () => {
    const collection = JSCollectionMapper.toCollection({ ...sdkCollection, guestbookRoot: false })

    expect(collection.guestbookRoot).to.equal(false)
  })

  it('keeps an unexposed setting undefined instead of enabling inheritance', () => {
    const collection = JSCollectionMapper.toCollection(sdkCollection)

    expect(collection.guestbookRoot).to.equal(undefined)
  })
})
