import { DatasetThumbnailCandidate } from '../models/DatasetThumbnailCandidate'
import { DatasetRepository } from '../repositories/DatasetRepository'

export function getDatasetThumbnailCandidates(
  datasetId: string | number,
  datasetRepository: DatasetRepository
): Promise<DatasetThumbnailCandidate[]> {
  return datasetRepository.getThumbnailCandidates(datasetId)
}
