import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { TableRow } from '@/components'

const values = { status: 'Опубліковано', date: '12.05.2026', city: 'Київ' }

function renderRow(onView?: () => void) {
  return render(
    <table>
      <tbody>
        <TableRow title="Дитяче свято" values={values} actionLabel="Переглянути" onView={onView} />
      </tbody>
    </table>,
  )
}

describe('TableRow', () => {
  it('renders the title as a row header and values as cells in order', () => {
    renderRow(() => {})

    expect(screen.getByRole('rowheader')).toHaveTextContent('Дитяче свято')
    expect(screen.getByRole('rowheader')).toHaveAttribute('scope', 'row')
    expect(screen.getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'Опубліковано',
      '12.05.2026',
      'Київ',
      'Переглянути',
    ])
  })

  it('renders a row with a hover class', () => {
    renderRow(() => {})

    expect(screen.getByRole('row')).toHaveClass('hover:bg-surface-subtle')
  })

  it('calls onView when the action button is clicked', async () => {
    const user = userEvent.setup()
    const onView = jest.fn()
    renderRow(onView)

    await user.click(screen.getByRole('button', { name: 'Переглянути' }))

    expect(onView).toHaveBeenCalledTimes(1)
  })

  it('describes the action button by the row title', () => {
    renderRow(() => {})

    expect(screen.getByRole('button', { name: 'Переглянути' })).toHaveAccessibleDescription(
      'Дитяче свято',
    )
  })

  it('renders no action button without onView but keeps the action cell', () => {
    renderRow()

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    const cells = screen.getAllByRole('cell')
    expect(cells).toHaveLength(4)
    expect(cells[3]).toBeEmptyDOMElement()
  })

  it('renders cells in columnKeys order when given', () => {
    render(
      <table>
        <tbody>
          <TableRow
            title="Свято"
            values={values}
            columnKeys={['city', 'status', 'date']}
            actionLabel="Переглянути"
          />
        </tbody>
      </table>,
    )

    expect(screen.getAllByRole('cell').map((c) => c.textContent)).toEqual([
      'Київ',
      'Опубліковано',
      '12.05.2026',
      '',
    ])
  })

  it('renders an empty cell for a missing key and ignores extra keys', () => {
    render(
      <table>
        <tbody>
          <TableRow
            title="Свято"
            values={{ status: 'A', extra: 'X' }}
            columnKeys={['status', 'date']}
            actionLabel="Переглянути"
          />
        </tbody>
      </table>,
    )

    expect(screen.getAllByRole('cell').map((c) => c.textContent)).toEqual(['A', '', ''])
  })
})
