import { fireEvent, render, screen } from '@testing-library/react'
import { LocaleTabs } from '@/components'

describe('LocaleTabs', () => {
  it('renders uk and en tabs and switches locale on click', () => {
    const handleChange = jest.fn()
    render(<LocaleTabs value="uk" onChange={handleChange} />)

    const ukTab = screen.getByRole('tab', { name: 'Українська' })
    const enTab = screen.getByRole('tab', { name: 'English' })

    expect(ukTab).toHaveAttribute('aria-selected', 'true')
    expect(enTab).toHaveAttribute('aria-selected', 'false')

    fireEvent.click(enTab)
    expect(handleChange).toHaveBeenCalledWith('en')
  })

  it('displays error indicator dot for locales with errors', () => {
    render(<LocaleTabs value="uk" onChange={() => {}} errors={{ en: true }} />)

    expect(screen.queryByTestId('locale-tab-error-uk')).not.toBeInTheDocument()
    expect(screen.getByTestId('locale-tab-error-en')).toBeInTheDocument()
  })

  it('supports keyboard navigation with arrow keys', () => {
    const handleChange = jest.fn()
    render(<LocaleTabs value="uk" onChange={handleChange} />)

    fireEvent.keyDown(screen.getByRole('tab', { name: 'Українська' }), { key: 'ArrowRight' })
    expect(handleChange).toHaveBeenCalledWith('en')
  })
})
