import { Navbar as NavbarBS } from 'react-bootstrap'
import { Nav } from 'react-bootstrap'
import { NavbarDropdown } from './navbar-dropdown/NavbarDropdown'
import { Container } from '../grid/Container'
import { PropsWithChildren } from 'react'
import { NavbarLink } from './NavbarLink'
import styles from './Navbar.module.scss'

interface Brand {
  title: string
  href: string
  logoImgSrc: string
  logoAlt?: string
  showTitle?: boolean
  onLogoError?: () => void
}

export interface NavbarProps {
  brand: Brand
  className?: string
}

function Navbar({ brand, className, children }: PropsWithChildren<NavbarProps>) {
  const showTitle = brand.showTitle ?? true

  return (
    <NavbarBS collapseOnSelect bg="light" expand="lg" sticky="top" className={className}>
      <Container>
        <NavbarBS.Brand href={brand.href}>
          <img
            src={brand.logoImgSrc}
            alt={brand.logoAlt ?? (showTitle ? 'Brand Logo Image' : brand.title)}
            className={showTitle ? styles.logo : styles['logo-full']}
            onError={brand.onLogoError}
          />
          {showTitle && brand.title}
        </NavbarBS.Brand>
        <NavbarBS.Toggle aria-controls="responsive-navbar-nav" />
        <NavbarBS.Collapse id="responsive-navbar-nav">
          <Nav>{children}</Nav>
        </NavbarBS.Collapse>
      </Container>
    </NavbarBS>
  )
}

Navbar.Link = NavbarLink
Navbar.Dropdown = NavbarDropdown

export { Navbar }
