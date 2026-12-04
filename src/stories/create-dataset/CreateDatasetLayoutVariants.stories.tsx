import type { Meta, StoryObj } from '@storybook/react'
import { CreateDataset } from '../../sections/create-dataset/CreateDataset'
import { CREATE_DATASET_LAYOUTS } from '../../sections/shared/form/DatasetMetadataForm/MetadataForm/RequiredFieldsFirstLayout/layoutOptions'
import { WithLayout } from '../WithLayout'
import { WithI18next } from '../WithI18next'
import { WithLoggedInUser } from '../WithLoggedInUser'
import { DatasetMockRepository } from '../dataset/DatasetMockRepository'
import { TemplateMockRepository } from '../templates/TemplateMockRepository'
import { MetadataBlockInfoMockRepository } from '../shared-mock-repositories/metadata-block-info/MetadataBlockInfoMockRepository'
import { NotImplementedModalProvider } from '../../sections/not-implemented/NotImplementedModalProvider'
import { CollectionMockRepository } from '../collection/CollectionMockRepository'
import { RepositoriesStoryProvider } from '@/stories/WithRepositories'

/**
 * Candidate layouts of the Create Dataset form for pull request #1168, side by side, after the
 * review comments on it and the Simple / Full prototype of #1170. The first story is the layout
 * the pull request proposes today, for comparison; the five numbered ones are the candidates.
 * Every story shows the same collection and the same logged-in account, whose name, affiliation
 * and email prefill the Author and Point of Contact fields. Nothing is remembered between visits.
 */
const meta: Meta<typeof CreateDataset> = {
  title: 'Pages/Create Dataset Form Layout Variants',
  component: CreateDataset,
  decorators: [WithI18next, WithLayout, WithLoggedInUser],
  parameters: {
    chromatic: { delay: 15000, pauseAnimationAtEnd: true }
  }
}
export default meta
type Story = StoryObj<typeof CreateDataset>

const renderWithLayout = (
  layoutOptions: (typeof CREATE_DATASET_LAYOUTS)[keyof typeof CREATE_DATASET_LAYOUTS]
) => (
  <NotImplementedModalProvider>
    <RepositoriesStoryProvider
      collectionRepository={new CollectionMockRepository()}
      datasetRepository={new DatasetMockRepository()}>
      <CreateDataset
        templateRepository={new TemplateMockRepository()}
        metadataBlockInfoRepository={new MetadataBlockInfoMockRepository()}
        collectionId={'collectionId'}
        layoutOptions={layoutOptions}
      />
    </RepositoriesStoryProvider>
  </NotImplementedModalProvider>
)

export const AsInThePullRequest: Story = {
  name: 'Reference: as the pull request proposes today',
  parameters: {
    docs: {
      description: {
        story:
          'Three folding sections: "Still needed" (the empty required fields, grouped by block), "Completed" (the required fields filled in from the account, with a note) and "Optional fields" (folded, one accordion per block inside). The counter beside Save says how many required fields are still empty.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.proposed)
}

export const EssentialsLink: Story = {
  name: '1. Essentials / Everything, "Show N optional fields" link',
  parameters: {
    docs: {
      description: {
        story:
          'A switch at the top right of the form. "Essentials" shows the blocks flat, in topic order, each with its required fields and a "Show 5 optional fields" link that unfolds the rest of the block in place. "Everything" shows every field of every block. Values already typed are kept when switching. The counter shows the progress with a bar and a "Go to the next one" link.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.switchEssentialsEverything)
}

export const EssentialsLinkEverything: Story = {
  name: '1. Essentials / Everything, set to Everything',
  parameters: {
    docs: {
      description: {
        story:
          'The same form as 1 after the switch is set to Everything: every field shown, no fold links. The same for 2, 3 and 4, which differ from 1 only in the Essentials view.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.essentialsEverythingOpen)
}

export const EssentialsNames: Story = {
  name: '2. Essentials / Everything, folded fields listed by name',
  parameters: {
    docs: {
      description: {
        story:
          'As 1, but in the Essentials view the folded fields of each block are listed by name as small "+ Keyword" buttons, so the author sees what is hidden. Each button opens just that field, in its place in the block.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.essentialsNames)
}

export const EssentialsSquiggle: Story = {
  name: '3. Essentials / Everything, squiggly line marker',
  parameters: {
    docs: {
      description: {
        story:
          'As 1, but in the Essentials view the folded fields are marked by a wavy line across the block with "5 optional fields" and a Show link in the middle.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.essentialsSquiggle)
}

export const EssentialsFade: Story = {
  name: '4. Essentials / Everything, fade-out marker',
  parameters: {
    docs: {
      description: {
        story:
          'As 1, but in the Essentials view the first folded field of each block starts to show and fades out, the way long texts do on the dataset page, with a "Show 5 optional fields" link underneath.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.essentialsFade)
}

export const RequiredPrefilledOptional: Story = {
  name: '5. Required, Prefilled (folded) and Optional sections',
  parameters: {
    docs: {
      description: {
        story:
          'The fields grouped by kind instead of by block, under plain headings that do not fold: "Required fields" (the empty ones, in block order), "Prefilled" (the ones filled in from the account, behind a Show link) and "Optional fields" (one folded accordion per block, so nothing folds inside something else). The counter shows the progress with a bar.'
      }
    }
  },
  render: () => renderWithLayout(CREATE_DATASET_LAYOUTS.requiredPrefilledOptional)
}
