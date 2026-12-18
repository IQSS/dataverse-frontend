import { UpwardHierarchyNode } from '../../../shared/hierarchy/domain/models/UpwardHierarchyNode'
import { CollectionContact } from './CollectionContact'
import { CollectionType } from './CollectionType'
import { CollectionInputLevel } from './CollectionInputLevel'
import { DatasetType } from '@/dataset/domain/models/DatasetType'

export interface Collection {
  id: string
  numericId: number
  name: string
  hierarchy: UpwardHierarchyNode
  isReleased: boolean
  description?: string
  affiliation?: string
  inputLevels?: CollectionInputLevel[]
  type: CollectionType
  contacts: CollectionContact[]
  isMetadataBlockRoot: boolean
  isFacetRoot: boolean
  guestbookRoot?: boolean
  childCount: number
  allowedDatasetTypes?: DatasetType[]
}
