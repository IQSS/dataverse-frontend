// Runtime configuration for Dataverse Frontend
// Edit values to match your environment.
// This file is loaded at runtime (no rebuild required) and validated against src/config.ts schema.

window.__APP_CONFIG__ = {
  // Base URL of your Dataverse backend.
  // Omit or leave empty to use the origin the app is served from (e.g. when deployed in the same Payara as Dataverse).
  backendUrl: 'http://localhost:8000',
  // Optional banner shown at the top of the app when set. Basic HTML markup is supported.
  // Use a string for one message across all languages, or map language codes to localized messages.
  bannerMessage: {
    en: "You are using the new Dataverse <strong>Modern version</strong>. This is an early release and some features from the original site are not yet available. Please see the <a href='https://dataverse.harvard.edu/modern/featured-item/harvard/1'>Project Roadmap</a> for details.",
    es: "Está utilizando la nueva <strong>versión moderna</strong> de Dataverse. Esta es una versión preliminar y algunas funciones del sitio original aún no están disponibles. Consulte la <a href='https://dataverse.harvard.edu/modern/featured-item/harvard/1'>hoja de ruta del proyecto</a> para más detalles."
  },
  // OIDC provider settings
  oidc: {
    clientId: 'test',
    authorizationEndpoint: 'http://localhost:8000/realms/test/protocol/openid-connect/auth',
    tokenEndpoint: 'http://localhost:8000/realms/test/protocol/openid-connect/token',
    logoutEndpoint: 'http://localhost:8000/realms/test/protocol/openid-connect/logout',
    // All auth-related storage keys will be prefixed with this string
    localStorageKeyPrefix: 'DV_'
  },
  // Optional. Show "Sign Up" links to the sign-up page. Requires the backend's
  // dataverse.feature.api-builtin-user-signup feature flag and :AllowSignUp.
  signUpEnabled: true,
  // Optional. Let new users connect their ORCID iD on the sign-up form. Requires an ORCID OAuth2
  // provider in the backend. ORCID doesn't accept localhost redirect URIs, so it is turned off on localhost.
  signUpWithOrcidEnabled: window.location.hostname !== 'localhost',
  // UI languages available to users (if more than one is provided a language switcher will be shown)
  languages: [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' }
  ],
  // Default language code from the list above
  defaultLanguage: 'en',
  // Optional branding values for homepage/footer text
  branding: {
    // Used in homepage strings such as "{{dataverseName}} is a repository..."
    dataverseName: 'Harvard Dataverse'
  },
  homepage: {
    supportUrl: 'https://support.dataverse.harvard.edu/'
  },
  footer: {
    copyrightHolder: 'The President & Fellows of Harvard College',
    privacyPolicyUrl: 'https://support.dataverse.harvard.edu/harvard-dataverse-privacy-policy'
  }
}
