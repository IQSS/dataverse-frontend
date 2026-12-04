import { Button } from '@iqss/dataverse-design-system'
import styles from './RequiredFieldsFirstLayout.module.scss'

interface FoldToggleProps {
  /** The id of the element the toggle shows and hides */
  controlsId: string
  open: boolean
  showLabel: string
  hideLabel: string
  onToggle: () => void
  'data-testid'?: string
}

/**
 * A small text button that shows or hides a group of fields. The group it controls is a wrapper
 * with the `data-folded-fields` attribute and `data-open` saying whether it is open, so that the
 * form can open it when it needs to reveal a field inside (see revealFormField).
 */
export const FoldToggle = ({
  controlsId,
  open,
  showLabel,
  hideLabel,
  onToggle,
  'data-testid': dataTestId
}: FoldToggleProps) => (
  <Button
    type="button"
    variant="link"
    size="sm"
    className={styles['fold-toggle']}
    aria-expanded={open}
    aria-controls={controlsId}
    onClick={onToggle}
    data-testid={dataTestId}>
    {open ? hideLabel : showLabel}
  </Button>
)
