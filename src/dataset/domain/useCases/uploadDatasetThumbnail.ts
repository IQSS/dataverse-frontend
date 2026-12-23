import { DatasetRepository } from '../repositories/DatasetRepository'

export function uploadDatasetThumbnail(
  datasetId: string | number,
  image: Blob,
  datasetRepository: DatasetRepository
): Promise<void> {
  return datasetRepository.uploadThumbnail(datasetId, image)
}
