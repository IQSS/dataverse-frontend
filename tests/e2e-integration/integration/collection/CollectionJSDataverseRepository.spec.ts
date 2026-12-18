import { TestsUtils } from '../../shared/TestsUtils'
import { CollectionHelper } from '../../shared/collection/CollectionHelper'
import { CollectionJSDataverseRepository } from '../../../../src/collection/infrastructure/repositories/CollectionJSDataverseRepository'
import { expect } from 'chai'
import {
  DvObjectType,
  UpwardHierarchyNode
} from '../../../../src/shared/hierarchy/domain/models/UpwardHierarchyNode'
import { Collection } from '../../../../src/collection/domain/models/Collection'
import { CollectionType } from '@/collection/domain/models/CollectionType'

const collectionRepository = new CollectionJSDataverseRepository()

const collectionExpected: Omit<Collection, 'numericId'> = {
  id: 'new-collection',
  name: 'Scientific Research',
  description: 'We do all the science.',
  isReleased: false,
  affiliation: 'Scientific Research University',
  hierarchy: new UpwardHierarchyNode(
    'Scientific Research',
    DvObjectType.COLLECTION,
    'new-collection',
    undefined,
    undefined,
    undefined,
    new UpwardHierarchyNode('Root', DvObjectType.COLLECTION, 'root', undefined, undefined, true)
  ),
  inputLevels: undefined,
  type: CollectionType.LABORATORY,
  contacts: [
    {
      email: 'pi@example.edu',
      displayOrder: 0
    },
    {
      email: 'student@example.edu',
      displayOrder: 1
    }
  ],
  isMetadataBlockRoot: false,
  isFacetRoot: false,
  guestbookRoot: false,
  childCount: 0,
  allowedDatasetTypes: undefined
}

describe('Collection JSDataverse Repository', () => {
  beforeEach(() => {
    TestsUtils.login().then((token) => {
      cy.wrap(TestsUtils.setup(token))
    })
  })

  it('gets the collection by id', async () => {
    const collectionResponse = await CollectionHelper.create('new-collection')

    await collectionRepository.getById(collectionResponse.id).then((collection) => {
      if (!collection) {
        throw new Error('Collection not found')
      }

      const { numericId, ...collectionMetadata } = collection
      expect(numericId).to.be.a('number').and.to.be.greaterThan(0)
      expect(collectionMetadata).to.deep.equal(collectionExpected)
    })
  })

  it('persists guestbook inheritance through partial updates without changing collection metadata', async () => {
    const collectionResponse = await CollectionHelper.create(`test-inheritance-${Date.now()}`)
    const originalCollection = await collectionRepository.getById(collectionResponse.id)

    for (const guestbookRoot of [true, false]) {
      await collectionRepository.edit(collectionResponse.id, { guestbookRoot })

      const savedCollection = await collectionRepository.getById(collectionResponse.id)
      expect(savedCollection).to.deep.equal({ ...originalCollection, guestbookRoot })
    }
  })

  it('publishes the collection', async () => {
    const timestamp = new Date().valueOf()
    const uniqueCollectionId = `test-publish-collection-${timestamp}`
    const collectionResponse = await CollectionHelper.create(uniqueCollectionId)

    await collectionRepository.publish(collectionResponse.id)
    await collectionRepository.getById(collectionResponse.id).then((collection) => {
      if (!collection) {
        throw new Error('Collection not found')
      }

      expect(collection.isReleased).to.deep.equal(true)
    })
  })
})
