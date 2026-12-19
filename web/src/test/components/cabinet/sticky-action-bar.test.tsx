import { render, screen } from '@testing-library/react'

import { StickyActionBar } from '@/components'

describe('StickyActionBar', () => {
  it('renders children inside a labelled region that sticks to the bottom', () => {
    render(
      <StickyActionBar mode="draft" ariaLabel="Дії з подією">
        <button type="button">Зберегти</button>
      </StickyActionBar>,
    )

    const region = screen.getByRole('region', { name: 'Дії з подією' })
    expect(region).toHaveClass('sticky', 'bottom-0')
    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeInTheDocument()
  })

  it.each(['draft', 'published', 'review'] as const)('exposes mode %s', (mode) => {
    render(
      <StickyActionBar mode={mode} ariaLabel="bar">
        <span />
      </StickyActionBar>,
    )
    expect(screen.getByRole('region', { name: 'bar' })).toHaveAttribute('data-mode', mode)
  })

  it('uses different visual variants per mode', () => {
    const classes = (['draft', 'published', 'review'] as const).map((mode) => {
      const { unmount } = render(
        <StickyActionBar mode={mode} ariaLabel="bar">
          <span />
        </StickyActionBar>,
      )
      const cls = screen.getByRole('region').className
      unmount()
      return cls
    })
    expect(new Set(classes).size).toBe(3)
  })
})
