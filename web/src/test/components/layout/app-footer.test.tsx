import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppFooter } from '@/components'

const footerProps = {
  logoAriaLabel: 'Come2Kids',
  logoInkText: 'come2',
  logoVioletText: 'kids',
  brandDescription: 'Усі актуальні події для дітей в одному місці.',
  sections: [
    {
      title: 'Платформа',
      links: [
        { label: 'Події', href: '/events' },
        { label: 'Організації', href: '/organizations' },
        { label: 'Питання та відповіді', href: '/faq' },
      ],
    },
    {
      title: 'Організаторам',
      links: [
        { label: 'Створити організацію', href: '/organizations/create' },
        { label: 'Кабінет організації', href: '/organizations/my' },
      ],
    },
    {
      title: 'Акаунт',
      links: [
        { label: 'Увійти', href: '/login' },
        { label: 'Реєстрація', href: '/register' },
        { label: 'Відновити пароль', href: '/forgot-password' },
      ],
    },
  ],
  copyright: '© 2026 Come2Kids. Усі права захищено.',
}

function renderFooter() {
  return render(
    <MemoryRouter>
      <AppFooter {...footerProps} />
    </MemoryRouter>,
  )
}

describe('AppFooter', () => {
  it('renders a contentinfo landmark', () => {
    renderFooter()

    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('renders the logo as a link to the home page', () => {
    renderFooter()

    expect(screen.getByRole('link', { name: 'Come2Kids' })).toHaveAttribute('href', '/')
  })

  it('renders the brand description from props', () => {
    renderFooter()

    expect(screen.getByText(footerProps.brandDescription)).toBeInTheDocument()
  })

  it('renders all section titles', () => {
    renderFooter()

    expect(screen.getByText('Платформа')).toBeInTheDocument()
    expect(screen.getByText('Організаторам')).toBeInTheDocument()
    expect(screen.getByText('Акаунт')).toBeInTheDocument()
  })

  it('renders all links with hrefs from props', () => {
    renderFooter()

    for (const section of footerProps.sections) {
      for (const { label, href } of section.links) {
        expect(screen.getByRole('link', { name: label })).toHaveAttribute('href', href)
      }
    }
  })

  it('renders the copyright from props', () => {
    renderFooter()

    expect(screen.getByText(footerProps.copyright)).toBeInTheDocument()
  })

  it('keeps the footer geometry', () => {
    const { container } = renderFooter()

    const inner = container.querySelector('footer > div')
    expect(inner).toHaveClass('max-w-[1440px]', 'px-[120px]', 'py-16', 'gap-12')
    expect(inner?.firstElementChild).toHaveClass('grid-cols-[350px_20px_repeat(3,1fr)]', 'gap-16')
  })
})
