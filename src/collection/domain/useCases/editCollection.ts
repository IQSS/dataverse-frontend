import { CollectionRepository } from '../repositories/CollectionRepository'
import { CollectionDTO } from './DTOs/CollectionDTO'

export async function editCollection(
  collectionRepository: CollectionRepository,
  updatedCollection: Partial<CollectionDTO>,
  collectionId: string
): Promise<void> {
  return collectionRepository.edit(collectionId, updatedCollection)
}
