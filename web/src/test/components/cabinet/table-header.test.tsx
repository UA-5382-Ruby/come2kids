import { render, screen, within } from '@testing-library/react'

import { TableHeader } from '@/components'

const columns = [
  { key: 'status', label: 'Статус', width: 170 },
  { key: 'date', label: 'Дата', width: 110 },
  { key: 'city', label: 'Місто', width: 150 },
]

function renderHeader(actionLabel?: string) {
  return render(
    <table>
      <TableHeader titleLabel="Назва" columns={columns} actionLabel={actionLabel} />
    </table>,
  )
}

describe('TableHeader', () => {
  it('renders the title column first, then the given columns in order', () => {
    renderHeader()

    const headers = screen.getAllByRole('columnheader')

    expect(headers.map((h) => h.textContent)).toEqual(['Назва', 'Статус', 'Дата', 'Місто'])
  })

  it('renders a thead with column-scoped headers', () => {
    const { container } = renderHeader()

    expect(container.querySelector('thead')).toBeInTheDocument()
    screen.getAllByRole('columnheader').forEach((h) => expect(h).toHaveAttribute('scope', 'col'))
  })

  it('sets fixed widths on value columns and none on the title column', () => {
    renderHeader()

    expect(screen.getByRole('columnheader', { name: 'Назва' }).style.width).toBe('')
    expect(screen.getByRole('columnheader', { name: 'Статус' })).toHaveStyle({ width: '170px' })
    expect(screen.getByRole('columnheader', { name: 'Дата' })).toHaveStyle({ width: '110px' })
    expect(screen.getByRole('columnheader', { name: 'Місто' })).toHaveStyle({ width: '150px' })
  })

  it('renders the action column header only when actionLabel is given', () => {
    const { unmount } = renderHeader()
    expect(screen.getAllByRole('columnheader')).toHaveLength(4)
    unmount()

    renderHeader('Дії')
    const headers = screen.getAllByRole('columnheader')
    expect(headers).toHaveLength(5)
    expect(within(headers[4]).getByText('Дії')).toBeInTheDocument()
  })
})
