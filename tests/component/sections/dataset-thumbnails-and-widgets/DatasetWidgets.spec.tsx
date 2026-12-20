import { ComponentProps } from 'react'
import { DatasetWidgets } from '@/sections/dataset-thumbnails-and-widgets/DatasetWidgets'

const persistentId = 'doi:10.5072/FK2/ABC123'
const backendUrl = 'https://dataverse.example.org/dataverse/'

const mountWidgets = (overrides: Partial<ComponentProps<typeof DatasetWidgets>> = {}) => {
  cy.customMount(
    <DatasetWidgets
      persistentId={persistentId}
      hasPublishedVersion
      backendUrl={backendUrl}
      onDone={cy.stub().as('onDone')}
      {...overrides}
    />
  )
}

describe('DatasetWidgets', () => {
  beforeEach(() => cy.setLanguage('en'))
  afterEach(() => cy.setLanguage('en'))

  it('explains publication without offering embed code for an unpublished dataset', () => {
    mountWidgets({ hasPublishedVersion: false })

    cy.findByRole('heading', { name: 'Publish this dataset to use widgets' }).should('be.visible')
    cy.findByText(/This dataset has not been published/).should('be.visible')
    cy.findByText(/submit it for review if your collection requires approval/).should('be.visible')
    cy.findByRole('textbox').should('not.exist')
    cy.findByRole('button', { name: /Copy.*widget code/ }).should('not.exist')
    cy.findByRole('button', { name: 'Done' }).click()
    cy.get('@onDone').should('have.been.calledOnce')
  })

  it('offers both published widgets, including when a newer draft exists', () => {
    // The parent supplies publication history, not the active version's draft status.
    mountWidgets({ hasPublishedVersion: true })

    cy.findByRole('textbox', { name: 'Dataset citation widget code' })
      .should(($field) => {
        expect($field).to.have.attr('readonly')
        expect($field.is(':disabled')).to.equal(false)
      })
      .invoke('val')
      .should('contain', 'widget=citation&amp;heightPx=150')
    cy.findByRole('textbox', { name: 'Full dataset widget code' })
      .should(($field) => {
        expect($field).to.have.attr('readonly')
        expect($field.is(':disabled')).to.equal(false)
      })
      .invoke('val')
      .should('contain', 'widget=iframe&amp;heightPx=500')
    cy.findByText(/Use only one Dataverse widget per web page/).should('be.visible')
    cy.get('script#dataverse-widget-js').should('not.exist')
  })
  ;[
    { field: 'Dataset citation widget code', button: 'Copy dataset citation widget code' },
    { field: 'Full dataset widget code', button: 'Copy full dataset widget code' }
  ].forEach(({ field, button }) => {
    it(`copies the exact ${field.toLowerCase()}`, () => {
      cy.window().then((win) => {
        cy.stub(win.navigator.clipboard, 'writeText').resolves().as('writeText')
      })
      mountWidgets()

      cy.findByRole('textbox', { name: field })
        .invoke('val')
        .then((code) => {
          cy.findByRole('button', { name: button }).click()
          cy.get('@writeText').should('have.been.calledOnceWithExactly', code)
        })
      cy.findByRole('status').should('have.text', 'Widget code copied to clipboard.')
    })
  })
  ;['Dataset citation widget code', 'Full dataset widget code'].forEach((label) => {
    it(`focuses ${label.toLowerCase()} through its visible label`, () => {
      mountWidgets()
      cy.contains('label', label).click()
      cy.findByRole('textbox', { name: label }).should('have.focus')
    })
  })
  ;['success', 'failure'].forEach((previousResult) => {
    it(`clears previous ${previousResult} feedback while a repeat copy is pending`, () => {
      const pendingWrite = Cypress.Promise.defer<void>()
      cy.window().then((win) => {
        const write = cy.stub(win.navigator.clipboard, 'writeText')
        if (previousResult === 'success') write.onFirstCall().resolves()
        else write.onFirstCall().rejects(new Error('Clipboard permission denied'))
        write.onSecondCall().returns(pendingWrite.promise)
      })
      mountWidgets()
      cy.findByRole('button', { name: 'Copy dataset citation widget code' }).click()
      cy.findByRole(previousResult === 'success' ? 'status' : 'alert').should('be.visible')
      cy.findByRole('button', { name: 'Copy dataset citation widget code' }).click()
      cy.findByText('Widget code copied to clipboard.').should('not.exist')
      cy.findByText(/The widget code could not be copied/).should('not.exist')
      cy.then(() => pendingWrite.resolve(undefined))
      cy.findByRole('status').should('have.text', 'Widget code copied to clipboard.')
    })
  })

  it('does not report success before the clipboard write resolves', () => {
    const pendingWrite = Cypress.Promise.defer<void>()
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').returns(pendingWrite.promise).as('writeText')
    })
    mountWidgets()

    cy.findByRole('button', { name: 'Copy dataset citation widget code' }).click()
    cy.get('@writeText').should('have.been.calledOnce')
    cy.findByText('Widget code copied to clipboard.').should('not.exist')
    cy.then(() => pendingWrite.resolve(undefined))
    cy.findByRole('status').should('have.text', 'Widget code copied to clipboard.')
  })

  it('reports clipboard failure and keeps selectable code and manual-copy guidance', () => {
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').rejects(
        new Error('Clipboard permission denied')
      )
    })
    mountWidgets()

    cy.findByRole('textbox', { name: 'Dataset citation widget code' })
      .invoke('val')
      .then((code) => {
        cy.findByRole('button', { name: 'Copy dataset citation widget code' }).click()
        cy.findByRole('alert').should(
          'have.text',
          'The widget code could not be copied. Select the code above and copy it manually.'
        )
        cy.findByRole('textbox', { name: 'Dataset citation widget code' })
          .should(($field) => {
            expect($field).to.have.value(code)
            expect($field).to.have.attr('readonly')
            expect($field.is(':disabled')).to.equal(false)
          })
          .focus()
          .should('have.focus')
      })
    cy.findByText('Widget code copied to clipboard.').should('not.exist')
    cy.findAllByText('You can also select the code above and copy it manually.').should(
      'have.length',
      2
    )
  })

  it('returns to the dataset when Done is selected', () => {
    mountWidgets()

    cy.findByRole('button', { name: 'Done' }).click()
    cy.get('@onDone').should('have.been.calledOnce')
  })

  it('does not leave while Done is disabled', () => {
    mountWidgets({ disabled: true })

    cy.findByRole('button', { name: 'Done' }).should('be.disabled').click({ force: true })
    cy.get('@onDone').should('not.have.been.called')
  })

  it('shows meaningful Spanish labels and copy feedback', () => {
    cy.setLanguage('es')
    cy.window().then((win) => {
      cy.stub(win.navigator.clipboard, 'writeText').resolves()
    })
    mountWidgets()

    cy.findByRole('textbox', { name: 'Código del widget de cita del conjunto de datos' }).should(
      'be.visible'
    )
    cy.findByRole('textbox', { name: 'Código del widget del conjunto de datos completo' }).should(
      'be.visible'
    )
    cy.findByRole('button', {
      name: 'Copiar código del widget del conjunto de datos completo'
    }).click()
    cy.findByRole('status').should('have.text', 'Código del widget copiado al portapapeles.')
    cy.findByRole('button', { name: 'Listo' }).should('be.visible')
  })

  it('explains publication in Spanish for an unpublished dataset', () => {
    cy.setLanguage('es')
    mountWidgets({ hasPublishedVersion: false })

    cy.findByRole('heading', {
      name: 'Publique este conjunto de datos para utilizar widgets'
    }).should('be.visible')
    cy.findByText(/Este conjunto de datos aún no se ha publicado/).should('be.visible')
    cy.findByRole('textbox').should('not.exist')
  })
})
