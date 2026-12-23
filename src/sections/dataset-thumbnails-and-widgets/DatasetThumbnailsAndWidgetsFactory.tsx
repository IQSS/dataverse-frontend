import { useSearchParams } from 'react-router-dom'
import { requireAppConfig } from '@/config'
import { DatasetNonNumericVersion } from '@/dataset/domain/models/Dataset'
import { DatasetJSDataverseRepository } from '@/dataset/infrastructure/repositories/DatasetJSDataverseRepository'
import { DatasetProvider } from '../dataset/DatasetProvider'
import { QueryParamKey } from '../Route.enum'
import { DatasetThumbnailsAndWidgets } from './DatasetThumbnailsAndWidgets'

const datasetRepository = new DatasetJSDataverseRepository()

export class DatasetThumbnailsAndWidgetsFactory {
  static create() {
    return <DatasetThumbnailsAndWidgetsPage />
  }
}

function DatasetThumbnailsAndWidgetsPage() {
  const [searchParams] = useSearchParams()

  return (
    <DatasetProvider
      key={searchParams.toString()}
      repository={datasetRepository}
      searchParams={{
        persistentId: searchParams.get(QueryParamKey.PERSISTENT_ID) ?? undefined,
        version: DatasetNonNumericVersion.LATEST
      }}>
      <DatasetThumbnailsAndWidgets
        datasetRepository={datasetRepository}
        backendUrl={requireAppConfig().backendUrl}
      />
    </DatasetProvider>
  )
}
