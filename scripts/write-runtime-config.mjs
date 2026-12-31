import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import vm from 'node:vm'

const sourcePath = path.resolve('public/config.js')
const outputPath = path.resolve('dist/config.js')

const source = await readFile(sourcePath, 'utf8')

const sandbox = { window: {} }
vm.createContext(sandbox)
new vm.Script(source, { filename: sourcePath }).runInContext(sandbox)

const baseConfig = sandbox.window.__APP_CONFIG__

if (!baseConfig || typeof baseConfig !== 'object') {
  throw new Error(`Expected window.__APP_CONFIG__ to be defined in ${sourcePath}`)
}

const withOverride = (key, value) => (value ? { [key]: value } : {})
const useOrigin = process.argv.includes('--use-origin')
const showHeaderTitleEnv = process.env.BRANDING_SHOW_HEADER_TITLE

const brandingOverrides = {
  ...withOverride('headerLogoUrl', process.env.BRANDING_HEADER_LOGO_URL),
  ...withOverride('headerLogoAlt', process.env.BRANDING_HEADER_LOGO_ALT),
  ...(showHeaderTitleEnv !== undefined && showHeaderTitleEnv !== ''
    ? { showHeaderTitle: showHeaderTitleEnv === 'true' }
    : {})
}

const runtimeConfig = {
  ...baseConfig,
  ...(useOrigin
    ? { backendUrl: '' }
    : withOverride('backendUrl', process.env.DATAVERSE_BACKEND_URL)),
  ...(baseConfig.branding || Object.keys(brandingOverrides).length > 0
    ? {
        branding: {
          ...baseConfig.branding,
          ...brandingOverrides
        }
      }
    : {}),
  oidc: {
    ...baseConfig.oidc,
    ...withOverride('clientId', process.env.OIDC_CLIENT_ID),
    ...withOverride('authorizationEndpoint', process.env.OIDC_AUTHORIZATION_ENDPOINT),
    ...withOverride('tokenEndpoint', process.env.OIDC_TOKEN_ENDPOINT),
    ...withOverride('logoutEndpoint', process.env.OIDC_LOGOUT_ENDPOINT),
    ...withOverride('localStorageKeyPrefix', process.env.OIDC_STORAGE_KEY_PREFIX)
  }
}

await mkdir(path.dirname(outputPath), { recursive: true })
await writeFile(outputPath, `window.__APP_CONFIG__ = ${JSON.stringify(runtimeConfig, null, 2)}\n`)
