import { render, screen } from '@testing-library/react'
import { AuthCard } from '@/components'
import { AuthLayout } from '@/layouts'

function renderLayout() {
  return render(
    <AuthLayout>
      <AuthCard title="Вхід">Форма входу</AuthCard>
    </AuthLayout>,
  )
}

describe('AuthLayout', () => {
  it('renders the AuthCard inside a centered main area', () => {
    renderLayout()

    const main = screen.getByRole('main')
    expect(main).toHaveClass('items-center', 'justify-center')
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
    expect(main).toContainElement(screen.getByText('Форма входу'))
  })

  it('does not render the header or footer', () => {
    renderLayout()

    expect(screen.queryByRole('banner')).not.toBeInTheDocument()
    expect(screen.queryByRole('contentinfo')).not.toBeInTheDocument()
  })
})
