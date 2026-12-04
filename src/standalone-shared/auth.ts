import { ApiConfig, DataverseApiAuthMechanism } from '@iqss/dataverse-client-javascript'

export interface AuthSource {
  bearerToken?: string
  getBearerToken?: () => string | null | undefined
  apiKey?: string
}

export function configureSdkAuth(siteUrl: string, source: AuthSource): void {
  const apiBaseUrl = `${siteUrl}/api/v1`

  const tokenGetter: (() => string | null) | undefined =
    source.getBearerToken !== undefined || source.bearerToken !== undefined
      ? () => source.getBearerToken?.() ?? source.bearerToken ?? null
      : undefined

  if (tokenGetter !== undefined) {
    ApiConfig.init(
      apiBaseUrl,
      DataverseApiAuthMechanism.BEARER_TOKEN,
      undefined,
      undefined,
      tokenGetter
    )
    return
  }

  if (source.apiKey) {
    ApiConfig.init(apiBaseUrl, DataverseApiAuthMechanism.API_KEY, source.apiKey)
    return
  }

  ApiConfig.init(apiBaseUrl, DataverseApiAuthMechanism.SESSION_COOKIE)
}
