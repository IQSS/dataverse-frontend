import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import { Tabs } from '@iqss/dataverse-design-system'
import { AccountHelper, AccountPanelTabKey } from './AccountHelper'
import { NotificationRepository } from '@/notifications/domain/repositories/NotificationRepository'
import { ApiTokenSection } from './api-token-section/ApiTokenSection'
import { AccountInfoSection } from './account-info-section/AccountInfoSection'
import { useLoading } from '../../shared/contexts/loading/LoadingContext'
import { useDocumentTitle, setDefaultInstallationName } from '../../shared/hooks/useDocumentTitle'
import { useRootCollection } from '@/shared/contexts/root-collection/RootCollectionProvider'
import { useCollectionRepositories } from '@/shared/contexts/repositories/RepositoriesProvider'
import { useCollection } from '../collection/useCollection'
import { MyDataItemsPanel } from '@/sections/account/my-data-section/MyDataItemsPanel'
import { RoleJSDataverseRepository } from '@/roles/infrastructure/repositories/RoleJSDataverseRepository'
import styles from './Account.module.scss'
import NotificationsSection from '@/sections/account/notifications-section/NotificationsSection'

const tabsKeys = AccountHelper.ACCOUNT_PANEL_TABS_KEYS

interface AccountProps {
  defaultActiveTabKey: AccountPanelTabKey
  roleRepository: RoleJSDataverseRepository
  notificationRepository: NotificationRepository
}

export const Account = ({
  defaultActiveTabKey,
  roleRepository,
  notificationRepository
}: AccountProps) => {
  const { t } = useTranslation('account')
  const [_, setSearchParams] = useSearchParams()
  const { setIsLoading } = useLoading()
  const { collectionRepository } = useCollectionRepositories()
  const { rootCollection, hasRootCollectionProvider } = useRootCollection()
  const { collection: fallbackCollection } = useCollection(
    collectionRepository,
    undefined,
    !hasRootCollectionProvider
  )
  const resolvedRootCollection = hasRootCollectionProvider ? rootCollection : fallbackCollection

  useEffect(() => {
    if (!hasRootCollectionProvider && resolvedRootCollection?.name) {
      setDefaultInstallationName(resolvedRootCollection.name)
    }
  }, [hasRootCollectionProvider, resolvedRootCollection?.name])

  useDocumentTitle(t('pageTitle'), {
    parentTitle: resolvedRootCollection?.name,
    useRootFallback: true
  })

  useEffect(() => setIsLoading(false), [setIsLoading])

  const updateSearchParamTabKeyOnSelect = (keySelected: string | null) => {
    if (keySelected !== defaultActiveTabKey) {
      setSearchParams({
        [AccountHelper.ACCOUNT_PANEL_TAB_QUERY_KEY]: keySelected as string
      })
    }
  }

  return (
    <section>
      <header className={styles['header']}>
        <h1>{t('pageTitle')}</h1>
      </header>

      <Tabs activeKey={defaultActiveTabKey} onSelect={updateSearchParamTabKeyOnSelect}>
        <Tabs.Tab eventKey={tabsKeys.myData} title={t('tabs.myData')}>
          <div className={styles['tab-container']}>
            <MyDataItemsPanel roleRepository={roleRepository} />
          </div>
        </Tabs.Tab>
        <Tabs.Tab eventKey={tabsKeys.notifications} title={t('tabs.notifications')}>
          <div className={styles['tab-container']}>
            <NotificationsSection notificationRepository={notificationRepository} />
          </div>
        </Tabs.Tab>
        <Tabs.Tab eventKey={tabsKeys.accountInformation} title={t('tabs.accountInformation')}>
          <div className={styles['tab-container']}>
            <AccountInfoSection />
          </div>
        </Tabs.Tab>
        <Tabs.Tab eventKey={tabsKeys.apiToken} title={t('tabs.apiToken')}>
          <div className={styles['tab-container']}>
            <ApiTokenSection />
          </div>
        </Tabs.Tab>
      </Tabs>
    </section>
  )
}
