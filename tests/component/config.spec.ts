import { initAppConfig, resolveBrandingAssetUrl, type AppConfigInput } from '@/config'
import { applyTestAppConfig } from '../support/bootstrapAppConfig'

describe('initAppConfig', () => {
  let testConfig: AppConfigInput

  beforeEach(() => {
    applyTestAppConfig()
    testConfig = { ...(window.__APP_CONFIG__ as AppConfigInput) }
  })

  afterEach(() => {
    applyTestAppConfig()
  })

  it('keeps an explicitly configured backendUrl', () => {
    window.__APP_CONFIG__ = { ...testConfig, backendUrl: 'https://demo.dataverse.org' }

    const result = initAppConfig()

    expect(result.ok).to.equal(true)
    expect(result.ok && result.value.backendUrl).to.equal('https://demo.dataverse.org')
  })

  it('defaults backendUrl to the current origin when it is omitted', () => {
    const configWithoutBackendUrl = { ...testConfig }
    delete configWithoutBackendUrl.backendUrl
    window.__APP_CONFIG__ = configWithoutBackendUrl

    const result = initAppConfig()

    expect(result.ok).to.equal(true)
    expect(result.ok && result.value.backendUrl).to.equal(window.location.origin)
  })

  it('defaults backendUrl to the current origin when it is empty', () => {
    window.__APP_CONFIG__ = { ...testConfig, backendUrl: '' }

    const result = initAppConfig()

    expect(result.ok).to.equal(true)
    expect(result.ok && result.value.backendUrl).to.equal(window.location.origin)
  })

  it('rejects a backendUrl that is not a valid URL', () => {
    window.__APP_CONFIG__ = { ...testConfig, backendUrl: 'not-a-url' }

    const result = initAppConfig()

    expect(result.ok).to.equal(false)
  })

  describe('branding.headerLogoUrl and resolveBrandingAssetUrl', () => {
    it('accepts valid http(s) and relative headerLogoUrl values', () => {
      window.__APP_CONFIG__ = {
        ...testConfig,
        branding: {
          ...testConfig.branding,
          headerLogoUrl: 'https://example.org/logo.png',
          headerLogoAlt: 'Example Dataverse',
          showHeaderTitle: false
        }
      }

      const externalResult = initAppConfig()
      expect(externalResult.ok).to.equal(true)
      expect(externalResult.ok && externalResult.value.branding.headerLogoUrl).to.equal(
        'https://example.org/logo.png'
      )
      expect(externalResult.ok && externalResult.value.branding.headerLogoAlt).to.equal(
        'Example Dataverse'
      )
      expect(externalResult.ok && externalResult.value.branding.showHeaderTitle).to.equal(false)

      window.__APP_CONFIG__ = {
        ...testConfig,
        branding: {
          ...testConfig.branding,
          headerLogoUrl: 'images/harvard-dataverse-logo.png'
        }
      }

      const relativeResult = initAppConfig()
      expect(relativeResult.ok).to.equal(true)
      expect(relativeResult.ok && relativeResult.value.branding.headerLogoUrl).to.equal(
        'images/harvard-dataverse-logo.png'
      )
    })

    it('normalizes empty headerLogoUrl to undefined', () => {
      window.__APP_CONFIG__ = {
        ...testConfig,
        branding: {
          ...testConfig.branding,
          headerLogoUrl: '   '
        }
      }

      const result = initAppConfig()
      expect(result.ok).to.equal(true)
      expect(result.ok && result.value.branding.headerLogoUrl).to.equal(undefined)
    })

    it('rejects unsafe schemes and protocol-relative headerLogoUrl values', () => {
      for (const unsafeUrl of [
        'javascript:alert(1)',
        'data:text/html,<svg onload=alert(1)>',
        '//evil.example/logo.png'
      ]) {
        window.__APP_CONFIG__ = {
          ...testConfig,
          branding: {
            ...testConfig.branding,
            headerLogoUrl: unsafeUrl
          }
        }

        const result = initAppConfig()
        expect(result.ok, `Expected ${unsafeUrl} to be rejected`).to.equal(false)
      }
    })

    it('resolves relative and root-relative asset URLs against BASENAME_URL', () => {
      expect(resolveBrandingAssetUrl('https://cdn.example.org/logo.svg', '/modern/')).to.equal(
        'https://cdn.example.org/logo.svg'
      )
      expect(resolveBrandingAssetUrl('images/harvard-dataverse-logo.png', '/modern')).to.equal(
        '/modern/images/harvard-dataverse-logo.png'
      )
      expect(resolveBrandingAssetUrl('./images/harvard-dataverse-logo.png', '/modern/')).to.equal(
        '/modern/images/harvard-dataverse-logo.png'
      )
      expect(resolveBrandingAssetUrl('/images/harvard-dataverse-logo.png', '/modern/')).to.equal(
        '/images/harvard-dataverse-logo.png'
      )
      expect(resolveBrandingAssetUrl('images/harvard-dataverse-logo.png', '/')).to.equal(
        '/images/harvard-dataverse-logo.png'
      )
    })
  })
})
