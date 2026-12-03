import { type ReactNode, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Accordion } from '@iqss/dataverse-design-system'
import {
  type MetadataBlockInfo,
  type MetadataField
} from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { type DatasetTemplateInstruction } from '@/templates/domain/models/Template'
import { type User } from '@/users/domain/models/User'
import { type DatasetMetadataFormValues } from '../../MetadataFieldsHelper'
import { MetadataBlocksAccordion } from '../MetadataBlocksAccordion'
import { type UserDataPrefillValue } from '../userDataPrefill'
import { AccountSourceNote } from './AccountSourceNote'
import { type CreateDatasetLayoutOptions, DEFAULT_CREATE_DATASET_LAYOUT } from './layoutOptions'
import { PlainSection } from './PlainSection'
import { RequiredFieldsHelper, type RequiredFieldEntry } from './RequiredFieldsHelper'
import { RequiredFieldsSection } from './RequiredFieldsSection'
import { SectionHeading } from './SectionHeading'
import { TopicOrderLayout } from './TopicOrderLayout'
import { useRequiredFieldsStatus } from './useRequiredFieldsStatus'
import { useWording } from './useWording'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface RequiredFieldsFirstLayoutProps {
  metadataBlocksInfo: MetadataBlockInfo[]
  requiredFields: RequiredFieldEntry[]
  initialValues: DatasetMetadataFormValues
  accountPrefillValues: UserDataPrefillValue[]
  user: User | null
  datasetTemplateInstructions?: DatasetTemplateInstruction[]
  options?: CreateDatasetLayoutOptions
  /** Whether the view switch, when there is one, is set to show every field */
  expanded?: boolean
}

const STILL_NEEDED_KEY = 'still-needed'
const COMPLETED_KEY = 'completed'
const OPTIONAL_KEY = 'optional'
const OPTIONAL_PREVIEW_MAX_TITLES = 6

/**
 * The Create Dataset layout: the required fields that are still empty come first, from whichever
 * block they belong to; then the required fields that are already filled in (from the depositor's
 * account or a template); and last the optional fields, folded away and still grouped by block.
 *
 * Which section a field belongs to is decided once, from the values the form starts with, so that
 * fields do not jump around while the depositor is typing. The counts update live.
 *
 * The options choose between the layouts under discussion: the sections can be plain headings
 * instead of folding ones, the prefilled fields can stay among the required ones or fold away, and
 * the whole form can keep its topic order (block after block) instead.
 */
export const RequiredFieldsFirstLayout = ({
  metadataBlocksInfo,
  requiredFields,
  initialValues,
  accountPrefillValues,
  user,
  datasetTemplateInstructions,
  options = DEFAULT_CREATE_DATASET_LAYOUT,
  expanded = false
}: RequiredFieldsFirstLayoutProps) => {
  const { t } = useTranslation('shared', { keyPrefix: 'datasetMetadataForm.requiredFieldsFirst' })
  const wording = useWording(options.wording)

  const { stillNeeded, completed } = useMemo(
    () => RequiredFieldsHelper.splitByValues(requiredFields, initialValues),
    [requiredFields, initialValues]
  )

  const optionalBlocks = useMemo(
    () => RequiredFieldsHelper.getOptionalFieldsBlocks(metadataBlocksInfo),
    [metadataBlocksInfo]
  )

  const optionalFieldTitles = useMemo(
    () => RequiredFieldsHelper.getFieldTitles(optionalBlocks),
    [optionalBlocks]
  )

  // The note goes under the required fields the account filled in (Author and Point of Contact);
  // the optional Depositor and Deposit Date are left alone
  const renderAccountSourceNoteFor = (blockName: string, field: MetadataField): ReactNode => {
    if (!user || !field.isRequired) return null

    const formName = `${blockName}.${field.name}`
    const fieldPrefillValues = accountPrefillValues.filter(
      ({ fieldName }) => fieldName === formName || fieldName.startsWith(`${formName}.`)
    )

    return fieldPrefillValues.length > 0 ? (
      <AccountSourceNote user={user} prefillValues={fieldPrefillValues} />
    ) : null
  }

  const renderAccountSourceNote = (entry: RequiredFieldEntry) =>
    renderAccountSourceNoteFor(entry.blockName, entry.field)

  if (options.order === 'topic') {
    return (
      <TopicOrderLayout
        metadataBlocksInfo={metadataBlocksInfo}
        foldOptionalFields={options.optionalInBlocks === 'folded' && !expanded}
        blocks={options.blocks}
        foldMarker={options.foldMarker}
        wording={wording}
        renderFieldFooter={renderAccountSourceNoteFor}
        datasetTemplateInstructions={datasetTemplateInstructions}
      />
    )
  }

  const byKind = options.labels === 'required'
  const prefilledWithRequired = options.prefilled === 'with-required'
  const requiredEntries = prefilledWithRequired ? requiredFields : stillNeeded
  const prefilledEntries = prefilledWithRequired ? [] : completed

  const requiredTitle = byKind ? wording.requiredTitle : t('stillNeeded.title')
  const prefilledTitle = byKind ? wording.prefilledTitle : t('completed.title')
  const prefilledSummary = byKind
    ? wording.prefilledSummary(prefilledEntries.length)
    : t('completed.summary')
  const optionalTitle = byKind ? wording.optionalTitle : t('optional.title')

  const requiredSummary = <RequiredSummary requiredFields={requiredFields} byKind={byKind} />
  const optionalSummary = t('optional.summary', { count: optionalFieldTitles.length })
  const optionalPreview = <OptionalFieldsPreview titles={optionalFieldTitles} />

  const requiredFieldsContent = (
    <RequiredFieldsSection
      entries={requiredEntries}
      datasetTemplateInstructions={datasetTemplateInstructions}
      renderFieldFooter={prefilledWithRequired ? renderAccountSourceNote : undefined}
    />
  )
  const prefilledFieldsContent = (
    <RequiredFieldsSection
      entries={prefilledEntries}
      datasetTemplateInstructions={datasetTemplateInstructions}
      renderFieldFooter={renderAccountSourceNote}
    />
  )

  if (options.sections === 'headings') {
    return (
      <div className={styles.layout} data-testid="required-fields-first-layout">
        {requiredEntries.length > 0 && (
          <PlainSection
            id="required-fields"
            title={requiredTitle}
            summary={requiredSummary}
            data-testid="required-fields-section">
            {requiredFieldsContent}
          </PlainSection>
        )}

        {prefilledEntries.length > 0 && (
          <PlainSection
            id="prefilled-fields"
            title={prefilledTitle}
            summary={prefilledSummary}
            foldable={options.prefilled === 'own-section-folded' && !expanded}
            data-testid="prefilled-section">
            {prefilledFieldsContent}
          </PlainSection>
        )}

        {optionalBlocks.length > 0 && (
          <PlainSection
            id="optional-fields"
            title={optionalTitle}
            summary={optionalSummary}
            preview={optionalPreview}
            data-testid="optional-fields-section">
            <MetadataBlocksAccordion
              metadataBlocksInfo={optionalBlocks}
              datasetTemplateInstructions={datasetTemplateInstructions}
              defaultActiveKey=""
            />
          </PlainSection>
        )}
      </div>
    )
  }

  const openKeys = [STILL_NEEDED_KEY]
  if (options.prefilled === 'own-section') openKeys.push(COMPLETED_KEY)

  return (
    <Accordion
      alwaysOpen
      defaultActiveKey={openKeys}
      className={styles.layout}
      data-testid="required-fields-first-layout">
      {requiredEntries.length > 0 && (
        <Accordion.Item
          eventKey={STILL_NEEDED_KEY}
          id="still-needed-fields"
          data-testid="still-needed-section">
          <Accordion.Header>
            <SectionHeading title={requiredTitle} summary={requiredSummary} />
          </Accordion.Header>
          <Accordion.Body>{requiredFieldsContent}</Accordion.Body>
        </Accordion.Item>
      )}

      {prefilledEntries.length > 0 && (
        <Accordion.Item
          eventKey={COMPLETED_KEY}
          id="completed-fields"
          data-testid="completed-section">
          <Accordion.Header>
            <SectionHeading title={prefilledTitle} summary={prefilledSummary} />
          </Accordion.Header>
          <Accordion.Body>{prefilledFieldsContent}</Accordion.Body>
        </Accordion.Item>
      )}

      {optionalBlocks.length > 0 && (
        <Accordion.Item
          eventKey={OPTIONAL_KEY}
          id="optional-fields"
          data-testid="optional-fields-section">
          <Accordion.Header>
            <SectionHeading
              title={optionalTitle}
              summary={optionalSummary}
              preview={optionalPreview}
            />
          </Accordion.Header>
          <Accordion.Body>
            <MetadataBlocksAccordion
              metadataBlocksInfo={optionalBlocks}
              datasetTemplateInstructions={datasetTemplateInstructions}
            />
          </Accordion.Body>
        </Accordion.Item>
      )}
    </Accordion>
  )
}

const RequiredSummary = ({
  requiredFields,
  byKind
}: {
  requiredFields: RequiredFieldEntry[]
  byKind: boolean
}) => {
  const { t } = useTranslation('shared', { keyPrefix: 'datasetMetadataForm.requiredFieldsFirst' })
  const { totalCount, emptyCount, allFilled } = useRequiredFieldsStatus(requiredFields)

  if (byKind) {
    return (
      <>
        {allFilled
          ? t('requiredSummary.allFilled')
          : t('requiredSummary.filledOfTotal', {
              filled: totalCount - emptyCount,
              total: totalCount
            })}
      </>
    )
  }

  return (
    <>{allFilled ? t('stillNeeded.allFilled') : t('stillNeeded.summary', { count: emptyCount })}</>
  )
}

const OptionalFieldsPreview = ({ titles }: { titles: string[] }) => {
  const { t } = useTranslation('shared', {
    keyPrefix: 'datasetMetadataForm.requiredFieldsFirst.optional'
  })
  const shownTitles = titles.slice(0, OPTIONAL_PREVIEW_MAX_TITLES)
  const hiddenCount = titles.length - shownTitles.length

  return (
    <>
      {shownTitles.join(' · ')}
      {hiddenCount > 0 && ` · ${t('more', { count: hiddenCount })}`}
    </>
  )
}
