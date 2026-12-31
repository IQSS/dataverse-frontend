import * as z from 'zod'

declare global {
  interface Window {
    __APP_CONFIG__: AppConfigInput | undefined
  }
}

let CONFIG: AppConfig | undefined

const BannerMessageSchema = z.union([z.string(), z.record(z.string(), z.string())])

const HeaderLogoUrlSchema = z
  .string()
  .trim()
  .refine(
    (value) => {
      if (value === '') {
        return true
      }
      if (value.startsWith('/') || value.startsWith('./') || !value.includes(':')) {
        return !value.startsWith('//') && !/\s/.test(value)
      }
      try {
        const parsedUrl = new URL(value)
        return parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:'
      } catch {
        return false
      }
    },
    { message: 'headerLogoUrl must be a valid http(s) URL or relative path.' }
  )
  .transform((value) => (value.length > 0 ? value : undefined))
  .optional()

export function resolveBrandingAssetUrl(assetUrl: string, baseUrl = '/'): string {
  if (/^https?:\/\//i.test(assetUrl) || assetUrl.startsWith('/')) {
    return assetUrl
  }

  const normalizedBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const normalizedPath = assetUrl.replace(/^\.\//, '')

  return `${normalizedBase}${normalizedPath}`
}

const AppConfigSchema = z.object({
  // When omitted or empty, defaults to the origin the app is served from,
  // e.g. when deployed as a war in the same Payara as the Dataverse backend.
  backendUrl: z
    .union([z.url(), z.literal('')])
    .optional()
    .transform((url) => url || window.location.origin),
  bannerMessage: BannerMessageSchema.optional(),
  oidc: z.object({
    clientId: z.string(),
    authorizationEndpoint: z.url(),
    tokenEndpoint: z.url(),
    logoutEndpoint: z.url(),
    localStorageKeyPrefix: z.string()
  }),
  defaultLanguage: z.string().toLowerCase(),
  languages: z.array(
    z.object({
      code: z.string().toLowerCase(),
      name: z.string()
    })
  ),
  branding: z
    .object({
      dataverseName: z.string().optional(),
      headerLogoUrl: HeaderLogoUrlSchema,
      headerLogoAlt: z.string().optional(),
      showHeaderTitle: z.boolean().optional()
    })
    .optional(),
  homepage: z
    .object({
      supportUrl: z.url().optional()
    })
    .optional(),
  footer: z
    .object({
      copyrightHolder: z.string().optional(),
      privacyPolicyUrl: z.url().optional()
    })
    .optional()
})

export type AppConfig = z.infer<typeof AppConfigSchema>
export type AppConfigInput = z.input<typeof AppConfigSchema>

export type AppConfigResult =
  | { ok: true; value: AppConfig }
  | { ok: false; message: string; schemaError?: string }

/**
 * This function initializes the application configuration by validating and loading it from the global window object.
 * There is a script tag in index.html that loads /config.js at runtime, which sets window.__APP_CONFIG__.
 * This helps changing configuration at runtime without rebuilding the application.
 * It returns an object indicating whether the initialization was successful or not, along with the configuration value or an error message.
 */
export function initAppConfig(): AppConfigResult {
  const raw = typeof window !== 'undefined' ? window.__APP_CONFIG__ : undefined

  if (!raw) {
    return {
      ok: false,
      message: import.meta.env.DEV
        ? 'Configuration not found. Make sure public/config.js exists.'
        : 'Configuration not found. Make sure that config.js exists.'
    }
  }

  const parsed = AppConfigSchema.safeParse(raw)
  if (!parsed.success) {
    return {
      ok: false,
      message: import.meta.env.DEV
        ? 'Invalid configuration. Make sure your public/config.js file matches the schema defined in src/config.ts -> AppConfigSchema.'
        : 'Invalid configuration. Make sure you have a valid config.js file.',
      schemaError: z.prettifyError(parsed.error)
    }
  }

  CONFIG = parsed.data

  return { ok: true, value: CONFIG }
}

export function requireAppConfig(): AppConfig {
  if (!CONFIG) {
    const result = initAppConfig()
    if (!result.ok) {
      const details = result.schemaError ? `\n${result.schemaError}` : ''
      throw new Error(`${result.message}${details}`)
    }
  }
  return CONFIG as AppConfig
}
