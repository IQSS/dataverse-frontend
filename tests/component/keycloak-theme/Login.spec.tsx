import { useEffect } from 'react'
import type { TemplateProps } from 'keycloakify/login/TemplateProps'
import Login from '@/keycloak-theme/login/pages/Login'
import CustomTemplate from '@/keycloak-theme/login/Template'
import { type I18n, useI18n } from '@/keycloak-theme/login/i18n'
import type { KcContext } from '@/keycloak-theme/login/KcContext'

const createLoginKcContext = (
  realmDisplayName = 'Dataverse Realm'
): Extract<KcContext, { pageId: 'login.ftl' }> =>
  ({
    themeType: 'login',
    themeName: 'dataverse',
    pageId: 'login.ftl',
    locale: {
      currentLanguageTag: 'en',
      supported: [{ languageTag: 'en', label: 'English', url: '#' }],
      rtl: false
    },
    realm: {
      name: 'dataverse',
      displayName: realmDisplayName,
      displayNameHtml: realmDisplayName,
      internationalizationEnabled: false,
      registrationEmailAsUsername: false,
      registrationAllowed: false,
      rememberMe: false,
      resetPasswordAllowed: false,
      loginWithEmailAllowed: true,
      duplicateEmailsAllowed: false,
      editUsernameAllowed: false,
      password: true
    },
    url: {
      loginAction: '/login-action',
      loginUrl: '/login',
      registrationUrl: '/register',
      loginResetCredentialsUrl: '/reset-credentials',
      loginRestartFlowUrl: '/restart',
      resourcesPath: '',
      resourcesCommonPath: '',
      firstLoginUrl: '/first-login',
      loginUsernameReminderUrl: '/username-reminder'
    },
    login: {
      username: ''
    },
    usernameHidden: false,
    registrationDisabled: false,
    messagesPerField: {
      existsError: () => false,
      get: () => '',
      exists: () => false,
      printIfExists: () => undefined
    },
    auth: {
      showUsername: false,
      showResetCredentials: false,
      showTryAnotherWayLink: false
    },
    social: {
      displayInfo: false,
      providers: []
    },
    scripts: [],
    isAppInitiatedAction: false,
    'x-keycloakify': {
      messages: {}
    }
  } as unknown as Extract<KcContext, { pageId: 'login.ftl' }>)

// Keycloakify's Template.useInitialize reloads the window if Template is mounted more than once in the same spec.
function TemplateTitleStub({
  documentTitle,
  kcContext,
  i18n,
  children
}: TemplateProps<KcContext, I18n>) {
  const { msgStr } = i18n

  useEffect(() => {
    document.title =
      documentTitle ?? msgStr('loginTitle', kcContext.realm.displayName || kcContext.realm.name)
  }, [documentTitle, kcContext.realm.displayName, kcContext.realm.name, msgStr])

  return <div>{children}</div>
}

function LoginHarness({
  realmDisplayName,
  Template = CustomTemplate
}: {
  realmDisplayName?: string
  Template?: typeof CustomTemplate
}) {
  const kcContext = createLoginKcContext(realmDisplayName)
  const { i18n } = useI18n({ kcContext })

  return (
    <Login
      kcContext={kcContext}
      i18n={i18n}
      classes={{}}
      Template={Template}
      doUseDefaultCss={false}
    />
  )
}

describe('Keycloak Login theme document title', () => {
  it('sets document.title using the root collection name returned by /api/dataverses/:root', () => {
    cy.intercept('GET', '/api/dataverses/:root', {
      statusCode: 200,
      body: {
        status: 'OK',
        data: {
          name: 'Demo Dataverse'
        }
      }
    }).as('getRootCollection')

    cy.mount(<LoginHarness realmDisplayName="Realm Fallback Name" Template={CustomTemplate} />)

    cy.wait('@getRootCollection')
    cy.document().its('title').should('eq', 'Log In - Demo Dataverse')
  })

  it('falls back to realm display name when /api/dataverses/:root is unavailable', () => {
    cy.intercept('GET', '/api/dataverses/:root', {
      statusCode: 404,
      body: {}
    }).as('getRootCollectionFailed')

    cy.mount(<LoginHarness realmDisplayName="Demo Realm" Template={TemplateTitleStub} />)

    cy.wait('@getRootCollectionFailed')
    cy.document().its('title').should('eq', 'Log In - Demo Realm')
  })
})
