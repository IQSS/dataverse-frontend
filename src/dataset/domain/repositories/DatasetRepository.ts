import { Dataset, DatasetLock, TermsOfAccess } from '../models/Dataset'
import { DatasetVersionDiff } from '../models/DatasetVersionDiff'
import { DatasetPaginationInfo } from '../models/DatasetPaginationInfo'
import { DatasetDTO } from '../useCases/DTOs/DatasetDTO'
import { DatasetsWithCount } from '../models/DatasetsWithCount'
import { VersionUpdateType } from '../models/VersionUpdateType'
import { DatasetVersionSummarySubset } from '../models/DatasetVersionSummaryInfo'
import { DatasetDeaccessionDTO } from '../useCases/DTOs/DatasetDTO'
import { DatasetDownloadCount } from '../models/DatasetDownloadCount'
import { FormattedCitation, CitationFormat } from '../models/DatasetCitation'
import { DatasetLicenseUpdateRequest } from '../models/DatasetLicenseUpdateRequest'
import { CollectionSummary } from '@/collection/domain/models/CollectionSummary'
import { DatasetVersionPaginationInfo } from '../models/DatasetVersionPaginationInfo'
import { DatasetUploadLimits } from '../models/DatasetUploadLimits'
import { DatasetReview } from '../models/DatasetReview'
import { DatasetType } from '../models/DatasetType'
import { ExportedDatasetMetadata } from '../models/ExportedDatasetMetadata'
import { DatasetCurationStatus, DatasetReviewSubmission } from '../models/DatasetCuration'
import { DatasetThumbnailCandidate } from '../models/DatasetThumbnailCandidate'
import { DatasetNotNumberedVersion } from '@iqss/dataverse-client-javascript'

export interface DatasetRepository {
  getThumbnailCandidates: (datasetId: string | number) => Promise<DatasetThumbnailCandidate[]>
  getThumbnail: (datasetId: string | number) => Promise<Blob | undefined>
  setThumbnailFromFile: (datasetId: string | number, fileId: number) => Promise<void>
  uploadThumbnail: (datasetId: string | number, file: Blob) => Promise<void>
  deleteThumbnail: (datasetId: string | number) => Promise<void>
  getByPersistentId: (
    persistentId: string,
    version?: string,
    requestedVersion?: string,
    keepRawFields?: boolean
  ) => Promise<Dataset | undefined>
  getLocks(persistentId: string): Promise<DatasetLock[]>
  getByPrivateUrlToken: (privateUrlToken: string) => Promise<Dataset | undefined>
  getVersionDiff: (
    persistentId: string,
    oldVersion: string,
    newVersion: string,
    includeDeaccessioned: boolean
  ) => Promise<DatasetVersionDiff>

  create: (
    dataset: DatasetDTO,
    collectionId: string,
    datasetType?: DatasetType['name']
  ) => Promise<{ persistentId: string }>
  updateMetadata: (
    datasetId: string | number,
    datasetDTO: DatasetDTO,
    sourceLastUpdateTime?: string
  ) => Promise<void>
  deaccession: (
    datasetId: string | number,
    version: string,
    deaccessionDTO: DatasetDeaccessionDTO
  ) => Promise<void>

  getAllWithCount: (
    collectionId: string,
    paginationInfo: DatasetPaginationInfo
  ) => Promise<DatasetsWithCount>
  publish(persistentId: string, versionUpdateType: VersionUpdateType): Promise<void>
  getDatasetVersionsSummaries: (
    datasetId: number | string,
    paginationInfo?: DatasetVersionPaginationInfo
  ) => Promise<DatasetVersionSummarySubset>
  getDownloadCount: (
    datasetId: string | number,
    includeMDC?: boolean
  ) => Promise<DatasetDownloadCount>
  deleteDatasetDraft: (datasetId: string | number) => Promise<void>
  getAvailableCategories: (datasetId: string | number) => Promise<string[]>
  getDatasetCitationInOtherFormats: (
    datasetId: string | number,
    version: string,
    format: CitationFormat
  ) => Promise<FormattedCitation>
  exportDatasetMetadata: (
    datasetId: string | number,
    exporter: string,
    version?: DatasetNotNumberedVersion.LATEST_PUBLISHED | DatasetNotNumberedVersion.DRAFT
  ) => Promise<ExportedDatasetMetadata>
  updateTermsOfAccess: (datasetId: string | number, termsOfAccess: TermsOfAccess) => Promise<void>
  updateDatasetLicense: (
    datasetId: string | number,
    licenseUpdateRequest: DatasetLicenseUpdateRequest
  ) => Promise<void>
  link(datasetId: string | number, collectionIdOrAlias: string | number): Promise<void>
  unlink(datasetId: string | number, collectionIdOrAlias: string | number): Promise<void>
  getDatasetLinkedCollections: (datasetId: string | number) => Promise<CollectionSummary[]>
  getDatasetUploadLimits: (datasetId: string | number) => Promise<DatasetUploadLimits>
  getDatasetReviews: (datasetId: string | number) => Promise<DatasetReview[]>
  getAvailableDatasetTypes: () => Promise<DatasetType[]>
  getAllowedCurationLabels: (datasetId: string | number) => Promise<string[]>
  getCurationStatus: (datasetId: string | number) => Promise<DatasetCurationStatus | null>
  getCurationStatusHistory: (datasetId: string | number) => Promise<DatasetCurationStatus[]>
  setCurationStatus: (datasetId: string | number, label: string) => Promise<void>
  deleteCurationStatus: (datasetId: string | number) => Promise<void>
  returnToAuthor: (datasetId: string | number, reasonForReturn: string) => Promise<void>
  submitForReview: (datasetId: string | number) => Promise<DatasetReviewSubmission>
}
