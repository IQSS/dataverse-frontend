import { type ReactNode, useState } from 'react'
import { useTranslation } from 'react-i18next'
import cn from 'classnames'
import { Accordion } from '@iqss/dataverse-design-system'
import {
  type MetadataBlockInfo,
  type MetadataField
} from '@/metadata-block-info/domain/models/MetadataBlockInfo'
import { type DatasetTemplateInstruction } from '@/templates/domain/models/Template'
import { MetadataFormField } from '../MetadataBlockFormFields/MetadataFormField'
import { FoldToggle } from './FoldToggle'
import { type CreateDatasetLayoutOptions } from './layoutOptions'
import { type Wording } from './useWording'
import styles from './RequiredFieldsFirstLayout.module.scss'

const CITATION_BLOCK_NAME = 'citation'

interface TopicOrderLayoutProps {
  metadataBlocksInfo: MetadataBlockInfo[]
  /** Whether each block folds its optional fields away, showing only the required ones */
  foldOptionalFields: boolean
  blocks: CreateDatasetLayoutOptions['blocks']
  foldMarker: CreateDatasetLayoutOptions['foldMarker']
  wording: Wording
  renderFieldFooter?: (blockName: string, field: MetadataField) => ReactNode
  datasetTemplateInstructions?: DatasetTemplateInstruction[]
}

/**
 * The Create Dataset form laid out block after block, as the page is today, with a note under the
 * fields filled in from the depositor's account. Each block can also show its required fields first
 * and fold its optional ones away behind a marker. The blocks can be accordion items or flat groups
 * with a small label.
 */
export const TopicOrderLayout = ({
  metadataBlocksInfo,
  foldOptionalFields,
  blocks,
  foldMarker,
  wording,
  renderFieldFooter,
  datasetTemplateInstructions
}: TopicOrderLayoutProps) => {
  const renderBlock = (metadataBlock: MetadataBlockInfo) => (
    <TopicOrderBlock
      metadataBlock={metadataBlock}
      foldOptionalFields={foldOptionalFields}
      foldMarker={foldMarker}
      wording={wording}
      renderFieldFooter={renderFieldFooter}
      datasetTemplateInstructions={datasetTemplateInstructions}
    />
  )

  if (blocks === 'flat') {
    // The Citation block needs no label: it is the one every dataset has. The others get a small one.
    const labelBlocks = metadataBlocksInfo.length > 1

    return (
      <div className={styles.layout} data-testid="topic-order-layout">
        {metadataBlocksInfo.map((metadataBlock) => (
          <section
            key={metadataBlock.id}
            id={`metadata-block-item-${metadataBlock.name}`}
            className={styles['flat-block']}
            aria-label={metadataBlock.displayName}
            data-testid={`flat-block-${metadataBlock.name}`}>
            {labelBlocks && metadataBlock.name !== CITATION_BLOCK_NAME && (
              <h3 className={styles['flat-block-heading']}>{metadataBlock.displayName}</h3>
            )}
            {renderBlock(metadataBlock)}
          </section>
        ))}
      </div>
    )
  }

  // With the optional fields folded every block is short, so all of them can start open
  const defaultActiveKey = foldOptionalFields
    ? metadataBlocksInfo.map((_, index) => index.toString())
    : '0'

  return (
    <Accordion
      defaultActiveKey={defaultActiveKey}
      alwaysOpen={foldOptionalFields}
      className={styles.layout}
      data-testid="topic-order-layout">
      {metadataBlocksInfo.map((metadataBlock, index) => (
        <Accordion.Item
          eventKey={index.toString()}
          id={`metadata-block-item-${metadataBlock.name}`}
          key={metadataBlock.id}>
          <Accordion.Header>{metadataBlock.displayName}</Accordion.Header>
          <Accordion.Body>{renderBlock(metadataBlock)}</Accordion.Body>
        </Accordion.Item>
      ))}
    </Accordion>
  )
}

interface TopicOrderBlockProps {
  metadataBlock: MetadataBlockInfo
  foldOptionalFields: boolean
  foldMarker: CreateDatasetLayoutOptions['foldMarker']
  wording: Wording
  renderFieldFooter?: (blockName: string, field: MetadataField) => ReactNode
  datasetTemplateInstructions?: DatasetTemplateInstruction[]
}

const TopicOrderBlock = ({
  metadataBlock,
  foldOptionalFields,
  foldMarker,
  wording,
  renderFieldFooter,
  datasetTemplateInstructions
}: TopicOrderBlockProps) => {
  const { t } = useTranslation('shared', {
    keyPrefix: 'datasetMetadataForm.requiredFieldsFirst.folded'
  })
  const [optionalOpen, setOptionalOpen] = useState(false)
  const [openedFieldNames, setOpenedFieldNames] = useState<string[]>([])

  const fields = Object.values(metadataBlock.metadataFields)
  const requiredFields = fields.filter((field) => field.isRequired)
  const optionalFields = fields.filter((field) => !field.isRequired)
  const optionalFieldsId = `optional-fields-${metadataBlock.name}`
  const markerTestId = `fold-marker-${metadataBlock.name}`

  const renderField = (field: MetadataField) => (
    <div
      key={field.name}
      className={styles['field-container']}
      data-field-name={`${metadataBlock.name}.${field.name}`}>
      <MetadataFormField
        metadataFieldInfo={field}
        metadataBlockName={metadataBlock.name}
        datasetTemplateInstructions={datasetTemplateInstructions}
      />
      {renderFieldFooter?.(metadataBlock.name, field)}
    </div>
  )

  if (!foldOptionalFields) return <>{fields.map(renderField)}</>
  if (optionalFields.length === 0) return <>{requiredFields.map(renderField)}</>

  const toggleOptional = () => setOptionalOpen((current) => !current)
  const optionalFieldTitles = optionalFields.map((field) => field.title).join(', ')

  // The hidden fields are listed by name, each a button that opens just that field
  if (foldMarker === 'names') {
    const closedFields = optionalFields.filter((field) => !openedFieldNames.includes(field.name))
    const fieldId = (field: MetadataField) => `${optionalFieldsId}-${field.name}`

    return (
      <>
        {requiredFields.map(renderField)}
        {closedFields.length > 0 && (
          <div className={styles['names-marker']} data-testid={markerTestId}>
            <span>{wording.namesLabel}</span>
            {closedFields.map((field) => (
              <button
                key={field.name}
                type="button"
                className={styles.chip}
                aria-expanded={false}
                aria-controls={fieldId(field)}
                onClick={() => setOpenedFieldNames((current) => [...current, field.name])}
                data-testid={`optional-field-chip-${field.name}`}>
                {field.title}
              </button>
            ))}
          </div>
        )}
        {optionalFields.map((field) => {
          const open = openedFieldNames.includes(field.name)
          return (
            <div
              key={field.name}
              id={fieldId(field)}
              hidden={!open}
              data-folded-fields=""
              data-open={open}>
              {renderField(field)}
            </div>
          )
        })}
      </>
    )
  }

  // The hidden fields start to show and fade out, as long texts do on the dataset page
  if (foldMarker === 'fade') {
    return (
      <>
        {requiredFields.map(renderField)}
        <div
          id={optionalFieldsId}
          className={cn(styles['fade-fold'], !optionalOpen && styles['fade-fold-closed'])}
          data-folded-fields=""
          data-open={optionalOpen}
          data-testid={markerTestId}>
          {optionalFields.map(renderField)}
        </div>
        <div className={styles['fade-toggle']}>
          <FoldToggle
            controlsId={optionalFieldsId}
            open={optionalOpen}
            showLabel={wording.showFold(optionalFields.length)}
            hideLabel={wording.hideFold}
            onToggle={toggleOptional}
            data-testid={`optional-fields-toggle-${metadataBlock.name}`}
          />
        </div>
      </>
    )
  }

  const toggle = (showLabel: string, hideLabel: string) => (
    <FoldToggle
      controlsId={optionalFieldsId}
      open={optionalOpen}
      showLabel={showLabel}
      hideLabel={hideLabel}
      onToggle={toggleOptional}
      data-testid={`optional-fields-toggle-${metadataBlock.name}`}
    />
  )

  return (
    <>
      {requiredFields.map(renderField)}

      {foldMarker === 'squiggle' && (
        <div className={styles['squiggle-marker']} data-testid={markerTestId}>
          <WavyLine />
          <span>{wording.foldedCount(optionalFields.length)}</span>
          {toggle(t('show'), t('hide'))}
          <WavyLine />
        </div>
      )}

      {foldMarker === 'band' && (
        <div className={styles['band-marker']} data-testid={markerTestId}>
          <span>
            {wording.foldedCount(optionalFields.length)}: {optionalFieldTitles}
          </span>
          {toggle(t('show'), t('hide'))}
        </div>
      )}

      {foldMarker === 'link' && (
        <div className={styles['in-block-toggle']} data-testid={markerTestId}>
          {toggle(wording.showFold(optionalFields.length), wording.hideFold)}
        </div>
      )}

      <div
        id={optionalFieldsId}
        hidden={!optionalOpen}
        data-folded-fields=""
        data-open={optionalOpen}>
        {optionalFields.map(renderField)}
      </div>
    </>
  )
}

const WAVE_COUNT = 40
const WAVE_WIDTH = 10
const WAVY_PATH = `M0 6 Q${WAVE_WIDTH / 2} 0 ${WAVE_WIDTH} 6 ${Array.from(
  { length: WAVE_COUNT - 1 },
  (_, index) => `T${(index + 2) * WAVE_WIDTH} 6`
).join(' ')}`

const WavyLine = () => (
  <svg
    className={styles['squiggle-line']}
    viewBox={`0 0 ${WAVE_COUNT * WAVE_WIDTH} 12`}
    preserveAspectRatio="none"
    aria-hidden="true"
    focusable="false">
    <path d={WAVY_PATH} fill="none" stroke="currentColor" strokeWidth="1.5" />
  </svg>
)
