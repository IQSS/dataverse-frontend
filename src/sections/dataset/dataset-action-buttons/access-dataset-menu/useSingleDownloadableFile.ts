import { useEffect, useState } from 'react'
import { DatasetVersion } from '@/dataset/domain/models/Dataset'
import { FileAccessOption, FileCriteria } from '@/files/domain/models/FileCriteria'
import { FilePaginationInfo } from '@/files/domain/models/FilePaginationInfo'
import { FilePreview } from '@/files/domain/models/FilePreview'
import { FileRepository } from '@/files/domain/repositories/FileRepository'
import { getFilesByDatasetPersistentIdWithCount } from '@/files/domain/useCases/getFilesByDatasetPersistentIdWithCount'
import { getFilesCountInfoByDatasetPersistentId } from '@/files/domain/useCases/getFilesCountInfoByDatasetPersistentId'

export interface SingleDownloadableFile {
  id: number
  isTabular: boolean
}

interface UseSingleDownloadableFileParams {
  fileRepository?: FileRepository
  persistentId: string
  version: DatasetVersion
  includeDeaccessioned?: boolean
  enabled: boolean
}

interface ResolvedState {
  key?: string
  file?: SingleDownloadableFile
}

const FILES_PAGE_SIZE = 10

function isDownloadableFile(file: FilePreview): boolean {
  return file.permissions.canDownloadFile && !file.metadata.isDeleted
}

async function resolveSingleDownloadableFile(
  fileRepository: FileRepository,
  persistentId: string,
  version: DatasetVersion,
  includeDeaccessioned?: boolean
): Promise<SingleDownloadableFile | undefined> {
  const criteria = new FileCriteria()
  const countInfo = await getFilesCountInfoByDatasetPersistentId(
    fileRepository,
    persistentId,
    version.number,
    criteria,
    includeDeaccessioned
  )

  if (countInfo.total === 0) {
    return undefined
  }

  const publicFilesCount =
    countInfo.perAccess.find((accessCount) => accessCount.access === FileAccessOption.PUBLIC)
      ?.count ?? 0

  if (publicFilesCount > 1) {
    return undefined
  }

  const downloadableFiles: SingleDownloadableFile[] = []
  let fetchedCount = 0
  let page = 1
  let hasMorePages = true

  while (hasMorePages) {
    const paginationInfo = new FilePaginationInfo(page, FILES_PAGE_SIZE)
    const { files, totalFilesCount } = await getFilesByDatasetPersistentIdWithCount(
      fileRepository,
      persistentId,
      version,
      paginationInfo,
      criteria,
      includeDeaccessioned
    )

    for (const file of files) {
      if (isDownloadableFile(file)) {
        downloadableFiles.push({
          id: file.id,
          isTabular: file.metadata.isTabular
        })

        if (downloadableFiles.length > 1) {
          return undefined
        }
      }
    }

    fetchedCount += files.length
    hasMorePages = files.length > 0 && fetchedCount < totalFilesCount
    page += 1
  }

  return downloadableFiles.length === 1 ? downloadableFiles[0] : undefined
}

export function useSingleDownloadableFile({
  fileRepository,
  persistentId,
  version,
  includeDeaccessioned,
  enabled
}: UseSingleDownloadableFileParams): {
  singleDownloadableFile?: SingleDownloadableFile
  isLoading: boolean
} {
  const canCheck =
    enabled &&
    typeof fileRepository?.getFilesCountInfoByDatasetPersistentId === 'function' &&
    typeof fileRepository?.getAllByDatasetPersistentIdWithCount === 'function'
  const currentKey = canCheck
    ? `${persistentId}:${version.id}:${includeDeaccessioned ? '1' : '0'}`
    : undefined

  const [resolvedState, setResolvedState] = useState<ResolvedState>({})

  useEffect(() => {
    if (!canCheck || !fileRepository || !currentKey) {
      return
    }

    let isCancelled = false

    resolveSingleDownloadableFile(fileRepository, persistentId, version, includeDeaccessioned)
      .then((file) => {
        if (!isCancelled) {
          setResolvedState({ key: currentKey, file })
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setResolvedState({ key: currentKey, file: undefined })
        }
      })

    return () => {
      isCancelled = true
    }
  }, [canCheck, currentKey, fileRepository, persistentId, version, includeDeaccessioned])

  const isLoading = canCheck && resolvedState.key !== currentKey
  const singleDownloadableFile =
    canCheck && resolvedState.key === currentKey ? resolvedState.file : undefined

  return { singleDownloadableFile, isLoading }
}
