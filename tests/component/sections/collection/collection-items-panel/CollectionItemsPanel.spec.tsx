import { ComponentProps } from 'react'
import { useLocation } from 'react-router-dom'
import { CollectionItemsPanel as BaseCollectionItemsPanel } from '@/sections/collection/collection-items-panel/CollectionItemsPanel'
import { CollectionItemSubset } from '@/collection/domain/models/CollectionItemSubset'
import { CollectionItemsPaginationInfo } from '@/collection/domain/models/CollectionItemsPaginationInfo'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { CollectionItemsMother } from '@tests/component/collection/domain/models/CollectionItemsMother'
import { CollectionItemType } from '@/collection/domain/models/CollectionItemType'
import { WithRepositories } from '@tests/component/WithRepositories'
import {
  CollectionSearchCriteria,
  FilterQuery,
  OrderType,
  SortType
} from '@/collection/domain/models/CollectionSearchCriteria'

const ROOT_COLLECTION_ALIAS = 'root'
const collectionRepository: CollectionRepository = {} as CollectionRepository

const totalItemCount = 200
const items = CollectionItemsMother.createItems({
  numberOfCollections: 4,
  numberOfDatasets: 3,
  numberOfFiles: 3
})

const facets = CollectionItemsMother.createItemsFacets()

const itemsWithCount: CollectionItemSubset = {
  items,
  facets,
  totalItemCount,
  countPerObjectType: {
    collections: 20,
    datasets: 40,
    files: 140
  }
}

const emptyItemsWithCount: CollectionItemSubset = {
  items: [],
  facets: [],
  totalItemCount: 0,
  countPerObjectType: {
    collections: 0,
    datasets: 0,
    files: 0
  }
}

function CollectionItemsPanel({
  collectionRepository,
  ...props
}: ComponentProps<typeof BaseCollectionItemsPanel> & {
  collectionRepository: CollectionRepository
}) {
  return (
    <WithRepositories collectionRepository={collectionRepository}>
      <BaseCollectionItemsPanel {...props} />
    </WithRepositories>
  )
}

function LocationSearchProbe() {
  const location = useLocation()

  return <span data-testid="location-search">{location.search}</span>
}

type GetItemsStub = sinon.SinonStub<
  [
    collectionId: string,
    paginationInfo: CollectionItemsPaginationInfo,
    searchCriteria?: CollectionSearchCriteria,
    searchService?: string,
    showTypeCounts?: boolean
  ],
  Promise<CollectionItemSubset>
>

describe('CollectionItemsPanel', () => {
  let getItems: GetItemsStub

  beforeEach(() => {
    cy.viewport(1280, 720)

    getItems = cy.stub().resolves(itemsWithCount) as GetItemsStub
    collectionRepository.getItems = getItems
  })

  it('renders skeleton while loading', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByTestId('collection-items-list-infinite-scroll-skeleton').should('exist')
  })

  describe('NoItemsMessage', () => {
    it('renders correct no items message when there are no collection, dataset or files', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [
              CollectionItemType.COLLECTION,
              CollectionItemType.DATASET,
              CollectionItemType.FILE
            ],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no collections, datasets or files./).should(
        'exist'
      )
    })

    it('renders correct no items message when there are no collections', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.COLLECTION],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no collections./).should('exist')
    })

    it('renders correct no items message when there are no datasets', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.DATASET],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no datasets./).should('exist')
    })

    it('renders correct no items message when there are no files', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.FILE],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no files./).should('exist')
    })

    it('renders correct no items message when there are no collections and datasets', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.COLLECTION, CollectionItemType.DATASET],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no collections or datasets./).should('exist')
    })

    it('renders correct no items message when there are no collections and files', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.COLLECTION, CollectionItemType.FILE],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no collections or files./).should('exist')
    })

    it('renders correct no items message when there are no datasets and files', () => {
      collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.DATASET, CollectionItemType.FILE],
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByText(/This collection currently has no datasets or files./).should('exist')
    })
  })

  it('renders the no search results message when there are no items matching the search query', () => {
    collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: 'some search',
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByText(/There are no collections, datasets, or files that match your search./).should(
      'exist'
    )
  })

  it('renders the no search results message when there are no items matching the facet filters', () => {
    collectionRepository.getItems = cy.stub().resolves(emptyItemsWithCount)

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: 'some search',
          typesQuery: undefined,
          filtersQuery: ['some:filter']
        }}
        addDataSlot={null}
      />
    )

    cy.findByText(/There are no collections, datasets, or files that match your search./).should(
      'exist'
    )
  })

  it('renders error message when there is an error', () => {
    collectionRepository.getItems = cy.stub().rejects(new Error('some error'))

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByText('Error').should('exist')
  })

  it('renders the 10 first items', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByText('10 of 200 results displayed').should('exist')

    cy.findByTestId('items-list').should('exist').children().should('have.length', 10)
  })

  it('renders the first 10 items with more to load, showing the bottom loading skeleton', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByTestId('items-list').should('exist').children().should('have.length', 10)
    cy.findByTestId('collection-items-list-infinite-scroll-skeleton').should('exist')
  })

  it('renders 10 first items and then loads more items when scrolling to the bottom', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByTestId('items-list').should('exist').children().should('have.length', 10)
    cy.findByTestId('collection-items-list-infinite-scroll-skeleton').should('exist')

    cy.findByTestId('items-list-scrollable-container').scrollTo('bottom')

    cy.findByTestId('items-list').should('exist').children().should('have.length', 20)
    cy.findByTestId('collection-items-list-infinite-scroll-skeleton').should('exist')
  })

  it('keeps repeated infinite scrolling within the items list page boundary', () => {
    cy.customMount(
      <>
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
        <footer data-testid="collection-page-footer" style={{ height: 160 }}>
          Footer
        </footer>
      </>
    )

    let initialPageScrollHeight = 0
    let initialListScrollHeight = 0

    cy.findByTestId('items-list').should('exist').children().should('have.length', 10)

    cy.document().then((document) => {
      initialPageScrollHeight = document.documentElement.scrollHeight
      expect(initialPageScrollHeight).to.be.closeTo(document.body.scrollHeight, 1)
    })

    cy.findByTestId('items-list-scrollable-container').then(($itemsList) => {
      initialListScrollHeight = $itemsList[0].scrollHeight
    })

    for (const expectedItemCount of [20, 30, 40, 50, 60]) {
      cy.findByTestId('items-list-scrollable-container').scrollTo('bottom')
      cy.findByTestId('items-list').children().should('have.length', expectedItemCount)
    }

    cy.findByTestId('items-list-scrollable-container').then(($itemsList) => {
      const itemsList = $itemsList[0]
      const stickyHeader = itemsList.querySelector(':scope > header')

      expect(itemsList.scrollHeight).to.be.greaterThan(initialListScrollHeight)
      expect(stickyHeader).not.to.equal(null)
      expect(getComputedStyle(stickyHeader as HTMLElement).position).to.equal('sticky')
      expect((stickyHeader as HTMLElement).getBoundingClientRect().top).to.be.closeTo(
        itemsList.getBoundingClientRect().top,
        1
      )
    })

    cy.findByRole('button', { name: /Sort/ }).should('be.visible')

    cy.findByTestId('collection-page-footer').then(($footer) => {
      const pageWindow = $footer[0].ownerDocument.defaultView
      const footerBottom = Math.ceil(
        $footer[0].getBoundingClientRect().bottom + (pageWindow?.scrollY ?? 0)
      )

      cy.document().then((document) => {
        expect(document.documentElement.scrollHeight).to.be.closeTo(initialPageScrollHeight, 1)
        expect(document.documentElement.scrollHeight).to.be.closeTo(document.body.scrollHeight, 1)
        expect(document.documentElement.scrollHeight).to.be.closeTo(footerBottom, 1)
      })
    })
  })

  it('resets the items list scroll position after search, sort and filter changes', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    const moveItemsListAwayFromTop = () => {
      cy.findByTestId('items-list-scrollable-container').then(($itemsList) => {
        const itemsList = $itemsList[0]
        const scrollTop = Math.min(100, itemsList.scrollHeight - itemsList.clientHeight)

        expect(scrollTop).to.be.greaterThan(0)
        itemsList.scrollTop = scrollTop
        expect(itemsList.scrollTop).to.be.closeTo(scrollTop, 1)
      })
    }

    const expectItemsListAtTop = () => {
      cy.findByTestId('items-list-scrollable-container').should(($itemsList) => {
        expect($itemsList[0].scrollTop).to.be.closeTo(0, 1)
      })
    }

    cy.findByTestId('items-list').should('exist').children().should('have.length', 10)

    moveItemsListAwayFromTop()
    cy.findByPlaceholderText('Search this collection...').type('test search{enter}')
    expectItemsListAtTop()

    moveItemsListAwayFromTop()
    cy.findByRole('button', { name: /Sort/ }).click()
    cy.findByRole('button', { name: /Name \(A-Z\)/ }).click()
    expectItemsListAtTop()

    moveItemsListAwayFromTop()
    cy.findByRole('checkbox', { name: /Files/ }).click()
    expectItemsListAtTop()
  })

  it('renders 4 items with no more to load, correct results in header, and no bottom skeleton loader', () => {
    const first4Elements = items.slice(0, 4)
    const first4ElementsWithCount: CollectionItemSubset = {
      items: first4Elements,
      facets,
      totalItemCount: 4
    }
    collectionRepository.getItems = cy.stub().resolves(first4ElementsWithCount)

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByText('4 results').should('exist')
    cy.findByTestId('items-list').should('exist').children().should('have.length', 4)
    cy.findByTestId('collection-items-list-infinite-scroll-skeleton').should('not.exist')
  })

  it('sets Collections and Datasets as default selected when no types query param is passed', () => {
    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByRole('checkbox', { name: /Collections/ }).should('be.checked')
    cy.findByRole('checkbox', { name: /Datasets/ }).should('be.checked')
    cy.findByRole('checkbox', { name: /Files/ }).should('not.be.checked')
  })

  /*
    The things that happened inside the handleSearchSubmit and the handleItemsTypeChange function is not currently possible to test, will be tested in e2e tests
    Adding this so it goes through the test coverage
  */
  describe('Functions called on search submit, filter and popstate event type changes', () => {
    it('submits the search correctly with a value and without a value', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByPlaceholderText('Search this collection...').type('Some search')
      cy.findByRole('button', { name: /Search submit/ }).click()

      cy.findByPlaceholderText('Search this collection...').clear()
      cy.findByRole('button', { name: /Search submit/ }).click()
    })

    it('clears existing sort, order and facet query params when submitting a new search', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: [CollectionItemType.COLLECTION, CollectionItemType.DATASET],
            filtersQuery: ['dvCategory:Department'],
            sortQuery: SortType.DATE,
            orderQuery: OrderType.ASC
          }}
          addDataSlot={<LocationSearchProbe />}
        />,
        ['/?sort=date&order=asc&fqs=dvCategory%3ADepartment']
      )

      cy.findByPlaceholderText('Search this collection...').type('Some search')
      cy.findByRole('button', { name: /Search submit/ }).click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.get('q')).to.equal('Some search')
        expect(params.get('types')).to.equal('collection,dataset,file')
        expect(params.get('sort')).to.equal(null)
        expect(params.get('order')).to.equal(null)
        expect(params.get('fqs')).to.equal(null)
      })

      cy.wrap(null).should(() => {
        expect(getItems).to.have.been.calledTwice

        const searchCriteria = getItems.getCall(1).args[2] as CollectionSearchCriteria
        expect(searchCriteria.searchText).to.equal('Some search')
        expect(searchCriteria.itemTypes).to.deep.equal([
          CollectionItemType.COLLECTION,
          CollectionItemType.DATASET,
          CollectionItemType.FILE
        ])
        expect(searchCriteria.sort).to.equal(SortType.SCORE)
        expect(searchCriteria.order).to.equal(OrderType.DESC)
        expect(searchCriteria.filterQueries).to.equal(undefined)
      })
    })

    it('changes the types correctly without an existing search value', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('checkbox', { name: /Collections/ }).uncheck()
      cy.findByRole('checkbox', { name: /Datasets/ }).uncheck()
      cy.findByRole('checkbox', { name: /Files/ }).check()

      cy.findByRole('checkbox', { name: /Collections/ }).check()
      cy.findByRole('checkbox', { name: /Datasets/ }).check()
      cy.findByRole('checkbox', { name: /Files/ }).uncheck()
    })

    it('changes the types correctly with a search value', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: 'something',
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('checkbox', { name: /Collections/ }).uncheck()
      cy.findByRole('checkbox', { name: /Datasets/ }).uncheck()
      cy.findByRole('checkbox', { name: /Files/ }).check()

      cy.findByRole('checkbox', { name: /Collections/ }).check()
      cy.findByRole('checkbox', { name: /Datasets/ }).check()
      cy.findByRole('checkbox', { name: /Files/ }).uncheck()
    })

    it('show selected filters on top of items list', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: ['dvCategory:Department', 'authorName_ss:Admin, Dataverse']
          }}
          addDataSlot={null}
        />
      )

      cy.findAllByRole('button', { name: /Department/ })
        .should('exist')
        .should('have.length', 2)

      cy.findAllByRole('button', { name: /Department/ })
        .first()
        .click()

      cy.findAllByRole('button', { name: /Admin, Dataverse/ })
        .should('exist')
        .should('have.length', 2)

      cy.findAllByRole('button', { name: /Admin, Dataverse/ })
        .first()
        .click()
    })

    it('adds a facet filter to the URL', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={<LocationSearchProbe />}
        />
      )

      cy.findByRole('button', { name: /Add Department facet filter/ }).click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.get('fqs')).to.equal('dvCategory:Department')
      })
    })

    it('removes the last selected facet from the URL', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: ['dvCategory:Department']
          }}
          addDataSlot={<LocationSearchProbe />}
        />,
        ['/collections/root?fqs=dvCategory%3ADepartment']
      )

      cy.findAllByRole('button', { name: /Remove Department facet filter/ })
        .first()
        .click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.has('fqs')).to.be.false
      })
    })

    it('ignores invalid filter queries when building advanced search links', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: ['invalid-filter-query' as FilterQuery, 'dvCategory:Department']
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('link', { name: 'Advanced Search' })
        .should('have.attr', 'href')
        .and('include', '/collections/root/search?fqs=dvCategory%3ADepartment')
        .and('not.include', 'invalid-filter-query')
    })

    it('removes invalid selected facets without keeping empty filter query params', () => {
      cy.customMount(
        <>
          <CollectionItemsPanel
            collectionId={ROOT_COLLECTION_ALIAS}
            collectionRepository={collectionRepository}
            collectionQueryParams={{
              pageQuery: 1,
              searchQuery: undefined,
              typesQuery: undefined,
              filtersQuery: ['invalid-filter-query' as FilterQuery]
            }}
            addDataSlot={null}
          />
          <LocationSearchProbe />
        </>
      )

      cy.findByRole('button', { name: /Remove Unknown facet filter/ }).click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.has('fqs')).to.be.false
      })
    })

    it('adds a facet filter from the filter panel when there are no current filter queries', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={<LocationSearchProbe />}
        />
      )

      cy.findByRole('button', { name: 'Add Department facet filter' }).click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.get('fqs')).to.equal('dvCategory:Department')
      })

      cy.wrap(null).should(() => {
        expect(getItems).to.have.been.calledTwice

        const searchCriteria = getItems.getCall(1).args[2] as CollectionSearchCriteria
        expect(searchCriteria.filterQueries).to.deep.equal(['dvCategory:Department'])
      })
    })

    it('removes a selected facet filter through SelectedFacets', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: ['dvCategory:Department', 'authorName_ss:Admin, Dataverse']
          }}
          addDataSlot={<LocationSearchProbe />}
        />,
        ['/?fqs=dvCategory%3ADepartment,authorName_ss%3AAdmin%252C%2520Dataverse']
      )

      cy.findAllByRole('button', { name: 'Remove Department facet filter' }).first().click()

      cy.findByTestId('location-search').should(($locationSearch) => {
        const params = new URLSearchParams($locationSearch.text().replace(/^\?/, ''))

        expect(params.get('fqs')).to.equal('authorName_ss:Admin%2C%20Dataverse')
      })

      cy.wrap(null).should(() => {
        expect(getItems).to.have.been.calledTwice

        const searchCriteria = getItems.getCall(1).args[2] as CollectionSearchCriteria
        expect(searchCriteria.filterQueries).to.deep.equal(['authorName_ss:Admin, Dataverse'])
      })
    })

    it('it calls the loadItemsOnBackAndForwardNavigation on pop state event when navigating back and forward', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.window().then((window) => {
        const popStateEvent = new window.PopStateEvent('popstate', {
          state: { yourData: 'example' }
        })

        window.dispatchEvent(popStateEvent)
      })
    })
  })

  describe('Sorting', () => {
    // These cases about sorting are not possible to test the change in here as they react to the url change
    // They are properly tested in the e2e tests and in another unit test.
    // This will just click the different sort buttons to go through the code
    it('clicks the sort by name A-Z button', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('button', { name: /Sort/ }).click()
      cy.findByRole('button', { name: /Name \(A-Z\)/ }).click()
    })

    it('clicks the sort by name Z-A button', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('button', { name: /Sort/ }).click()
      cy.findByRole('button', { name: /Name \(Z-A\)/ }).click()
    })

    it('clicks the sort by newest button', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('button', { name: /Sort/ }).click()
      cy.findByRole('button', { name: /Newest/ }).click()
    })

    it('clicks the sort by oldest button', () => {
      cy.customMount(
        <CollectionItemsPanel
          collectionId={ROOT_COLLECTION_ALIAS}
          collectionRepository={collectionRepository}
          collectionQueryParams={{
            pageQuery: 1,
            searchQuery: undefined,
            typesQuery: undefined,
            filtersQuery: undefined
          }}
          addDataSlot={null}
        />
      )

      cy.findByRole('button', { name: /Sort/ }).click()
      cy.findByRole('button', { name: /Oldest/ }).click()
    })
  })

  it('uses search_service from sessionStorage on first load and clears it when no next page', () => {
    cy.window().then((win) => win.sessionStorage.setItem('search_service', 'ExternalSearch'))

    const first4Elements = items.slice(0, 4)
    const onePageOnly: CollectionItemSubset = {
      items: first4Elements,
      facets,
      totalItemCount: first4Elements.length
    }

    collectionRepository.getItems = cy.stub().as('getItems').resolves(onePageOnly)

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    // Assert: repository was called with the search service from sessionStorage
    cy.get('@getItems').should((spy) => {
      const getItemsSpy = spy as unknown as Cypress.Agent<sinon.SinonSpy>
      const getItemsSearchServiceArg = getItemsSpy.getCall(0).args[3] as string

      expect(getItemsSearchServiceArg).to.be.eq('ExternalSearch')
    })

    // And the key was cleared since there is no next page
    cy.window().then((win) => {
      expect(win.sessionStorage.getItem('search_service')).to.be.null
    })
  })

  it('displays counts on first page, retains them while scrolling, and updates them on search or filter change', () => {
    const nextPageItemsWithoutCounts: CollectionItemSubset = {
      items,
      facets,
      totalItemCount
    }

    const updatedItemsWithCount: CollectionItemSubset = {
      items: items.slice(0, 3),
      facets,
      totalItemCount: 3,
      countPerObjectType: {
        collections: 1,
        datasets: 2,
        files: 0
      }
    }

    getItems.onCall(0).resolves(itemsWithCount)
    getItems.onCall(1).resolves(nextPageItemsWithoutCounts)
    getItems.onCall(2).resolves(updatedItemsWithCount)

    cy.customMount(
      <CollectionItemsPanel
        collectionId={ROOT_COLLECTION_ALIAS}
        collectionRepository={collectionRepository}
        collectionQueryParams={{
          pageQuery: 1,
          searchQuery: undefined,
          typesQuery: undefined,
          filtersQuery: undefined
        }}
        addDataSlot={null}
      />
    )

    cy.findByRole('checkbox', { name: /Collections \(20\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Datasets \(40\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Files \(140\)$/ }).should('exist')

    cy.wrap(getItems).should((stub) => {
      const getItemsSpy = stub as unknown as Cypress.Agent<sinon.SinonSpy>
      expect(getItemsSpy.getCall(0).args[4]).to.equal(true)
    })

    // Scrolling to load next page should not request type counts and should retain existing counts
    cy.findByTestId('items-list-scrollable-container').scrollTo('bottom')
    cy.findByTestId('items-list').children().should('have.length', 20)

    cy.wrap(getItems).should((stub) => {
      const getItemsSpy = stub as unknown as Cypress.Agent<sinon.SinonSpy>
      expect(getItemsSpy.getCall(1).args[4]).to.equal(false)
    })
    cy.findByRole('checkbox', { name: /Collections \(20\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Datasets \(40\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Files \(140\)$/ }).should('exist')

    // Submitting a search resets to page 1 and requests updated type counts
    cy.findByPlaceholderText('Search this collection...').type('darwin{enter}')

    cy.findByRole('checkbox', { name: /Collections \(1\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Datasets \(2\)$/ }).should('exist')
    cy.findByRole('checkbox', { name: /Files \(0\)$/ }).should('exist')

    cy.wrap(getItems).should((stub) => {
      const getItemsSpy = stub as unknown as Cypress.Agent<sinon.SinonSpy>
      expect(getItemsSpy.getCall(2).args[4]).to.equal(true)
    })
  })
})
