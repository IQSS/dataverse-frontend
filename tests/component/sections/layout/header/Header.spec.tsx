import { UserMother } from '../../../users/domain/models/UserMother'
import { Header } from '../../../../../src/sections/layout/header/Header'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { NotificationRepository } from '@/notifications/domain/repositories/NotificationRepository'
import { WithRepositories } from '@tests/component/WithRepositories'
import { applyTestAppConfig } from '@tests/support/bootstrapAppConfig'
import { initAppConfig, type AppConfigInput } from '@/config'

function setHeaderBrandingConfig(branding: AppConfigInput['branding']) {
  applyTestAppConfig()
  window.__APP_CONFIG__ = {
    ...(window.__APP_CONFIG__ as AppConfigInput),
    branding
  }
  const result = initAppConfig()
  expect(result.ok).to.equal(true)
}

const testUser = UserMother.create()
const rootCollection = CollectionMother.create({ id: 'root' })
const collectionRepository: CollectionRepository = {} as CollectionRepository
const notificationRepository: NotificationRepository = {} as unknown as NotificationRepository

describe('Header component', () => {
  beforeEach(() => {
    collectionRepository.getById = cy.stub().resolves(rootCollection)
    notificationRepository.getUnreadNotificationsCount = cy.stub().resolves(0)
  })

  afterEach(() => {
    applyTestAppConfig()
  })
  it('displays the brand', () => {
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )

    cy.findByRole('link', { name: /Dataverse/ })
      .should('exist')
      .and('have.attr', 'href')
  })

  it('displays the user name when the user is logged in', () => {
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.findByText(testUser.displayName).should('be.visible')
    cy.findByText(testUser.displayName).click()
    cy.findByText('Log Out').should('be.visible')
  })

  it('displays the Add Data Button when the user is logged in', () => {
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )

    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    const addDataBtn = cy.findByRole('button', { name: /Add Data/i })
    addDataBtn.should('exist')
    addDataBtn.click()
    cy.findByRole('link', { name: 'New Collection' }).should('be.visible')
    cy.findByRole('link', { name: 'New Dataset' }).should('be.visible')
  })

  it('displays the Log In button when the user is not logged in', () => {
    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.findByRole('button', { name: 'Log In' }).should('exist')
  })

  it('does not display the Add Data button when the user is not logged in', () => {
    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.findByRole('button', { name: /Add Data/i }).should('not.exist')
  })
  it('Displays the unread notifications badge', () => {
    notificationRepository.getUnreadNotificationsCount = cy.stub().resolves(3)
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.get('[data-testid="unread-notifications-badge"]').should('exist').and('contain', '3')
  })
  it('trigger oidcLogin when the Log In button is clicked', () => {
    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.findByRole('button', { name: 'Log In' }).click()
  })

  it('renders custom header logo with alt text and hides duplicate title by default', () => {
    setHeaderBrandingConfig({
      dataverseName: 'Harvard Dataverse',
      headerLogoUrl: 'https://example.org/custom-logo.png',
      headerLogoAlt: 'Harvard Dataverse'
    })
    cy.intercept('GET', 'https://example.org/custom-logo.png', {
      statusCode: 200,
      headers: { 'content-type': 'image/svg+xml' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40"></svg>'
    })

    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )

    cy.findByRole('img', { name: 'Harvard Dataverse' })
      .should('exist')
      .and('have.attr', 'src', 'https://example.org/custom-logo.png')
    cy.findByText('Dataverse').should('not.exist')
  })

  it('renders relative custom header logo and shows title when showHeaderTitle is true', () => {
    setHeaderBrandingConfig({
      dataverseName: 'Demo Dataverse',
      headerLogoUrl: 'images/harvard-dataverse-logo.png',
      headerLogoAlt: 'Custom Institution Logo',
      showHeaderTitle: true
    })

    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )

    cy.findByRole('img', { name: 'Custom Institution Logo' })
      .should('exist')
      .and('have.attr', 'src')
      .and('include', 'images/harvard-dataverse-logo.png')
    cy.findByText('Dataverse').should('exist')
  })

  it('falls back to the default Dataverse logo and title if a custom logo fails to load', () => {
    setHeaderBrandingConfig({
      dataverseName: 'Broken Logo Dataverse',
      headerLogoUrl: '/broken-custom-logo.png',
      headerLogoAlt: 'Broken Custom Logo'
    })
    cy.intercept('GET', '**/broken-custom-logo.png', { statusCode: 404 }).as('brokenLogo')

    cy.customMount(
      <WithRepositories collectionRepository={collectionRepository}>
        <Header notficationRepository={notificationRepository} />
      </WithRepositories>
    )

    cy.wait('@brokenLogo')
    cy.findByRole('img', { name: 'Dataverse' }).should('exist')
    cy.findByText('Dataverse').should('exist')
  })
})
