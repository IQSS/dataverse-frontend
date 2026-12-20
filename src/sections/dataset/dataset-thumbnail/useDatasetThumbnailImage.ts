import { useEffect, useState } from 'react'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { getDatasetThumbnail } from '@/dataset/domain/useCases/getDatasetThumbnail'
import { useObjectUrl } from '@/shared/hooks/useObjectUrl'

interface ThumbnailResult {
  datasetId: string | number
  repository: DatasetRepository
  blob?: Blob
  failed: boolean
}

export function useDatasetThumbnailImage(
  datasetId: string | number | undefined,
  datasetRepository: DatasetRepository
): { thumbnail: string | undefined; failed: boolean } {
  const [result, setResult] = useState<ThumbnailResult>()

  useEffect(() => {
    if (datasetId === undefined) return
    let active = true

    void (async () => {
      try {
        const blob = await getDatasetThumbnail(datasetId, datasetRepository)
        if (active) {
          setResult({ datasetId, repository: datasetRepository, blob, failed: false })
        }
      } catch {
        if (active) setResult({ datasetId, repository: datasetRepository, failed: true })
      }
    })()

    return () => {
      active = false
    }
  }, [datasetId, datasetRepository])

  const current =
    result?.datasetId === datasetId && result?.repository === datasetRepository ? result : undefined

  return { thumbnail: useObjectUrl(current?.blob), failed: current?.failed ?? false }
}
