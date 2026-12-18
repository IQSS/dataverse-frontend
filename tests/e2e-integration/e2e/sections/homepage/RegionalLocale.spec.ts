import { LANGUAGE_LOCAL_STORAGE_KEY } from '@/i18n'
import { FRONTEND_BASE_PATH } from '@tests/e2e-integration/shared/basePath'
import { buildConfigJsBody } from '@tests/support/bootstrapAppConfig'

const mexicanSpanishName = 'Español (México)'

function visitApp(browserLanguage: string, storedLanguage?: string) {
  cy.visit(`${FRONTEND_BASE_PATH}/`, {
    onBeforeLoad(win) {
      Object.defineProperty(win.navigator, 'language', { value: browserLanguage })
      if (storedLanguage) {
        win.localStorage.setItem(LANGUAGE_LOCAL_STORAGE_KEY, storedLanguage)
      } else {
        win.localStorage.removeItem(LANGUAGE_LOCAL_STORAGE_KEY)
      }
    }
  })
}

describe('Regional locale initialization with base-language translations', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/config.js', {
      statusCode: 200,
      headers: { 'content-type': 'application/javascript' },
      body: buildConfigJsBody()
    })
    cy.intercept('GET', '**/locales/es-mx/*.json', { statusCode: 404, body: {} })
  })

  afterEach(() => {
    cy.clearAllLocalStorage()
  })

  const cases = [
    { name: 'mixed-case default', code: 'es-MX', defaultLanguage: 'es-MX', browser: 'fr-FR' },
    { name: 'lowercase default', code: 'es-mx', defaultLanguage: 'es-mx', browser: 'fr-FR' },
    { name: 'browser preference', code: 'es-MX', defaultLanguage: 'es', browser: 'es-MX' },
    {
      name: 'existing mixed-case saved preference',
      code: 'es-MX',
      defaultLanguage: 'es',
      browser: 'fr-FR',
      stored: 'es-MX'
    }
  ]

  for (const { name, code, defaultLanguage, browser, stored } of cases) {
    it(
      `keeps Mexican Spanish selected from the ${name}`,
      {
        env: {
          languages: [
            { code: 'es', name: 'Español' },
            { code, name: mexicanSpanishName }
          ],
          defaultLanguage
        }
      },
      () => {
        visitApp(browser, stored)

        cy.findByTestId('language-switcher-dropdown-title').should('have.text', 'Idioma')
        cy.get('#language-switcher-dropdown').click()
        cy.findByText(mexicanSpanishName).should('have.class', 'active')
        cy.findByText('Español').should('not.have.class', 'active')
      }
    )
  }

  it(
    'keeps a selected mixed-case configured region after reloading',
    {
      env: {
        languages: [
          { code: 'es', name: 'Español' },
          { code: 'es-MX', name: mexicanSpanishName }
        ],
        defaultLanguage: 'es'
      }
    },
    () => {
      visitApp('fr-FR')
      cy.get('#language-switcher-dropdown').click()
      cy.findByText('Español').should('have.class', 'active')
      cy.findByText(mexicanSpanishName).click()
      cy.findByText(mexicanSpanishName).should('have.class', 'active')

      cy.reload()

      cy.findByTestId('language-switcher-dropdown-title').should('have.text', 'Idioma')
      cy.get('#language-switcher-dropdown').click()
      cy.findByText(mexicanSpanishName).should('have.class', 'active')
      cy.findByText('Español').should('not.have.class', 'active')
    }
  )
})
