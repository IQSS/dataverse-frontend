/**
 * The settings of the Create Dataset layout. They exist to show the layouts under discussion in
 * #1168 side by side in Storybook; the default is the layout proposed in the pull request.
 */
export interface CreateDatasetLayoutOptions {
  /** 'status': the required fields come first, out of their blocks. 'topic': block after block, as today. */
  order: 'status' | 'topic'
  /** Where the required fields already filled in from the account or a template go, in status order. */
  prefilled: 'own-section' | 'own-section-folded' | 'with-required'
  /** Whether the top sections fold like an accordion or are plain headings, in status order. */
  sections: 'folding' | 'headings'
  /** Whether the optional fields of each block are folded under a marker, in topic order. */
  optionalInBlocks: 'open' | 'folded'
  /** In topic order, whether the blocks are accordion items or flat groups with a small label. */
  blocks: 'accordion' | 'flat'
  /** How the folded optional fields of a block are marked, in topic order. */
  foldMarker: 'link' | 'squiggle' | 'band' | 'fade' | 'names'
  /** What the counter beside the Save button shows. */
  progress: 'remaining' | 'bar'
  /** How the sections are named: by what is left ("Still needed") or by kind ("Required fields"). */
  labels: 'stillNeeded' | 'required'
  /** Which set of words names the sections and the fold markers. */
  wording: 'optional' | 'details' | 'more'
  /** A switch at the top of the form between the folded view and the view with every field shown, and its words. */
  viewSwitch: 'none' | 'simpleExpanded' | 'requiredAll' | 'essentialsEverything'
  /** Which view the form starts in when it has a switch. */
  initialView: 'simple' | 'expanded'
}

const STATUS_FOLDING: CreateDatasetLayoutOptions = {
  order: 'status',
  prefilled: 'own-section',
  sections: 'folding',
  optionalInBlocks: 'open',
  blocks: 'accordion',
  foldMarker: 'link',
  progress: 'remaining',
  labels: 'stillNeeded',
  wording: 'optional',
  viewSwitch: 'none',
  initialView: 'simple'
}

const STATUS_HEADINGS: CreateDatasetLayoutOptions = {
  ...STATUS_FOLDING,
  sections: 'headings',
  progress: 'bar',
  labels: 'required'
}

const TOPIC: CreateDatasetLayoutOptions = {
  ...STATUS_HEADINGS,
  order: 'topic',
  prefilled: 'with-required'
}

const FLAT_FOLDED: CreateDatasetLayoutOptions = {
  ...TOPIC,
  optionalInBlocks: 'folded',
  blocks: 'flat'
}

export const CREATE_DATASET_LAYOUTS = {
  /** A. The layout proposed in the pull request: Still needed, Completed and Optional fields, all folding. */
  proposed: STATUS_FOLDING,
  /** B. Two plain sections, Required fields and Optional fields; the prefilled fields stay among the required ones with a note. */
  simplified: { ...STATUS_HEADINGS, prefilled: 'with-required' },
  /** C. The blocks in topic order, as today, with the counter and the account notes added. */
  topicOrder: TOPIC,
  /** D. Three plain sections, Required fields, Prefilled (folded) and Optional fields. */
  requiredPrefilledOptional: { ...STATUS_HEADINGS, prefilled: 'own-section-folded' },
  /** E. The blocks in topic order, each showing its required fields and folding its optional ones. */
  topicOrderRequiredFirstInBlocks: { ...TOPIC, optionalInBlocks: 'folded' },
  /** F. Flat blocks (no accordion), required fields first, a "Show N optional fields" link per block. */
  flatLink: FLAT_FOLDED,
  /** G. Flat blocks with a squiggly line marking the folded fields. */
  flatSquiggle: { ...FLAT_FOLDED, foldMarker: 'squiggle' },
  /** H. Flat blocks with a hatched band marking the folded fields. */
  flatBand: { ...FLAT_FOLDED, foldMarker: 'band' },
  /** I. Flat blocks where the folded fields start to show and fade out. */
  flatFade: { ...FLAT_FOLDED, foldMarker: 'fade' },
  /** J. Flat blocks listing the folded fields by name, each a button that opens that field. */
  flatNames: { ...FLAT_FOLDED, foldMarker: 'names' },
  /** K. Like D, with the words "Required to save", "Filled in from your account" and "Everything else". */
  namesDetails: { ...STATUS_HEADINGS, prefilled: 'own-section-folded', wording: 'details' },
  /** L. Like D, with the words "Needed to create the dataset", "Already filled in" and "Details you can add now or later". */
  namesMore: { ...STATUS_HEADINGS, prefilled: 'own-section-folded', wording: 'more' },
  /** M. Like F, with the link "Add more details (N fields)". */
  flatLinkDetails: { ...FLAT_FOLDED, wording: 'details' },
  /** N. Like F, with the link "More fields in this block (N)". */
  flatLinkMore: { ...FLAT_FOLDED, wording: 'more' },
  /** O. Like F, with a "Simple / Expanded" switch at the top of the form. */
  switchSimpleExpanded: { ...FLAT_FOLDED, viewSwitch: 'simpleExpanded' },
  /** O, expanded. The same form after the switch is set to Expanded: every field shown, no fold markers. */
  switchSimpleExpandedOpen: {
    ...FLAT_FOLDED,
    viewSwitch: 'simpleExpanded',
    initialView: 'expanded'
  },
  /** P. Like F, with a "Required only / All fields" switch. */
  switchRequiredAll: { ...FLAT_FOLDED, viewSwitch: 'requiredAll' },
  /** Q. Like F, with an "Essentials / Everything" switch. */
  switchEssentialsEverything: { ...FLAT_FOLDED, viewSwitch: 'essentialsEverything' },
  /** Q + J. The "Essentials / Everything" switch, the folded fields listed by name in the Essentials view. */
  essentialsNames: { ...FLAT_FOLDED, foldMarker: 'names', viewSwitch: 'essentialsEverything' },
  /** Q + G. The "Essentials / Everything" switch, a squiggly line marking the folded fields. */
  essentialsSquiggle: {
    ...FLAT_FOLDED,
    foldMarker: 'squiggle',
    viewSwitch: 'essentialsEverything'
  },
  /** Q + I. The "Essentials / Everything" switch, the folded fields starting to show and fading out. */
  essentialsFade: { ...FLAT_FOLDED, foldMarker: 'fade', viewSwitch: 'essentialsEverything' },
  /** Q, set to Everything. The same form after the switch is set to Everything: every field shown, no fold markers. */
  essentialsEverythingOpen: {
    ...FLAT_FOLDED,
    viewSwitch: 'essentialsEverything',
    initialView: 'expanded'
  }
} as const satisfies Record<string, CreateDatasetLayoutOptions>

export const DEFAULT_CREATE_DATASET_LAYOUT: CreateDatasetLayoutOptions =
  CREATE_DATASET_LAYOUTS.proposed
