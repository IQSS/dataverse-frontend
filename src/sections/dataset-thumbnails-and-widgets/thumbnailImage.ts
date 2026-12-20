export const MAX_THUMBNAIL_BYTES = 500000

export type ThumbnailValidationError = 'sizeError' | 'typeError' | 'invalidImage'

export class InvalidThumbnail extends Error {
  constructor(readonly reason: ThumbnailValidationError) {
    super(reason)
  }
}

export async function validateThumbnail(file: File): Promise<File> {
  if (file.size > MAX_THUMBNAIL_BYTES) throw new InvalidThumbnail('sizeError')

  const bytes = new Uint8Array(await file.slice(0, 8).arrayBuffer())
  const isPng = [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte)
  const isJpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
  if (!isPng && !isJpeg) throw new InvalidThumbnail('typeError')

  const type = isPng ? 'image/png' : 'image/jpeg'
  const imageFile = file.type === type ? file : new File([file], file.name, { type })
  const url = URL.createObjectURL(imageFile)
  try {
    await new Promise<void>((resolve, reject) => {
      const image = new Image()
      image.onload = () => {
        if (image.naturalWidth > 0 && image.naturalHeight > 0) resolve()
        else reject(new InvalidThumbnail('invalidImage'))
      }
      image.onerror = () => reject(new InvalidThumbnail('invalidImage'))
      image.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
  return imageFile
}

export function candidateImageSource(base64Image: string): string {
  return base64Image.startsWith('data:') ? base64Image : `data:image/png;base64,${base64Image}`
}
