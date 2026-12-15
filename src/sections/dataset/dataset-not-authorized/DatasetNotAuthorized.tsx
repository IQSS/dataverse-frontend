import { useTranslation } from 'react-i18next'
import { Alert, Col, Row } from '@iqss/dataverse-design-system'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import styles from '../Dataset.module.scss'

export function DatasetNotAuthorized() {
  const { t } = useTranslation('dataset')
  useDocumentTitle(t('alerts.notAuthorized.heading'), { useRootFallback: true })

  return (
    <article data-testid="not-authorized-container">
      <div className={styles.container}>
        <Row>
          <Col>
            <Alert
              variant="danger"
              customHeading={t('alerts.notAuthorized.heading')}
              dismissible={false}>
              {t('alerts.notAuthorized.alertText')}
            </Alert>
          </Col>
        </Row>
      </div>
    </article>
  )
}
