import { useEffect, useRef, useState } from 'react'
import { DatasetRepository } from '@/dataset/domain/repositories/DatasetRepository'
import { DatasetThumbnailCandidate } from '@/dataset/domain/models/DatasetThumbnailCandidate'
import { InvalidThumbnail, ThumbnailValidationError, validateThumbnail } from './thumbnailImage'
import { getDatasetThumbnail } from '@/dataset/domain/useCases/getDatasetThumbnail'
import { getDatasetThumbnailCandidates } from '@/dataset/domain/useCases/getDatasetThumbnailCandidates'
import { setDatasetThumbnailFromFile } from '@/dataset/domain/useCases/setDatasetThumbnailFromFile'
import { uploadDatasetThumbnail } from '@/dataset/domain/useCases/uploadDatasetThumbnail'
import { deleteDatasetThumbnail } from '@/dataset/domain/useCases/deleteDatasetThumbnail'
import { useObjectUrl } from '@/shared/hooks/useObjectUrl'

export interface DatasetThumbnailManagerProps {
  datasetId: number
  datasetRepository: DatasetRepository
  isLocked?: boolean
  onSaved: () => void
  onCancel: () => void
  onDirtyChange?: (dirty: boolean) => void
  onSavingChange?: (saving: boolean) => void
}

type ThumbnailIntent =
  | { kind: 'original' }
  | { kind: 'upload'; file: File }
  | { kind: 'file'; candidate: DatasetThumbnailCandidate & { dataFileId: number } }
  | { kind: 'remove' }

type ThumbnailLoad =
  | { status: 'loading' | 'error' }
  | {
      status: 'ready'
      image?: Blob
      selectedCandidate?: DatasetThumbnailCandidate
      candidates: (DatasetThumbnailCandidate & { dataFileId: number })[]
      fileOrigin: boolean
    }

export function useDatasetThumbnail({
  datasetId,
  datasetRepository,
  isLocked,
  onSaved,
  onCancel,
  onDirtyChange,
  onSavingChange
}: DatasetThumbnailManagerProps) {
  const [load, setLoad] = useState<ThumbnailLoad>({ status: 'loading' })
  const [intent, setIntent] = useState<ThumbnailIntent>({ kind: 'original' })
  const [error, setError] = useState<ThumbnailValidationError | 'saveError'>()
  const [validating, setValidating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reload, setReload] = useState(0)
  const session = useRef({ active: false, choice: 0, saving: false })
  const dirty = intent.kind !== 'original'

  useEffect(() => {
    const current = { active: true, choice: 0, saving: false }
    session.current = current
    setLoad({ status: 'loading' })
    setIntent({ kind: 'original' })
    setError(undefined)
    setValidating(false)
    setSaving(false)
    void Promise.all([
      getDatasetThumbnail(datasetId, datasetRepository),
      getDatasetThumbnailCandidates(datasetId, datasetRepository)
    ]).then(
      ([image, candidates]) => {
        if (!current.active) return
        const fileCandidates = candidates.filter(
          (candidate): candidate is DatasetThumbnailCandidate & { dataFileId: number } =>
            candidate.dataFileId !== undefined
        )
        setLoad({
          status: 'ready',
          image,
          candidates: fileCandidates,
          fileOrigin:
            image !== undefined &&
            !candidates.some((candidate) => candidate.dataFileId === undefined)
        })
      },
      () => {
        if (current.active) setLoad({ status: 'error' })
      }
    )
    return () => {
      current.active = false
    }
  }, [datasetId, datasetRepository, reload])

  useEffect(() => {
    onDirtyChange?.(dirty)
    return () => {
      if (dirty) onDirtyChange?.(false)
    }
  }, [dirty, onDirtyChange])

  useEffect(() => {
    onSavingChange?.(saving)
    return () => {
      if (saving) onSavingChange?.(false)
    }
  }, [saving, onSavingChange])

  useEffect(() => {
    if (!isLocked) return
    session.current.choice++
    setValidating(false)
  }, [isLocked])

  const canEdit = load.status === 'ready' && !isLocked && !saving

  const stage = (next: ThumbnailIntent) => {
    if (!canEdit || session.current.saving) return
    session.current.choice++
    setValidating(false)
    setError(undefined)
    setIntent(next)
  }

  const upload = async (file: File) => {
    if (!canEdit || session.current.saving) return
    const current = session.current
    const choice = ++current.choice
    setValidating(true)
    setError(undefined)
    try {
      const validatedFile = await validateThumbnail(file)
      if (current.active && current.choice === choice) {
        setIntent({ kind: 'upload', file: validatedFile })
      }
    } catch (cause) {
      if (current.active && current.choice === choice) {
        setError(cause instanceof InvalidThumbnail ? cause.reason : 'invalidImage')
      }
    } finally {
      if (current.active && current.choice === choice) setValidating(false)
    }
  }

  const remove = () => {
    stage(
      load.status === 'ready' && (load.image || load.selectedCandidate)
        ? { kind: 'remove' }
        : { kind: 'original' }
    )
  }

  const cancel = () => {
    if (session.current.saving) return
    session.current.choice++
    setValidating(false)
    setIntent({ kind: 'original' })
    setError(undefined)
    onDirtyChange?.(false)
    onCancel()
  }

  const save = async () => {
    if (!canEdit || !dirty || validating || session.current.saving) return
    const current = session.current
    current.saving = true
    setSaving(true)
    setError(undefined)
    try {
      switch (intent.kind) {
        case 'upload':
          await uploadDatasetThumbnail(datasetId, intent.file, datasetRepository)
          break
        case 'file':
          await setDatasetThumbnailFromFile(
            datasetId,
            intent.candidate.dataFileId,
            datasetRepository
          )
          break
        case 'remove':
          await deleteDatasetThumbnail(datasetId, datasetRepository)
          break
      }
    } catch {
      if (current.active) setError('saveError')
      return
    } finally {
      current.saving = false
      if (current.active) setSaving(false)
    }
    if (!current.active) return
    if (load.status === 'ready') {
      setLoad({
        ...load,
        image: intent.kind === 'upload' ? intent.file : undefined,
        selectedCandidate: intent.kind === 'file' ? intent.candidate : undefined,
        fileOrigin: intent.kind === 'file'
      })
    }
    setIntent({ kind: 'original' })
    onDirtyChange?.(false)
    onSaved()
  }

  const blob =
    intent.kind === 'upload'
      ? intent.file
      : intent.kind === 'original' && load.status === 'ready'
      ? load.image
      : undefined
  const objectUrl = useObjectUrl(blob)

  return {
    load,
    intent,
    error,
    validating,
    saving,
    dirty,
    canEdit,
    blob,
    objectUrl,
    upload,
    stage,
    remove,
    cancel,
    save,
    retry: () => setReload((value) => value + 1)
  }
}
