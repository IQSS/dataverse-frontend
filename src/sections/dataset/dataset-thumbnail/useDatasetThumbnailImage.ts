import { useEffect, useMemo, useState } from 'react'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { getDatasetThumbnail } from '@/dataset/domain/useCases/getDatasetThumbnail'
import { useObjectUrl } from '@/shared/hooks/useObjectUrl'

interface ThumbnailRequest {
  datasetId: string | number | undefined
  repository: DatasetRepository
}

interface ThumbnailResult {
  request: ThumbnailRequest
  blob?: Blob
  failed: boolean
}

export function useDatasetThumbnailImage(
  datasetId: string | number | undefined,
  datasetRepository: DatasetRepository
): { thumbnail: string | undefined; failed: boolean } {
  const [result, setResult] = useState<ThumbnailResult>()
  const request = useMemo(
    () => ({ datasetId, repository: datasetRepository }),
    [datasetId, datasetRepository]
  )

  useEffect(() => {
    const { datasetId: requestedId, repository } = request
    if (requestedId === undefined) {
      setResult(undefined)
      return
    }
    let active = true

    void (async () => {
      try {
        const blob = await getDatasetThumbnail(requestedId, repository)
        if (active) {
          setResult({ request, blob, failed: false })
        }
      } catch {
        if (active) setResult({ request, failed: true })
      }
    })()

    return () => {
      active = false
    }
  }, [request])

  const current = result?.request === request ? result : undefined

  return { thumbnail: useObjectUrl(current?.blob), failed: current?.failed ?? false }
}
