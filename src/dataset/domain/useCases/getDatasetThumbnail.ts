import { DatasetRepository } from '../repositories/DatasetRepository'

export function getDatasetThumbnail(
  datasetId: string | number,
  datasetRepository: DatasetRepository
): Promise<Blob | undefined> {
  return datasetRepository.getThumbnail(datasetId)
}
