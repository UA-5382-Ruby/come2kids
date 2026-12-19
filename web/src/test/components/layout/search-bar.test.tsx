import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SearchBar } from '@/components'

function ControlledSearchBar({ onSubmit }: { onSubmit: (value: string) => void }) {
  const [value, setValue] = useState('')
  return (
    <SearchBar placeholder="Пошук подій" value={value} onChange={setValue} onSubmit={onSubmit} />
  )
}

describe('SearchBar', () => {
  it('renders a search landmark with the placeholder and icon from the kit', () => {
    render(
      <SearchBar placeholder="Пошук подій" value="" onChange={jest.fn()} onSubmit={jest.fn()} />,
    )

    const input = screen.getByRole('searchbox', { name: 'Пошук подій' })
    expect(input).toHaveAttribute('placeholder', 'Пошук подій')
    expect(screen.getByRole('search').querySelector('svg')).toBeInTheDocument()
  })

  it('exposes the hover and focus states of the kit Input', () => {
    render(
      <SearchBar placeholder="Пошук подій" value="" onChange={jest.fn()} onSubmit={jest.fn()} />,
    )

    const input = screen.getByRole('searchbox')
    expect(input.parentElement).toHaveClass('focus-within:shadow-focus-ring', 'hover:border-accent')
  })

  it('calls onChange with the typed value', async () => {
    const user = userEvent.setup()
    const handleSubmit = jest.fn()
    render(<ControlledSearchBar onSubmit={handleSubmit} />)

    await user.type(screen.getByRole('searchbox'), 'театр')

    expect(screen.getByRole('searchbox')).toHaveValue('театр')
  })

  it('submits the current value on Enter', async () => {
    const user = userEvent.setup()
    const handleSubmit = jest.fn()
    render(<ControlledSearchBar onSubmit={handleSubmit} />)

    await user.type(screen.getByRole('searchbox'), 'театр{Enter}')

    expect(handleSubmit).toHaveBeenCalledWith('театр')
  })
})
