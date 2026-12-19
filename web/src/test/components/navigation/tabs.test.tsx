import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Tabs } from '@/components'

const items = [
  { value: 'active', label: 'Активні' },
  { value: 'archive', label: 'Архів' },
  { value: 'all', label: 'Усі' },
]

function ControlledTabs({ onChange }: { onChange?: (value: string) => void }) {
  const [value, setValue] = useState('active')
  return (
    <Tabs
      items={items}
      value={value}
      onChange={(next) => {
        setValue(next)
        onChange?.(next)
      }}
      ariaLabel="Вкладки замовлень"
    />
  )
}

describe('Tabs', () => {
  it('renders the tablist with the aria-label and items from props', () => {
    render(<ControlledTabs />)

    expect(screen.getByRole('tablist', { name: 'Вкладки замовлень' })).toBeInTheDocument()
    expect(screen.getAllByRole('tab')).toHaveLength(3)
  })

  it('marks the tab matching value as active', () => {
    render(<Tabs items={items} value="archive" onChange={jest.fn()} ariaLabel="Вкладки" />)

    const active = screen.getByRole('tab', { name: 'Архів' })
    const inactive = screen.getByRole('tab', { name: 'Активні' })
    expect(active).toHaveAttribute('aria-selected', 'true')
    expect(active).toHaveClass('text-brand')
    expect(active.querySelector('span')).toHaveClass('bg-brand')
    expect(active).toHaveAttribute('tabindex', '0')
    expect(inactive).toHaveAttribute('aria-selected', 'false')
    expect(inactive).toHaveAttribute('tabindex', '-1')
    expect(inactive).toHaveClass('hover:text-brand')
  })

  it('falls back to the first tab when value matches nothing', () => {
    render(<Tabs items={items} value="unknown" onChange={jest.fn()} ariaLabel="Вкладки" />)

    expect(screen.getByRole('tab', { name: 'Активні' })).toHaveAttribute('aria-selected', 'true')
  })

  it('calls onChange when a tab is clicked', () => {
    const handleChange = jest.fn()
    render(<Tabs items={items} value="active" onChange={handleChange} ariaLabel="Вкладки" />)

    fireEvent.click(screen.getByRole('tab', { name: 'Архів' }))

    expect(handleChange).toHaveBeenCalledWith('archive')
  })

  it('moves selection with ArrowRight and ArrowLeft and wraps around', () => {
    const handleChange = jest.fn()
    render(<ControlledTabs onChange={handleChange} />)
    const tablist = screen.getByRole('tablist')

    fireEvent.keyDown(tablist, { key: 'ArrowRight' })
    expect(handleChange).toHaveBeenLastCalledWith('archive')
    expect(screen.getByRole('tab', { name: 'Архів' })).toHaveFocus()

    fireEvent.keyDown(tablist, { key: 'ArrowLeft' })
    expect(handleChange).toHaveBeenLastCalledWith('active')

    fireEvent.keyDown(tablist, { key: 'ArrowLeft' })
    expect(handleChange).toHaveBeenLastCalledWith('all')
    expect(screen.getByRole('tab', { name: 'Усі' })).toHaveFocus()
  })

  it('jumps to the first and last tab with Home and End', () => {
    const handleChange = jest.fn()
    render(<ControlledTabs onChange={handleChange} />)
    const tablist = screen.getByRole('tablist')

    fireEvent.keyDown(tablist, { key: 'End' })
    expect(handleChange).toHaveBeenLastCalledWith('all')

    fireEvent.keyDown(tablist, { key: 'Home' })
    expect(handleChange).toHaveBeenLastCalledWith('active')
    expect(screen.getByRole('tab', { name: 'Активні' })).toHaveFocus()
  })
})
