import { useEffect } from 'react'
import {
  DvObjectType,
  UpwardHierarchyNode
} from '@/shared/hierarchy/domain/models/UpwardHierarchyNode'
import { useRootCollection } from '@/shared/contexts/root-collection/RootCollectionProvider'

export const DEFAULT_DOCUMENT_TITLE = 'Dataverse'

let defaultInstallationName = DEFAULT_DOCUMENT_TITLE

export const setDefaultInstallationName = (name?: string): void => {
  if (name && name.trim().length > 0) {
    defaultInstallationName = name.trim()
  }
}

export const getDefaultInstallationName = (): string => defaultInstallationName

export const resetDefaultInstallationName = (): void => {
  defaultInstallationName = DEFAULT_DOCUMENT_TITLE
}

export interface UseDocumentTitleOptions {
  parentTitle?: string
  useRootFallback?: boolean
  restoreOnUnmount?: boolean
  defaultTitle?: string
  enabled?: boolean
}

export const getContainingCollectionName = (
  hierarchy?: UpwardHierarchyNode
): string | undefined => {
  if (!hierarchy) {
    return undefined
  }

  return hierarchy
    .toArray()
    .filter((node) => node.type === DvObjectType.COLLECTION)
    .at(-1)?.name
}

export const formatDocumentTitle = (title?: string, parentTitle?: string): string => {
  if (title && parentTitle) {
    return `${title} - ${parentTitle}`
  }
  if (title) {
    return title
  }
  if (parentTitle) {
    return parentTitle
  }
  return getDefaultInstallationName()
}

export const useDocumentTitle = (title?: string, options?: UseDocumentTitleOptions): void => {
  const { rootCollection } = useRootCollection()
  const enabled = options?.enabled ?? true
  const resolvedParentTitle =
    options?.parentTitle ||
    (options?.useRootFallback ? rootCollection?.name || getDefaultInstallationName() : undefined)
  const fallbackTitle =
    options?.defaultTitle || rootCollection?.name || getDefaultInstallationName()

  useEffect(() => {
    if (!enabled || !title) {
      return
    }

    const previousTitle = document.title
    document.title = formatDocumentTitle(title, resolvedParentTitle)

    return () => {
      if (options?.restoreOnUnmount) {
        document.title = previousTitle
      } else {
        document.title = fallbackTitle
      }
    }
  }, [title, resolvedParentTitle, options?.restoreOnUnmount, fallbackTitle, enabled])
}
