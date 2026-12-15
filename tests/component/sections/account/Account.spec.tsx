import { Account } from '../../../../src/sections/account/Account'
import { AccountHelper } from '../../../../src/sections/account/AccountHelper'
import { CollectionMockRepository } from '@/stories/collection/CollectionMockRepository'
import { RoleMockRepository } from '@/stories/account/RoleMockRepository'
import { NotificationType } from '@/notifications/domain/models/Notification'
import { WithRepositories } from '@tests/component/WithRepositories'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import { RootCollectionProvider } from '@/shared/contexts/root-collection/RootCollectionProvider'
import { resetDefaultInstallationName } from '@/shared/hooks/useDocumentTitle'

const mockRepository = {
  getAllNotificationsByUser: () =>
    Promise.resolve({
      totalItemCount: 3,
      items: [
        {
          id: 1,
          type: NotificationType.CREATE_COLLECTION,
          sentTimestamp: new Date().toISOString(),
          displayAsRead: false,
          collectionDisplayName: 'Climate Data',
          collectionAlias: 'climate',
          ownerDisplayName: 'Jane Doe',
          ownerAlias: 'jane_doe',
          userGuidesBaseUrl: 'https://guides.dataverse.org',
          userGuidesVersion: 'v5.12'
        },
        {
          id: 2,
          type: NotificationType.ASSIGN_ROLE,
          sentTimestamp: new Date().toISOString(),
          displayAsRead: false,
          collectionDisplayName: 'Biodiversity Data',
          collectionAlias: 'biodiversity',
          roleAssignments: [
            {
              id: 1,
              assignee: 'alice_user',
              definitionPointId: 100,
              roleId: 2,
              roleName: 'Curator',
              _roleAlias: 'curator'
            }
          ],
          ownerDisplayName: 'Alice Smith',
          ownerAlias: 'alice_smith'
        }
      ]
    }),
  markNotificationAsRead: (_id: number) => Promise.resolve(),
  deleteNotification: (_id: number) => Promise.resolve(),
  getUnreadNotificationsCount: () => Promise.resolve(1)
}
describe('Account', () => {
  it('should render the component', () => {
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={new CollectionMockRepository()}>
        <Account
          defaultActiveTabKey={AccountHelper.ACCOUNT_PANEL_TABS_KEYS.notifications}
          roleRepository={new RoleMockRepository()}
          notificationRepository={mockRepository}
        />
      </WithRepositories>
    )

    cy.get('h1').should('contain.text', 'Account')
    cy.findByRole('tab', { name: 'My Data' }).should('exist').and('be.enabled')
    cy.findByRole('tab', { name: 'Notifications' }).should('exist').and('be.enabled')
    cy.findByRole('tab', { name: 'Account Information' }).should('exist')
    cy.findByRole('tab', { name: 'API Token' }).should('be.enabled')
  })

  it('clicks on the Account Information tab', () => {
    cy.mountAuthenticated(
      <WithRepositories collectionRepository={new CollectionMockRepository()}>
        <Account
          defaultActiveTabKey={AccountHelper.ACCOUNT_PANEL_TABS_KEYS.notifications}
          roleRepository={new RoleMockRepository()}
          notificationRepository={mockRepository}
        />
      </WithRepositories>
    )

    cy.findByRole('tab', { name: 'Account Information' }).click()
  })

  it('sets document.title to Account with the named root collection', () => {
    resetDefaultInstallationName()
    const collectionRepository = {
      getById: cy.stub().resolves(CollectionMother.create({ name: 'Demo Dataverse' }))
    } as unknown as CollectionRepository

    cy.mountAuthenticated(
      <WithRepositories collectionRepository={collectionRepository}>
        <RootCollectionProvider collectionRepository={collectionRepository}>
          <Account
            defaultActiveTabKey={AccountHelper.ACCOUNT_PANEL_TABS_KEYS.myData}
            roleRepository={new RoleMockRepository()}
            notificationRepository={mockRepository}
          />
        </RootCollectionProvider>
      </WithRepositories>
    )

    cy.document().its('title').should('eq', 'Account - Demo Dataverse')
  })
})
