import { render, screen } from '@testing-library/react'

import { StatCard } from '@/components'

describe('StatCard', () => {
  it('renders label and value without a progressbar by default', () => {
    render(<StatCard label="Зайшло" value="12 / 40" />)
    expect(screen.getByText('Зайшло')).toBeInTheDocument()
    expect(screen.getByText('12 / 40')).toBeInTheDocument()
    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
  })

  it('renders a labelled progressbar', () => {
    render(<StatCard label="Зайшло" value="12 / 40" progress={30} />)
    const bar = screen.getByRole('progressbar', { name: 'Зайшло' })
    expect(bar).toHaveAttribute('aria-valuenow', '30')
    expect(bar).toHaveAttribute('aria-valuemin', '0')
    expect(bar).toHaveAttribute('aria-valuemax', '100')
  })

  it.each([
    [-20, '0'],
    [150, '100'],
    [0, '0'],
    [100, '100'],
    [Number.NaN, '0'],
  ])('clamps progress %s to %s', (progress, expected) => {
    render(<StatCard label="L" value="V" progress={progress} />)
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', expected)
  })
})
