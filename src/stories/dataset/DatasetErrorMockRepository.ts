import { Dataset, DatasetLock, TermsOfAccess } from '../../dataset/domain/models/Dataset'
import { DatasetRepository } from '../../dataset/domain/repositories/DatasetRepository'
import { DatasetPaginationInfo } from '../../dataset/domain/models/DatasetPaginationInfo'
import { DatasetsWithCount } from '../../dataset/domain/models/DatasetsWithCount'
import { DatasetDTO } from '../../dataset/domain/useCases/DTOs/DatasetDTO'
import { FakerHelper } from '../../../tests/component/shared/FakerHelper'
import { VersionUpdateType } from '../../dataset/domain/models/VersionUpdateType'
import { DatasetVersionDiff } from '@/dataset/domain/models/DatasetVersionDiff'
import { DatasetDeaccessionDTO } from '@iqss/dataverse-client-javascript'
import { DatasetVersionSummarySubset } from '@/dataset/domain/models/DatasetVersionSummaryInfo'
import { DatasetDownloadCount } from '@/dataset/domain/models/DatasetDownloadCount'
import { CitationFormat, FormattedCitation } from '@/dataset/domain/models/DatasetCitation'
import { DatasetLicenseUpdateRequest } from '@/dataset/domain/models/DatasetLicenseUpdateRequest'
import { CollectionSummary } from '@/collection/domain/models/CollectionSummary'
import { DatasetVersionPaginationInfo } from '@/dataset/domain/models/DatasetVersionPaginationInfo'
import { DatasetUploadLimits } from '@/dataset/domain/models/DatasetUploadLimits'
import { DatasetReview } from '@/dataset/domain/models/DatasetReview'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import { ExportedDatasetMetadata } from '@/dataset/domain/models/ExportedDatasetMetadata'
import {
  DatasetCurationStatus,
  DatasetReviewSubmission
} from '@/dataset/domain/models/DatasetCuration'
import { DatasetNotNumberedVersion } from '@iqss/dataverse-client-javascript'
import { DatasetThumbnailCandidate } from '@/dataset/domain/models/DatasetThumbnailCandidate'

export class DatasetErrorMockRepository implements DatasetRepository {
  getAllWithCount: (
    collectionId: string,
    paginationInfo: DatasetPaginationInfo
  ) => Promise<DatasetsWithCount> = (
    _collectionId: string,
    _paginationInfo: DatasetPaginationInfo
  ) => {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, 1000)
    })
  }

  getByPersistentId(
    _persistentId: string,
    _version?: string | undefined
  ): Promise<Dataset | undefined> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, 1000)
    })
  }
  getByPrivateUrlToken(_privateUrlToken: string): Promise<Dataset | undefined> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, 1000)
    })
  }

  create(_dataset: DatasetDTO): Promise<{ persistentId: string }> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }
  getVersionDiff(
    _persistentId: string,
    _oldVersion: string,
    _newVersion: string
  ): Promise<DatasetVersionDiff> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }
  publish(_persistentId: string, _versionUpdateType: VersionUpdateType): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }
  getLocks(_persistentId: string): Promise<DatasetLock[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  updateMetadata(_datasetId: string | number, _updatedDataset: DatasetDTO): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetVersionsSummaries(
    _datasetId: number | string,
    _paginationInfo?: DatasetVersionPaginationInfo
  ): Promise<DatasetVersionSummarySubset> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  deaccession(
    _datasetId: string | number,
    _version: string,
    _datasetDeaccessionDTO: DatasetDeaccessionDTO
  ): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getDownloadCount(
    _datasetId: string | number,
    _includeMDC?: boolean
  ): Promise<DatasetDownloadCount> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  deleteDatasetDraft(_datasetId: string | number): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getAvailableCategories(_datasetId: string | number): Promise<string[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, 1000)
    })
  }

  getDatasetCitationInOtherFormats: (
    datasetId: string | number,
    version: string,
    format: CitationFormat
  ) => Promise<FormattedCitation> = (
    _datasetId: string | number,
    _version: string,
    _format: CitationFormat
  ) => {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  exportDatasetMetadata(
    _datasetId: string | number,
    _exporter: string,
    _version?: DatasetNotNumberedVersion.LATEST_PUBLISHED | DatasetNotNumberedVersion.DRAFT
  ): Promise<ExportedDatasetMetadata> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  updateTermsOfAccess(_datasetId: string | number, _termsOfAccess: TermsOfAccess): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  link(_datasetId: string | number, _collectionIdOrAlias: string | number): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  unlink(_datasetId: string | number, _collectionIdOrAlias: string | number): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetLinkedCollections(_datasetId: string | number): Promise<CollectionSummary[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  updateDatasetLicense(
    _datasetId: string | number,
    _licenseUpdateRequest: DatasetLicenseUpdateRequest
  ): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetUploadLimits(_datasetId: string | number): Promise<DatasetUploadLimits> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetReviews(_datasetId: string | number): Promise<DatasetReview[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getAvailableDatasetTypes(): Promise<DatasetType[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getAllowedCurationLabels(_datasetId: string | number): Promise<string[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getCurationStatus(_datasetId: string | number): Promise<DatasetCurationStatus | null> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getCurationStatusHistory(_datasetId: string | number): Promise<DatasetCurationStatus[]> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  setCurationStatus(_datasetId: string | number, _label: string): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  deleteCurationStatus(_datasetId: string | number): Promise<void> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  returnToAuthor(_datasetId: string | number, _reasonForReturn: string): Promise<void> {
    return Promise.reject(new Error('Error thrown from mock'))
  }

  submitForReview(_datasetId: string | number): Promise<DatasetReviewSubmission> {
    return new Promise((_resolve, reject) => {
      setTimeout(() => {
        reject('Error thrown from mock')
      }, FakerHelper.loadingTimout())
    })
  }

  getThumbnailCandidates(_datasetId: string | number): Promise<DatasetThumbnailCandidate[]> {
    return Promise.reject(new Error('Error thrown from mock'))
  }

  getThumbnail(_datasetId: string | number): Promise<Blob | undefined> {
    return Promise.reject(new Error('Error thrown from mock'))
  }

  setThumbnailFromFile(_datasetId: string | number, _fileId: number): Promise<void> {
    return Promise.reject(new Error('Error thrown from mock'))
  }

  uploadThumbnail(_datasetId: string | number, _image: Blob): Promise<void> {
    return Promise.reject(new Error('Error thrown from mock'))
  }

  deleteThumbnail(_datasetId: string | number): Promise<void> {
    return Promise.reject(new Error('Error thrown from mock'))
  }
}
