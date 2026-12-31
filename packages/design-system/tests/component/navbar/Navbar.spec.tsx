import { Navbar } from '../../../src/lib/components/navbar/Navbar'

const brand = {
  logoImgSrc: '/logo.svg',
  title: 'Brand Title',
  href: '/home'
}

describe('Navbar component', () => {
  it('renders the brand logo and title', () => {
    cy.mount(<Navbar brand={brand} />)

    cy.findByAltText('Brand Logo Image').should('exist')
    cy.findByText('Brand Title').should('exist')
  })

  it('renders the navbar links', () => {
    cy.mount(
      <Navbar brand={brand}>
        <Navbar.Link href="/link-1">Link 1</Navbar.Link>
        <Navbar.Link href="/link-2">Link 2</Navbar.Link>
        <Navbar.Dropdown title="Dropdown" id="dropdown">
          <Navbar.Dropdown.Item href="/sublink-1">Sublink 1</Navbar.Dropdown.Item>
          <Navbar.Dropdown.Item href="/sublink-2">Sublink 2</Navbar.Dropdown.Item>
        </Navbar.Dropdown>
      </Navbar>
    )

    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    cy.findByRole('link', { name: 'Link 1' }).should('exist')
    cy.findByRole('link', { name: 'Link 2' }).should('exist')

    const dropdownElement = cy.findByRole('button', { name: 'Dropdown' })
    dropdownElement.should('exist')
  })

  it('shows the sublinks when the dropdown is clicked', () => {
    cy.mount(
      <Navbar brand={brand}>
        <Navbar.Link href="/link-1">Link 1</Navbar.Link>
        <Navbar.Link href="/link-2">Link 2</Navbar.Link>
        <Navbar.Dropdown title="Dropdown" id="dropdown">
          <Navbar.Dropdown.Item href="/sublink-1">Sublink 1</Navbar.Dropdown.Item>
          <Navbar.Dropdown.Item href="/sublink-2">Sublink 2</Navbar.Dropdown.Item>
        </Navbar.Dropdown>
      </Navbar>
    )
    cy.findByRole('button', { name: 'Toggle navigation' }).click()
    const dropdownElement = cy.findByRole('button', { name: 'Dropdown' })
    dropdownElement.click()

    cy.findByRole('link', { name: 'Sublink 1' }).should('exist')
    cy.findByRole('link', { name: 'Sublink 2' }).should('exist')
  })

  it('supports hiding the brand title and custom logo alt text', () => {
    cy.mount(
      <Navbar
        brand={{
          ...brand,
          logoAlt: 'Custom Institution Logo',
          showTitle: false
        }}
      />
    )

    cy.findByAltText('Custom Institution Logo').should('exist')
    cy.findByText('Brand Title').should('not.exist')
  })

  it('invokes onLogoError when the brand logo fails to load', () => {
    const onLogoError = cy.spy().as('onLogoError')

    cy.mount(
      <Navbar
        brand={{
          ...brand,
          logoImgSrc: '/non-existent-logo.png',
          logoAlt: 'Custom Logo',
          onLogoError
        }}
      />
    )

    cy.findByAltText('Custom Logo').trigger('error')
    cy.get('@onLogoError').should('have.been.calledOnce')
  })
})
