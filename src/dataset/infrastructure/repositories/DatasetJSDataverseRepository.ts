import { Alert, AlertMessageKey } from '@/alert/domain/models/Alert'
import { DatasetRepository } from '../../domain/repositories/DatasetRepository'
import {
  Dataset,
  DatasetLock,
  DatasetNonNumericVersion,
  TermsOfAccess
} from '../../domain/models/Dataset'
import { DatasetVersionDiff } from '../../domain/models/DatasetVersionDiff'
import {
  ApiConfig,
  returnDatasetToAuthor,
  createDataset,
  CreatedDatasetIdentifiers as JSDatasetIdentifiers,
  Dataset as JSDataset,
  DatasetLock as JSDatasetLock,
  DatasetPreview as JSDatasetPreview,
  DatasetPreviewSubset,
  DatasetUserPermissions as JSDatasetPermissions,
  DatasetVersionState,
  FileDownloadSizeMode,
  DatasetVersionDiff as JSDatasetVersionDiff,
  getAllDatasetPreviews,
  getDataset,
  getDatasetCitation,
  getDatasetFilesTotalDownloadSize,
  getDatasetLocks,
  getDatasetSummaryFieldNames,
  getDatasetUserPermissions,
  getPrivateUrlDataset,
  getPrivateUrlDatasetCitation,
  publishDataset,
  ReadError,
  updateDataset,
  deaccessionDataset,
  VersionUpdateType as JSVersionUpdateType,
  WriteError,
  getDatasetVersionDiff,
  DatasetDeaccessionDTO,
  getDatasetVersionsSummaries,
  getDatasetDownloadCount,
  deleteDatasetDraft,
  getDatasetCitationInOtherFormats,
  getDatasetAvailableCategories,
  linkDataset,
  unlinkDataset,
  getDatasetLinkedCollections,
  updateTermsOfAccess,
  updateDatasetLicense,
  getDatasetStorageDriver,
  getDatasetUploadLimits,
  getDatasetReviews,
  DatasetType,
  getDatasetAvailableDatasetTypes,
  exportDatasetMetadata,
  DatasetNotNumberedVersion,
  getAllowedDatasetCurationLabels,
  getDatasetCurationStatus,
  getDatasetCurationStatusHistory,
  setDatasetCurationStatus,
  deleteDatasetCurationStatus,
  submitDatasetForReview,
  getDatasetThumbnailCandidates,
  getDatasetThumbnail,
  setDatasetThumbnailFromFile,
  uploadDatasetThumbnail,
  deleteDatasetThumbnail
} from '@iqss/dataverse-client-javascript'
import { JSDatasetMapper } from '../mappers/JSDatasetMapper'
import { DatasetThumbnailCandidate } from '../../domain/models/DatasetThumbnailCandidate'
import { DatasetPaginationInfo } from '../../domain/models/DatasetPaginationInfo'
import { JSDatasetPreviewMapper } from '../mappers/JSDatasetPreviewMapper'
import { DatasetDTO } from '../../domain/useCases/DTOs/DatasetDTO'
import { DatasetDTOMapper } from '../mappers/DatasetDTOMapper'
import { DatasetsWithCount } from '../../domain/models/DatasetsWithCount'
import { VersionUpdateType } from '../../domain/models/VersionUpdateType'
import { DatasetVersionSummarySubset } from '@/dataset/domain/models/DatasetVersionSummaryInfo'
import { DatasetDownloadCount } from '@/dataset/domain/models/DatasetDownloadCount'
import { DatasetVersionPaginationInfo } from '@/dataset/domain/models/DatasetVersionPaginationInfo'
import { FormattedCitation, CitationFormat } from '@/dataset/domain/models/DatasetCitation'
import { DatasetLicenseUpdateRequest } from '../../domain/models/DatasetLicenseUpdateRequest'
import {
  JSDataverseReadErrorHandler,
  isPermissionError
} from '@/shared/helpers/JSDataverseReadErrorHandler'
import { CollectionSummary } from '@/collection/domain/models/CollectionSummary'
import { DatasetUploadLimits } from '@/dataset/domain/models/DatasetUploadLimits'
import { DatasetReview } from '@/dataset/domain/models/DatasetReview'
import { ExportedDatasetMetadata } from '@/dataset/domain/models/ExportedDatasetMetadata'
import {
  DatasetCurationStatus,
  DatasetReviewSubmission
} from '@/dataset/domain/models/DatasetCuration'

const includeDeaccessioned = true

interface IDatasetDetails {
  jsDataset: JSDataset
  summaryFieldsNames: string[]
  citation: string
  jsDatasetPermissions: JSDatasetPermissions
  jsDatasetLocks: JSDatasetLock[]
  jsDatasetFilesTotalOriginalDownloadSize: number
  jsDatasetFilesTotalArchivalDownloadSize: number
  latestPublishedVersionMajorNumber?: number
  latestPublishedVersionMinorNumber?: number
  datasetVersionDiff?: JSDatasetVersionDiff
  fileStore?: string
}

export class DatasetJSDataverseRepository implements DatasetRepository {
  getAllWithCount(
    collectionId: string,
    paginationInfo: DatasetPaginationInfo
  ): Promise<DatasetsWithCount> {
    return getAllDatasetPreviews
      .execute(paginationInfo.pageSize, paginationInfo.offset, collectionId)
      .then((subset: DatasetPreviewSubset) => {
        const datasetPreviewsMapped = subset.datasetPreviews.map(
          (datasetPreview: JSDatasetPreview) =>
            JSDatasetPreviewMapper.toDatasetItemTypePreview(datasetPreview)
        )
        return {
          datasetPreviews: datasetPreviewsMapped,
          totalCount: subset.totalDatasetCount
        }
      })
  }
  getVersionDiff(
    persistentId: string,
    oldVersion: string,
    newVersion: string,
    includeDeaccessioned: boolean
  ): Promise<DatasetVersionDiff> {
    return getDatasetVersionDiff
      .execute(persistentId, oldVersion, newVersion, includeDeaccessioned)
      .then((jsDatasetVersionDiff) => {
        return JSDatasetMapper.toDatasetVersionDiff(jsDatasetVersionDiff)
      })
  }

  private async getLatestPublishedVersionNumbers(
    datasetDetails: IDatasetDetails
  ): Promise<IDatasetDetails> {
    await getDataset
      .execute(
        datasetDetails.jsDataset.persistentId,
        DatasetNonNumericVersion.LATEST_PUBLISHED,
        includeDeaccessioned
      )
      .then((latestPublishedDataset) => {
        datasetDetails.latestPublishedVersionMajorNumber =
          latestPublishedDataset.versionInfo.majorNumber
        datasetDetails.latestPublishedVersionMinorNumber =
          latestPublishedDataset.versionInfo.minorNumber
        return datasetDetails
      })

    return datasetDetails
  }

  private async getVersionDiffDetails(datasetDetails: IDatasetDetails): Promise<IDatasetDetails> {
    await this.getVersionDiff(
      datasetDetails.jsDataset.persistentId,
      DatasetNonNumericVersion.LATEST_PUBLISHED,
      DatasetNonNumericVersion.DRAFT,
      includeDeaccessioned
    ).then((datasetVersionDiff) => {
      datasetDetails.datasetVersionDiff = datasetVersionDiff
      return datasetDetails
    })

    return datasetDetails
  }

  private async fetchDatasetDetails(
    jsDataset: JSDataset,
    version?: string
  ): Promise<IDatasetDetails> {
    return Promise.all([
      getDatasetSummaryFieldNames.execute(),
      getDatasetCitation.execute(jsDataset.id, version, includeDeaccessioned),
      getDatasetUserPermissions.execute(jsDataset.id),
      getDatasetLocks.execute(jsDataset.id),
      this.getFileStore(jsDataset.id)
    ]).then(
      ([summaryFieldsNames, citation, jsDatasetPermissions, jsDatasetLocks, fileStore]: [
        string[],
        string,
        JSDatasetPermissions,
        JSDatasetLock[],
        string | undefined
      ]) => {
        return {
          jsDataset,
          summaryFieldsNames,
          citation,
          jsDatasetPermissions,
          jsDatasetLocks,
          jsDatasetFilesTotalOriginalDownloadSize: 0,
          jsDatasetFilesTotalArchivalDownloadSize: 0,
          fileStore
        }
      }
    )
  }

  private async fetchDownloadSizes(
    persistentId: string,
    version?: string,
    includeDeaccessioned?: boolean
  ): Promise<[number, number]> {
    return Promise.all([
      getDatasetFilesTotalDownloadSize.execute(
        persistentId,
        version,
        FileDownloadSizeMode.ORIGINAL,
        undefined,
        includeDeaccessioned
      ),
      getDatasetFilesTotalDownloadSize.execute(
        persistentId,
        version,
        FileDownloadSizeMode.ARCHIVAL,
        undefined,
        includeDeaccessioned
      )
    ])
  }

  getLocks(persistentId: string): Promise<DatasetLock[]> {
    return getDatasetLocks.execute(persistentId).then((jsDatasetLocks) => {
      return JSDatasetMapper.toLocks(jsDatasetLocks)
    })
  }

  getByPersistentId(
    persistentId: string,
    version: string = DatasetNonNumericVersion.LATEST_PUBLISHED,
    requestedVersion?: string,
    keepRawFields?: boolean
  ): Promise<Dataset | undefined> {
    return this.fetchByPersistentId(persistentId, version, requestedVersion, keepRawFields).catch(
      (error: unknown) => {
        if (version === DatasetNonNumericVersion.LATEST_PUBLISHED) {
          if (!requestedVersion) {
            return this.fetchByPersistentId(
              persistentId,
              DatasetNonNumericVersion.DRAFT,
              undefined,
              keepRawFields
            )
          }
          throw error
        }

        return this.fetchByPersistentId(
          persistentId,
          DatasetNonNumericVersion.LATEST_PUBLISHED,
          version,
          keepRawFields
        ).then(
          (dataset) => {
            if (isPermissionError(error)) {
              dataset?.alerts.push(new Alert('danger', AlertMessageKey.NOT_AUTHORIZED))
            }
            return dataset
          },
          () => {
            throw error
          }
        )
      }
    )
  }

  private fetchByPersistentId(
    persistentId: string,
    version: string,
    requestedVersion?: string,
    keepRawFields?: boolean
  ): Promise<Dataset | undefined> {
    return getDataset
      .execute(persistentId, version, includeDeaccessioned, keepRawFields)
      .then((jsDataset) => this.fetchDatasetDetails(jsDataset, version))
      .then((datasetDetails) => {
        const canEditDataset = datasetDetails.jsDatasetPermissions.canEditDataset

        return this.fetchDownloadSizes(persistentId, version, canEditDataset)
          .then((downloadSizes) => {
            datasetDetails.jsDatasetFilesTotalOriginalDownloadSize = downloadSizes[0]
            datasetDetails.jsDatasetFilesTotalArchivalDownloadSize = downloadSizes[1]
            return datasetDetails
          })
          .catch((err: unknown) => {
            if (err instanceof ReadError) {
              const errorHandler = new JSDataverseReadErrorHandler(err)
              const statusCode = errorHandler.getStatusCode()
              if (statusCode === 404) return datasetDetails
            } else if (err instanceof Error && err.message.includes('404')) {
              return datasetDetails
            }
            throw err
          })
      })
      .then((datasetDetails) => {
        if (
          datasetDetails.jsDataset.versionInfo.state === DatasetVersionState.DRAFT &&
          datasetDetails.jsDataset.publicationDate !== undefined
        ) {
          // If the dataset is a draft, but has a publication date, then we need the version
          // numbers of the latest published version and the datasetVersionDiff,
          // for the PublishDatasetModal component.
          return this.getLatestPublishedVersionNumbers(datasetDetails).then((updatedDetails) =>
            this.getVersionDiffDetails(updatedDetails)
          )
        } else {
          return datasetDetails
        }
      })
      .then((datasetDetails) => {
        return JSDatasetMapper.toDataset(
          datasetDetails.jsDataset,
          datasetDetails.citation,
          datasetDetails.summaryFieldsNames,
          datasetDetails.jsDatasetPermissions,
          datasetDetails.jsDatasetLocks,
          datasetDetails.jsDatasetFilesTotalOriginalDownloadSize,
          datasetDetails.jsDatasetFilesTotalArchivalDownloadSize,
          requestedVersion,
          undefined,
          datasetDetails.latestPublishedVersionMajorNumber,
          datasetDetails.latestPublishedVersionMinorNumber,
          datasetDetails.datasetVersionDiff,
          datasetDetails.fileStore
        )
      })
  }

  getByPrivateUrlToken(privateUrlToken: string): Promise<Dataset | undefined> {
    return Promise.all([
      getPrivateUrlDataset.execute(privateUrlToken),
      getDatasetSummaryFieldNames.execute(),
      getPrivateUrlDatasetCitation.execute(privateUrlToken)
    ])
      .then(async ([jsDataset, summaryFieldsNames, citation]: [JSDataset, string[], string]) => {
        const [permissions, locks, originalSize, archivalSize] = await Promise.all([
          getDatasetUserPermissions.execute(jsDataset.id),
          getDatasetLocks.execute(jsDataset.id),
          getDatasetFilesTotalDownloadSize.execute(
            jsDataset.id,
            DatasetNonNumericVersion.DRAFT,
            FileDownloadSizeMode.ORIGINAL,
            undefined,
            includeDeaccessioned
          ),
          getDatasetFilesTotalDownloadSize.execute(
            jsDataset.id,
            DatasetNonNumericVersion.DRAFT,
            FileDownloadSizeMode.ARCHIVAL,
            undefined,
            includeDeaccessioned
          )
        ])

        return JSDatasetMapper.toDataset(
          jsDataset,
          citation,
          summaryFieldsNames,
          permissions,
          locks,
          originalSize,
          archivalSize
        )
      })
      .catch((error: ReadError) => {
        throw new Error(error.message)
      })
  }

  create(
    dataset: DatasetDTO,
    collectionId: string,
    datasetType?: string
  ): Promise<{ persistentId: string }> {
    return createDataset
      .execute(DatasetDTOMapper.toJSDatasetDTO(dataset), collectionId, datasetType)
      .then((jsDatasetIdentifiers: JSDatasetIdentifiers) => ({
        persistentId: jsDatasetIdentifiers.persistentId
      }))
      .catch((error: WriteError) => {
        throw new Error(error.message)
      })
  }
  publish(
    persistentId: string,
    versionUpdateType: VersionUpdateType = VersionUpdateType.MAJOR
  ): Promise<void> {
    let jsVersionUpdateType: JSVersionUpdateType

    switch (versionUpdateType) {
      case VersionUpdateType.MINOR:
        jsVersionUpdateType = JSVersionUpdateType.MINOR
        break
      case VersionUpdateType.MAJOR:
        jsVersionUpdateType = JSVersionUpdateType.MAJOR
        break
      case VersionUpdateType.UPDATE_CURRENT:
        jsVersionUpdateType = JSVersionUpdateType.UPDATE_CURRENT
        break
      default:
        throw new Error('Invalid version update type')
    }

    return publishDataset.execute(persistentId, jsVersionUpdateType).catch((error: WriteError) => {
      throw new Error(error.message)
    })
  }

  updateMetadata(
    datasetId: string | number,
    updatedDataset: DatasetDTO,
    sourceLastUpdateTime?: string
  ): Promise<void> {
    return updateDataset
      .execute(datasetId, DatasetDTOMapper.toJSDatasetDTO(updatedDataset), sourceLastUpdateTime)
      .catch((error: WriteError) => {
        throw new Error(error.message)
      })
  }

  deaccession(
    datasetId: string | number,
    version: string,
    deaccessionDTO: DatasetDeaccessionDTO
  ): Promise<void> {
    return deaccessionDataset
      .execute(datasetId, version, deaccessionDTO)
      .catch((error: WriteError) => {
        throw new Error(error.message)
      })
  }
  getDatasetVersionsSummaries(
    datasetId: number | string,
    paginationInfo?: DatasetVersionPaginationInfo
  ): Promise<DatasetVersionSummarySubset> {
    return getDatasetVersionsSummaries
      .execute(datasetId, paginationInfo?.pageSize, paginationInfo?.offset)
      .catch((error: ReadError) => {
        throw error
      })
  }
  getDownloadCount(
    datasetId: string | number,
    includeMDC?: boolean
  ): Promise<DatasetDownloadCount> {
    return getDatasetDownloadCount
      .execute(datasetId, includeMDC)
      .then((jsDatasetDownloadCount) => jsDatasetDownloadCount)
  }
  deleteDatasetDraft(datasetId: string | number): Promise<void> {
    return deleteDatasetDraft.execute(datasetId).catch((error: WriteError) => {
      throw error
    })
  }
  getDatasetCitationInOtherFormats(
    datasetId: number | string,
    version: string,
    format: CitationFormat
  ): Promise<FormattedCitation> {
    return getDatasetCitationInOtherFormats.execute(datasetId, version, format)
  }

  exportDatasetMetadata(
    datasetId: string | number,
    exporter: string,
    version?: DatasetNotNumberedVersion.LATEST_PUBLISHED | DatasetNotNumberedVersion.DRAFT
  ): Promise<ExportedDatasetMetadata> {
    return exportDatasetMetadata.execute(datasetId, exporter, version)
  }

  getAvailableCategories(datasetId: string | number): Promise<string[]> {
    return getDatasetAvailableCategories.execute(datasetId)
  }

  link(datasetId: string | number, collectionIdOrAlias: string | number) {
    return linkDataset.execute(datasetId, collectionIdOrAlias)
  }

  unlink(datasetId: string | number, collectionIdOrAlias: string | number) {
    return unlinkDataset.execute(datasetId, collectionIdOrAlias)
  }

  getDatasetLinkedCollections(datasetId: string | number): Promise<CollectionSummary[]> {
    return getDatasetLinkedCollections.execute(datasetId)
  }

  getAvailableDatasetTypes: () => Promise<DatasetType[]> = () => {
    return getDatasetAvailableDatasetTypes.execute()
  }

  /*
    TODO: This is a temporary solution as this use case doesn't exist in js-dataverse yet and the API should also return the file store type rather than name only.
    After https://github.com/IQSS/dataverse/issues/11695 is implemented, create a js-dataverse use case.
  */
  private async getFileStore(datasetId: number): Promise<string | undefined> {
    return getDatasetStorageDriver
      .execute(datasetId)
      .then((storageDriver) => storageDriver.name)
      .catch(() => {
        return undefined
      })
  }

  updateDatasetLicense(
    datasetId: string | number,
    licenseUpdateRequest: DatasetLicenseUpdateRequest
  ): Promise<void> {
    return updateDatasetLicense.execute(datasetId, licenseUpdateRequest)
  }

  updateTermsOfAccess(datasetId: string | number, termsOfAccess: TermsOfAccess): Promise<void> {
    return updateTermsOfAccess.execute(datasetId, termsOfAccess)
  }

  getDatasetUploadLimits(datasetId: string | number): Promise<DatasetUploadLimits> {
    return getDatasetUploadLimits.execute(datasetId)
  }

  getDatasetReviews(datasetId: string | number): Promise<DatasetReview[]> {
    return getDatasetReviews.execute(datasetId)
  }

  getAllowedCurationLabels(datasetId: string | number): Promise<string[]> {
    return getAllowedDatasetCurationLabels.execute(datasetId)
  }

  getCurationStatus(datasetId: string | number): Promise<DatasetCurationStatus | null> {
    return getDatasetCurationStatus.execute(datasetId)
  }

  async getCurationStatusHistory(datasetId: string | number): Promise<DatasetCurationStatus[]> {
    const history = await getDatasetCurationStatusHistory.execute(datasetId)
    const assigners = [...new Set(history.flatMap(({ assigner }) => (assigner ? [assigner] : [])))]
    const displayNames = new Map<string, string>()

    await Promise.all(
      assigners.map(async (assigner) => {
        try {
          const response = await fetch(
            `${ApiConfig.dataverseApiUrl}/admin/assignee/${encodeURIComponent(assigner)}`
          )
          if (!response.ok) return
          const result = (await response.json()) as { data?: { title?: string } }
          if (result.data?.title) displayNames.set(assigner, result.data.title)
        } catch {
          return
        }
      })
    )

    return history.map((status) => ({
      ...status,
      assignerDisplayName: status.assigner ? displayNames.get(status.assigner) : undefined
    }))
  }

  setCurationStatus(datasetId: string | number, label: string): Promise<void> {
    return setDatasetCurationStatus.execute(datasetId, label)
  }

  deleteCurationStatus(datasetId: string | number): Promise<void> {
    return deleteDatasetCurationStatus.execute(datasetId)
  }

  returnToAuthor(datasetId: string | number, reasonForReturn: string): Promise<void> {
    return returnDatasetToAuthor.execute(datasetId, reasonForReturn)
  }

  submitForReview(datasetId: string | number): Promise<DatasetReviewSubmission> {
    return submitDatasetForReview.execute(datasetId)
  }

  getThumbnailCandidates(datasetId: string | number): Promise<DatasetThumbnailCandidate[]> {
    return getDatasetThumbnailCandidates
      .execute(datasetId)
      .then((candidates) =>
        candidates.filter(
          (candidate): candidate is DatasetThumbnailCandidate =>
            typeof candidate.base64Image === 'string' && candidate.base64Image.length > 0
        )
      )
  }

  getThumbnail(datasetId: string | number): Promise<Blob | undefined> {
    return getDatasetThumbnail.execute(datasetId)
  }

  setThumbnailFromFile(datasetId: string | number, fileId: number): Promise<void> {
    return setDatasetThumbnailFromFile.execute(datasetId, fileId)
  }

  uploadThumbnail(datasetId: string | number, image: Blob): Promise<void> {
    return uploadDatasetThumbnail.execute(datasetId, image)
  }

  deleteThumbnail(datasetId: string | number): Promise<void> {
    return deleteDatasetThumbnail.execute(datasetId)
  }
}
