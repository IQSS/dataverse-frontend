import { DatasetRepository } from '../repositories/DatasetRepository'

export function setDatasetThumbnailFromFile(
  datasetId: string | number,
  fileId: number,
  datasetRepository: DatasetRepository
): Promise<void> {
  return datasetRepository.setThumbnailFromFile(datasetId, fileId)
}
