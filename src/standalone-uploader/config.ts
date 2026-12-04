export interface DvUploaderConfig {
  siteUrl: string
  datasetPid: string
  bearerToken?: string
  getBearerToken?: () => string | null | undefined
  apiKey?: string
  locale?: string
  localesPath?: string
  rootElementId?: string
}

declare global {
  interface Window {
    dvUploaderConfig?: DvUploaderConfig
  }
}
