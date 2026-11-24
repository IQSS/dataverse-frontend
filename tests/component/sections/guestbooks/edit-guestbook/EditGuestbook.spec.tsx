import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { CollectionRepository } from '@/collection/domain/repositories/CollectionRepository'
import { Guestbook } from '@/guestbooks/domain/models/Guestbook'
import { EventType, GuestbookResponseSubset } from '@/guestbooks/domain/models/GuestbookResponse'
import { GuestbookRepository } from '@/guestbooks/domain/repositories/GuestbookRepository'
import { GuestbookDTO } from '@/guestbooks/domain/useCases/DTOs/GuestbookDTO'
import { EditGuestbook } from '@/sections/guestbooks/edit-guestbook/EditGuestbook'
import { CollectionMother } from '@tests/component/collection/domain/models/CollectionMother'
import { WithRepositories } from '@tests/component/WithRepositories'

const guestbook: Guestbook = {
  id: 10,
  name: 'Research Guestbook',
  enabled: true,
  emailRequired: true,
  nameRequired: false,
  institutionRequired: true,
  positionRequired: false,
  customQuestions: [
    {
      id: 55,
      question: 'Preferred format',
      required: true,
      displayOrder: 0,
      type: 'options',
      hidden: false,
      optionValues: [
        { id: 101, value: 'CSV', displayOrder: 0 },
        { id: 102, value: 'JSON', displayOrder: 1 }
      ]
    }
  ],
  createTime: '2026-01-01T00:00:00.000Z',
  dataverseId: 17
}

const updatedGuestbook: GuestbookDTO = {
  name: 'Updated Guestbook',
  enabled: true,
  emailRequired: true,
  nameRequired: false,
  institutionRequired: true,
  positionRequired: false,
  customQuestions: [
    {
      id: 55,
      question: 'Preferred format',
      required: true,
      displayOrder: 0,
      type: 'options',
      hidden: false,
      optionValues: [
        { id: 101, value: 'CSV', displayOrder: 0 },
        { id: 102, value: 'JSON', displayOrder: 1 }
      ]
    }
  ],
  createTime: '2026-01-01T00:00:00.000Z'
}

const responsesWarning =
  'This guestbook has collected responses. Saving changes on affected Dataverse versions can permanently delete the answers to its custom questions, even if you only rename the guestbook.'
const checkResponsesError =
  'Could not check this guestbook’s responses. Changes have not been saved. Please try again.'
const confirmationDialog = () =>
  cy.findByRole('dialog', { name: 'Save changes to a guestbook with responses?' })

const CurrentPath = () => {
  const { pathname } = useLocation()
  return <output aria-label="Current path">{pathname}</output>
}

describe('EditGuestbook', () => {
  const collectionRepository = {} as CollectionRepository
  let guestbookRepository: GuestbookRepository

  beforeEach(() => {
    collectionRepository.getById = cy.stub().resolves(
      CollectionMother.create({
        id: '17',
        name: 'SubCollection'
      })
    )
    guestbookRepository = {
      createGuestbook: cy.stub(),
      editGuestbook: cy.stub().as('editGuestbook').resolves(undefined),
      getGuestbook: cy.stub().as('getGuestbook').resolves(guestbook),
      getGuestbooksByCollectionId: cy.stub(),
      getGuestbookResponsesByGuestbookId: cy
        .stub()
        .as('getGuestbookResponses')
        .resolves({ guestbookResponses: [], totalGuestbookResponseCount: 0 }),
      setGuestbookEnabled: cy.stub(),
      downloadGuestbookResponsesByCollectionId: cy.stub(),
      downloadGuestbookResponsesByGuestbookId: cy.stub(),
      assignDatasetGuestbook: cy.stub(),
      removeDatasetGuestbook: cy.stub()
    }
  })

  const mountComponent = () =>
    cy.customMount(
      <WithRepositories guestbookRepository={guestbookRepository}>
        <CurrentPath />
        <EditGuestbook
          collectionId="17"
          guestbookId={guestbook.id}
          collectionRepository={collectionRepository}
        />
      </WithRepositories>
    )

  const RouteChangingGuestbook = () => {
    const [route, setRoute] = useState({ collectionId: '17', guestbookId: 10 })

    return (
      <>
        <button onClick={() => setRoute({ collectionId: '18', guestbookId: 11 })}>
          Open another guestbook
        </button>
        <EditGuestbook {...route} collectionRepository={collectionRepository} />
      </>
    )
  }

  const mountRouteChangingComponent = () => {
    ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>)
      .withArgs(11)
      .resolves({ ...guestbook, id: 11, name: 'Second Guestbook', dataverseId: 18 })
    ;(collectionRepository.getById as Cypress.Agent<sinon.SinonStub>)
      .withArgs('18')
      .resolves(CollectionMother.create({ id: '18', name: 'Second Collection' }))

    return cy.customMount(
      <WithRepositories guestbookRepository={guestbookRepository}>
        <RouteChangingGuestbook />
      </WithRepositories>
    )
  }

  it('prefills fields correctly', () => {
    mountComponent()

    cy.findByDisplayValue('Research Guestbook').should('exist')
    cy.findByLabelText('Email').should('be.checked')
    cy.findByLabelText('Institution').should('be.checked')
    cy.findByLabelText('Name').should('not.be.checked')
    cy.findByLabelText('Position').should('not.be.checked')
    cy.findByDisplayValue('Preferred format').should('exist')
    cy.findByDisplayValue('CSV').should('exist')
    cy.findByDisplayValue('JSON').should('exist')
    cy.findByLabelText('Required field').should('be.checked')

    cy.get('@getGuestbook').should('have.been.calledOnceWith', guestbook.id)
    cy.get('@getGuestbookResponses').should('have.been.calledOnceWithExactly', 10, 1, 0)
    cy.get('@editGuestbook').should('not.have.been.called')
  })

  it('saves without a confirmation when both response checks return zero', () => {
    mountComponent()

    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 10, updatedGuestbook)
    confirmationDialog().should('not.exist')
    cy.findByText('The guestbook has been updated.').should('exist')
  })

  it('shows a non-dismissible warning for a positive total even when the page is empty', () => {
    ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).resolves({
      ...guestbook,
      responseCount: 0
    })
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).resolves({ guestbookResponses: [], totalGuestbookResponseCount: 5 })

    mountComponent()

    cy.findAllByRole('alert')
      .should('contain.text', responsesWarning)
      .and(
        'contain.text',
        'Confirming in this interface does not preserve or restore these answers.'
      )
    cy.findAllByRole('alert')
      .contains(responsesWarning)
      .closest('[role="alert"]')
      .findByRole('button', { name: /close/i })
      .should('not.exist')
    cy.get('@getGuestbookResponses').should('have.been.calledOnceWithExactly', 10, 1, 0)
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().should('not.exist')
  })

  it('requires confirmation for an actual response even when its reported total is zero', () => {
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).resolves({
      guestbookResponses: [
        {
          id: 1,
          dataset: 'Research Data',
          datasetPid: 'doi:10.5072/FK2/TEST01',
          date: '2026-01-02T00:00:00.000Z',
          type: EventType.DOWNLOAD,
          userName: 'Test Researcher',
          customQuestions: [{ question: 'Preferred format', response: 'CSV' }]
        }
      ],
      totalGuestbookResponseCount: 0
    })

    mountComponent()

    cy.findAllByRole('alert').should('contain.text', responsesWarning)
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    confirmationDialog().should('be.visible')
    cy.get('@editGuestbook').should('not.have.been.called')
  })

  it('preserves the draft on Cancel and saves its question and option IDs only after confirmation', () => {
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).resolves({ guestbookResponses: [], totalGuestbookResponseCount: 1 })

    mountComponent()

    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    confirmationDialog()
      .should('be.visible')
      .and(
        'contain.text',
        'Continuing may permanently delete collected custom-question answers. This cannot be undone.'
      )
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().findByRole('button', { name: 'Cancel' }).click()

    confirmationDialog().should('not.exist')
    cy.findByDisplayValue('Updated Guestbook').should('exist')
    cy.findByDisplayValue('Preferred format').should('exist')
    cy.findByDisplayValue('CSV').should('exist')
    cy.findByDisplayValue('JSON').should('exist')
    cy.get('@editGuestbook').should('not.have.been.called')

    cy.findByRole('button', { name: 'Save Changes' }).click()
    confirmationDialog().findByRole('button', { name: 'Save anyway' }).click()

    cy.get('@getGuestbookResponses').should('have.been.calledThrice')
    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 10, updatedGuestbook)
    cy.findByText('The guestbook has been updated.').should('exist')
  })
  ;['Escape', 'Close'].forEach((dismissal) => {
    it(`preserves the edited name without saving when the confirmation is dismissed with ${dismissal}`, () => {
      ;(
        guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
      ).resolves({ guestbookResponses: [], totalGuestbookResponseCount: 1 })

      mountComponent()

      cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
      cy.findByRole('button', { name: 'Save Changes' }).click()
      confirmationDialog().should('be.visible')

      if (dismissal === 'Escape') {
        cy.get('body').type('{esc}')
      } else {
        confirmationDialog().findByRole('button', { name: 'Close' }).click()
      }

      confirmationDialog().should('not.exist')
      cy.findByDisplayValue('Updated Guestbook').should('exist')
      cy.get('@editGuestbook').should('not.have.been.called')
      cy.findByRole('button', { name: 'Save Changes' }).click()
      confirmationDialog().should('be.visible')
      cy.get('@editGuestbook').should('not.have.been.called')
    })
  })

  it('checks again and requires confirmation for responses collected after the page loaded', () => {
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .resolves({ guestbookResponses: [], totalGuestbookResponseCount: 1 })

    mountComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findAllByRole('alert').should('not.contain.text', responsesWarning)
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    confirmationDialog().should('be.visible')
    cy.findAllByRole('alert').should('contain.text', responsesWarning)
    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.get('@editGuestbook').should('not.have.been.called')
  })

  it('shows an alert and blocks writes when the initial response check and its retry fail', () => {
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).rejects(new Error('response lookup unavailable'))

    mountComponent()

    cy.findAllByRole('alert').should('contain.text', checkResponsesError)
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.findAllByRole('alert').should('contain.text', checkResponsesError)
    cy.findByDisplayValue('Updated Guestbook').should('exist')
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().should('not.exist')
    cy.findByText('The guestbook has been updated.').should('not.exist')
  })

  it('shows an alert and blocks writes when the presave response check fails', () => {
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .rejects(new Error('response lookup unavailable'))

    mountComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.findAllByRole('alert').should('contain.text', checkResponsesError)
    cy.findByDisplayValue('Updated Guestbook').should('exist')
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().should('not.exist')
    cy.findByText('The guestbook has been updated.').should('not.exist')
  })

  it('does not treat an empty response page with a missing total as safe to save', () => {
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .resolves({ guestbookResponses: [] })

    mountComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.findAllByRole('alert').should('contain.text', checkResponsesError)
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().should('not.exist')
  })

  it('disables saving until the initial response check finishes', () => {
    const { promise, resolve: resolveResponses } = Promise.withResolvers<GuestbookResponseSubset>()
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).returns(promise)

    mountComponent()

    cy.findByDisplayValue('Research Guestbook').should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.get('@editGuestbook').should('not.have.been.called')

    cy.then(() => resolveResponses({ guestbookResponses: [], totalGuestbookResponseCount: 0 }))

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.get('@editGuestbook').should('not.have.been.called')
  })

  it('prevents duplicate submissions while the presave response check is pending', () => {
    const { promise, resolve: resolveResponses } = Promise.withResolvers<GuestbookResponseSubset>()
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .returns(promise)

    mountComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.findByDisplayValue('Updated Guestbook').clear().type('Newer draft name')
    cy.get('form').submit()
    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.get('@editGuestbook').should('not.have.been.called')

    cy.then(() => resolveResponses({ guestbookResponses: [], totalGuestbookResponseCount: 0 }))

    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 10, updatedGuestbook)
    cy.findByText('The guestbook has been updated.').should('exist')
  })

  it('prevents duplicate updates while a confirmed save is pending', () => {
    const { promise, resolve: resolveSave } = Promise.withResolvers<void>()
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).resolves({ guestbookResponses: [], totalGuestbookResponseCount: 1 })
    ;(guestbookRepository.editGuestbook as Cypress.Agent<sinon.SinonStub>).returns(promise)

    mountComponent()

    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()
    confirmationDialog().findByRole('button', { name: 'Save anyway' }).click()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.disabled')
    cy.get('form').submit()
    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 10, updatedGuestbook)
    cy.findByText('The guestbook has been updated.').should('not.exist')

    cy.then(() => resolveSave())

    cy.findByText('The guestbook has been updated.').should('exist')
    cy.get('@editGuestbook').should('have.been.calledOnce')
  })

  it('ignores a late initial response result from another collection and guestbook', () => {
    const { promise, resolve: resolvePreviousResponses } =
      Promise.withResolvers<GuestbookResponseSubset>()
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onFirstCall()
      .returns(promise)

    mountRouteChangingComponent()

    cy.get('@getGuestbookResponses').should('have.been.calledOnceWithExactly', 10, 1, 0)
    cy.findByRole('button', { name: 'Open another guestbook' }).click()
    cy.findByDisplayValue('Second Guestbook').should('exist')
    cy.get('@getGuestbookResponses').should('have.been.calledWithExactly', 11, 1, 0)
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')

    cy.then(() =>
      resolvePreviousResponses({ guestbookResponses: [], totalGuestbookResponseCount: 5 })
    )

    cy.findAllByRole('alert').should('not.contain.text', responsesWarning)
    confirmationDialog().should('not.exist')
    cy.findByDisplayValue('Second Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()

    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 11, updatedGuestbook)
  })

  it('does not open a confirmation for a late presave check from the previous route', () => {
    const { promise, resolve: resolvePreviousResponses } =
      Promise.withResolvers<GuestbookResponseSubset>()
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .returns(promise)

    mountRouteChangingComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.findByRole('button', { name: 'Open another guestbook' }).click()
    cy.findByDisplayValue('Second Guestbook').should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')

    cy.then(() =>
      resolvePreviousResponses({ guestbookResponses: [], totalGuestbookResponseCount: 5 })
    )

    confirmationDialog().should('not.exist')
    cy.findAllByRole('alert').should('not.contain.text', responsesWarning)
    cy.findByDisplayValue('Second Guestbook').should('exist')
    cy.get('@editGuestbook').should('not.have.been.called')
  })

  it('does not save a captured draft when a late zero-response check resolves after changing routes', () => {
    const { promise, resolve: resolvePreviousResponses } =
      Promise.withResolvers<GuestbookResponseSubset>()
    ;(guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>)
      .onSecondCall()
      .returns(promise)

    mountRouteChangingComponent()

    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')
    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()
    cy.get('@getGuestbookResponses').should('have.been.calledTwice')
    cy.findByRole('button', { name: 'Open another guestbook' }).click()
    cy.findByDisplayValue('Second Guestbook').should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('be.enabled')

    cy.then(() =>
      resolvePreviousResponses({ guestbookResponses: [], totalGuestbookResponseCount: 0 })
    )

    cy.findByDisplayValue('Second Guestbook').should('exist')
    cy.get('@editGuestbook').should('not.have.been.called')
    confirmationDialog().should('not.exist')
    cy.findByText('The guestbook has been updated.').should('not.exist')
  })

  it('renders when the guestbook response omits custom questions', () => {
    ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).resolves({
      ...guestbook,
      customQuestions: undefined
    })

    mountComponent()

    cy.findByDisplayValue('Research Guestbook').should('exist')
    cy.findByRole('button', { name: 'Save Changes' }).should('exist')
    cy.findByLabelText('Add question').should('exist')
  })

  it('renders collection not found page when the collection cannot be fetched', () => {
    collectionRepository.getById = cy.stub().rejects(new Error('missing collection'))

    mountComponent()

    cy.findByTestId('not-found-page').should('exist')
    cy.findByText(/We can't find the/i).should('exist')
    cy.findByText('Collection').should('exist')
  })

  it('renders not found page when the guestbook cannot be found', () => {
    ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).resolves(undefined)

    mountComponent()

    cy.findByTestId('not-found-page').should('exist')
  })

  it('shows an error alert when getting the guestbook fails', () => {
    ;(guestbookRepository.getGuestbook as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('unexpected')
    )

    mountComponent()

    cy.findByText(/Something went wrong getting the guestbook/i).should('exist')
  })

  it('preserves a failed confirmed save without success or navigation and requires confirmation again', () => {
    ;(
      guestbookRepository.getGuestbookResponsesByGuestbookId as Cypress.Agent<sinon.SinonStub>
    ).resolves({ guestbookResponses: [], totalGuestbookResponseCount: 1 })
    ;(guestbookRepository.editGuestbook as Cypress.Agent<sinon.SinonStub>).rejects(
      new Error('unexpected')
    )

    mountComponent()

    cy.findByDisplayValue('Research Guestbook').clear().type('Updated Guestbook')
    cy.findByRole('button', { name: 'Save Changes' }).click()
    confirmationDialog().findByRole('button', { name: 'Save anyway' }).click()

    cy.findAllByRole('alert').should('contain.text', 'unexpected')
    cy.findByDisplayValue('Updated Guestbook').should('exist')
    cy.findByDisplayValue('Preferred format').should('exist')
    cy.findByDisplayValue('CSV').should('exist')
    cy.findByDisplayValue('JSON').should('exist')
    cy.findByLabelText('Current path').should('have.text', '/')
    cy.findByText('The guestbook has been updated.').should('not.exist')
    cy.get('@editGuestbook').should('have.been.calledOnceWithExactly', 10, updatedGuestbook)

    cy.findByRole('button', { name: 'Save Changes' }).click()

    confirmationDialog().should('be.visible')
    cy.get('@editGuestbook').should('have.been.calledOnce')
  })
})
