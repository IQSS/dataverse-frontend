import { DatasetRepository } from '../repositories/DatasetRepository'

export function deleteDatasetThumbnail(
  datasetId: string | number,
  datasetRepository: DatasetRepository
): Promise<void> {
  return datasetRepository.deleteThumbnail(datasetId)
}
