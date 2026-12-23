import { Dataset, DatasetLock, TermsOfAccess } from '../../dataset/domain/models/Dataset'
import { DatasetVersionDiff } from '../../dataset/domain/models/DatasetVersionDiff'
import { DatasetRepository } from '../../dataset/domain/repositories/DatasetRepository'
import { DatasetMother } from '../../../tests/component/dataset/domain/models/DatasetMother'
import { DatasetPaginationInfo } from '../../dataset/domain/models/DatasetPaginationInfo'
import { DatasetItemTypePreviewMother } from '../../../tests/component/dataset/domain/models/DatasetItemTypePreviewMother'
import { DatasetVersionDiffMother } from '../../../tests/component/dataset/domain/models/DatasetVersionDiffMother'
import { DatasetVersionsSummariesMother } from '../../../tests/component/dataset/domain/models/DatasetVersionsSummariesMother'
import { DatasetDTO } from '../../dataset/domain/useCases/DTOs/DatasetDTO'
import { DatasetsWithCount } from '../../dataset/domain/models/DatasetsWithCount'
import { FakerHelper } from '../../../tests/component/shared/FakerHelper'
import { VersionUpdateType } from '../../dataset/domain/models/VersionUpdateType'
import { DatasetVersionSummarySubset } from '@/dataset/domain/models/DatasetVersionSummaryInfo'
import { DatasetDeaccessionDTO } from '@iqss/dataverse-client-javascript'
import { DatasetDownloadCount } from '@/dataset/domain/models/DatasetDownloadCount'
import { DatasetDownloadCountMother } from '@tests/component/dataset/domain/models/DatasetDownloadCountMother'
import { CitationFormat, FormattedCitation } from '@/dataset/domain/models/DatasetCitation'
import { DatasetLicenseUpdateRequest } from '@/dataset/domain/models/DatasetLicenseUpdateRequest'
import { CollectionSummary } from '@/collection/domain/models/CollectionSummary'
import { CollectionSummaryMother } from '@tests/component/collection/domain/models/CollectionSummaryMother'
import { DatasetVersionPaginationInfo } from '@/dataset/domain/models/DatasetVersionPaginationInfo'
import { DatasetUploadLimits } from '@/dataset/domain/models/DatasetUploadLimits'
import { DatasetReview } from '@/dataset/domain/models/DatasetReview'
import { DatasetTypeMother } from '@tests/component/dataset/domain/models/DatasetTypeMother'
import { DatasetType } from '@/dataset/domain/models/DatasetType'
import { ExportedDatasetMetadata } from '@/dataset/domain/models/ExportedDatasetMetadata'
import {
  DatasetCurationStatus,
  DatasetReviewSubmission
} from '@/dataset/domain/models/DatasetCuration'
import { DatasetNotNumberedVersion } from '@iqss/dataverse-client-javascript'
import { DatasetThumbnailCandidate } from '@/dataset/domain/models/DatasetThumbnailCandidate'

export class DatasetMockRepository implements DatasetRepository {
  private readonly thumbnails = new Map<
    string,
    { image: Blob; candidate: DatasetThumbnailCandidate }
  >()

  getAllWithCount: (
    collectionId: string,
    paginationInfo: DatasetPaginationInfo
  ) => Promise<DatasetsWithCount> = (
    _collectionId: string,
    paginationInfo: DatasetPaginationInfo
  ) => {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          datasetPreviews: DatasetItemTypePreviewMother.createManyRealistic(
            paginationInfo.pageSize
          ),
          totalCount: 200
        })
      }, FakerHelper.loadingTimout())
    })
  }

  getByPersistentId(
    _persistentId: string,
    _version?: string | undefined
  ): Promise<Dataset | undefined> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(DatasetMother.createRealistic())
      }, FakerHelper.loadingTimout())
    })
  }
  getByPrivateUrlToken(_privateUrlToken: string): Promise<Dataset | undefined> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(DatasetMother.createRealistic())
      }, FakerHelper.loadingTimout())
    })
  }
  getVersionDiff(
    _persistentId: string,
    _oldVersion: string,
    _newVersion: string
  ): Promise<DatasetVersionDiff> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(DatasetVersionDiffMother.create())
      }, FakerHelper.loadingTimout())
    })
  }
  create(_dataset: DatasetDTO): Promise<{ persistentId: string }> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ persistentId: 'some-persistent-id' })
      }, FakerHelper.loadingTimout())
    })
  }
  publish(_persistentId: string, _versionUpdateType: VersionUpdateType): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }
  getLocks(_persistentId: string): Promise<DatasetLock[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([])
      }, FakerHelper.loadingTimout())
    })
  }

  updateMetadata(_datasetId: string | number, _updatedDataset: DatasetDTO): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetVersionsSummaries(
    _datasetId: number | string,
    _paginationInfo?: DatasetVersionPaginationInfo
  ): Promise<DatasetVersionSummarySubset> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(DatasetVersionsSummariesMother.create())
      }, FakerHelper.loadingTimout())
    })
  }

  deaccession(
    _datasetId: string | number,
    _version: string,
    _datasetDeaccessionDTO: DatasetDeaccessionDTO
  ): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getDownloadCount(
    _datasetId: string | number,
    includeMDC?: boolean
  ): Promise<DatasetDownloadCount> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(
          includeMDC
            ? DatasetDownloadCountMother.createWithMDCStartDate()
            : DatasetDownloadCountMother.createWithoutMDCStartDate()
        )
      }, FakerHelper.loadingTimout())
    })
  }
  getAvailableCategories(_datasetId: string | number): Promise<string[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve(['Category 1', 'Category 2', 'Category 3'])
      }, FakerHelper.loadingTimout())
    })
  }

  deleteDatasetDraft(_datasetId: string | number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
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
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          content: 'Formatted citation content',
          contentType: 'text/plain'
        })
      }, FakerHelper.loadingTimout())
    })
  }

  exportDatasetMetadata(
    _datasetId: string | number,
    _exporter: string,
    _version?: DatasetNotNumberedVersion.LATEST_PUBLISHED | DatasetNotNumberedVersion.DRAFT
  ): Promise<ExportedDatasetMetadata> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          content: 'Exported dataset metadata content',
          contentType: 'text/plain'
        })
      }, FakerHelper.loadingTimout())
    })
  }

  updateTermsOfAccess(_datasetId: string | number, _termsOfAccess: TermsOfAccess): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  link(_datasetId: string | number, _collectionIdOrAlias: string | number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  unlink(_datasetId: string | number, _collectionIdOrAlias: string | number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetLinkedCollections(_datasetId: string | number): Promise<CollectionSummary[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          CollectionSummaryMother.create({
            id: 1,
            displayName: 'Collection Foo',
            alias: 'collection-foo'
          }),
          CollectionSummaryMother.create({
            id: 2,
            displayName: 'Collection Bar',
            alias: 'collection-bar'
          })
        ])
      }, FakerHelper.loadingTimout())
    })
  }

  updateDatasetLicense(
    _datasetId: string | number,
    _licenseUpdateRequest: DatasetLicenseUpdateRequest
  ): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetUploadLimits(_datasetId: string | number): Promise<DatasetUploadLimits> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          numberOfFilesRemaining: 10,
          storageQuotaRemaining: 10737418240 // 10 GB in bytes
        })
      }, FakerHelper.loadingTimout())
    })
  }

  getDatasetReviews(_datasetId: string | number): Promise<DatasetReview[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([])
      }, FakerHelper.loadingTimout())
    })
  }

  getAvailableDatasetTypes(): Promise<DatasetType[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([DatasetTypeMother.creatDefaultDatasetType(), ...DatasetTypeMother.createMany(2)])
      }, FakerHelper.loadingTimout())
    })
  }

  getAllowedCurationLabels(_datasetId: string | number): Promise<string[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          'Author Contacted',
          'Privacy Review',
          'Awaiting Paper Publication',
          'Final Approval'
        ])
      }, FakerHelper.loadingTimout())
    })
  }

  getCurationStatus(_datasetId: string | number): Promise<DatasetCurationStatus | null> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          label: 'Privacy Review',
          createTime: '2025-01-15 10:30:00.0',
          assigner: '@dataverseAdmin'
        })
      }, FakerHelper.loadingTimout())
    })
  }

  getCurationStatusHistory(_datasetId: string | number): Promise<DatasetCurationStatus[]> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve([
          {
            label: 'Privacy Review',
            createTime: '2025-01-15 10:30:00.0',
            assigner: '@dataverseAdmin'
          },
          { createTime: '2025-01-14 09:00:00.0', assigner: '@dataverseAdmin' },
          {
            label: 'Author Contacted',
            createTime: '2025-01-10 08:15:00.0',
            assigner: '@dataverseAdmin'
          }
        ])
      }, FakerHelper.loadingTimout())
    })
  }

  setCurationStatus(_datasetId: string | number, _label: string): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  deleteCurationStatus(_datasetId: string | number): Promise<void> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve()
      }, FakerHelper.loadingTimout())
    })
  }

  returnToAuthor(_datasetId: string | number, _reasonForReturn: string): Promise<void> {
    return Promise.resolve()
  }

  submitForReview(_datasetId: string | number): Promise<DatasetReviewSubmission> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({ inReview: true, message: 'Dataset submitted for review' })
      }, FakerHelper.loadingTimout())
    })
  }

  getThumbnailCandidates(datasetId: string | number): Promise<DatasetThumbnailCandidate[]> {
    const stored = this.thumbnails.get(String(datasetId))
    return Promise.resolve(stored ? [stored.candidate] : [])
  }

  getThumbnail(datasetId: string | number): Promise<Blob | undefined> {
    return Promise.resolve(this.thumbnails.get(String(datasetId))?.image)
  }

  async setThumbnailFromFile(datasetId: string | number, fileId: number): Promise<void> {
    const candidate = (await this.getThumbnailCandidates(datasetId)).find(
      (candidate) => candidate.dataFileId === fileId
    )
    if (!candidate) throw new Error('No matching image file is configured for this story.')
    const image = await fetch(candidate.base64Image).then((response) => response.blob())
    this.thumbnails.set(String(datasetId), { image, candidate })
  }

  async uploadThumbnail(datasetId: string | number, image: Blob): Promise<void> {
    const base64Image = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result as string)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(image)
    })
    this.thumbnails.set(String(datasetId), { image, candidate: { base64Image } })
  }

  deleteThumbnail(datasetId: string | number): Promise<void> {
    this.thumbnails.delete(String(datasetId))
    return Promise.resolve()
  }
}
