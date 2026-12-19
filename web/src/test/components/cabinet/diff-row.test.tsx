import { render, screen } from '@testing-library/react'

import { DiffRow } from '@/components'

interface Overrides {
  field?: string
  before?: React.ReactNode
  after?: React.ReactNode
  changed?: boolean
  beforeLabel?: string
  afterLabel?: string
}

function renderRow(props: Overrides = {}) {
  return render(
    <table>
      <tbody>
        <DiffRow
          field={props.field ?? 'Назва'}
          before={props.before ?? 'Стара назва'}
          after={props.after ?? 'Нова назва'}
          changed={props.changed}
          beforeLabel={props.beforeLabel}
          afterLabel={props.afterLabel}
        />
      </tbody>
    </table>,
  )
}

describe('DiffRow', () => {
  it('renders the field as a row header with before and after cells', () => {
    renderRow()

    expect(screen.getByRole('rowheader', { name: 'Назва' })).toHaveAttribute('scope', 'row')
    const cells = screen.getAllByRole('cell')
    expect(cells).toHaveLength(2)
    expect(cells[0]).toHaveTextContent('Стара назва')
    expect(cells[1]).toHaveTextContent('Нова назва')
  })

  it('renders ReactNode values', () => {
    renderRow({
      before: <s data-testid="old">100</s>,
      after: <strong data-testid="new">150</strong>,
    })

    expect(screen.getByTestId('old')).toBeInTheDocument()
    expect(screen.getByTestId('new')).toBeInTheDocument()
  })

  it('highlights changed cells with tokens', () => {
    renderRow()
    const [before, after] = screen.getAllByRole('cell')

    expect(before).toHaveClass('bg-danger-subtle')
    expect(after).toHaveClass('bg-success-subtle')
  })

  it('adds visually hidden labels for before and after', () => {
    renderRow({ beforeLabel: 'До', afterLabel: 'Після' })
    const [before, after] = screen.getAllByRole('cell')

    expect(before).toHaveTextContent('До')
    expect(after).toHaveTextContent('Після')
    expect(screen.getByText('До')).toHaveClass('sr-only')
    expect(screen.getByText('Після')).toHaveClass('sr-only')
  })

  it('does not highlight equal string or number values', () => {
    renderRow({ before: 'Київ', after: 'Київ' })
    renderRow({ before: 5, after: 5 })

    for (const cell of screen.getAllByRole('cell')) {
      expect(cell).not.toHaveClass('bg-danger-subtle')
      expect(cell).not.toHaveClass('bg-success-subtle')
    }
  })

  it('lets `changed` override the automatic comparison', () => {
    renderRow({ before: 'Київ', after: 'Київ', changed: true })
    const [before, after] = screen.getAllByRole('cell')

    expect(before).toHaveClass('bg-danger-subtle')
    expect(after).toHaveClass('bg-success-subtle')
  })

  it('does not highlight when changed is false', () => {
    renderRow({ changed: false })

    for (const cell of screen.getAllByRole('cell')) {
      expect(cell).not.toHaveClass('bg-danger-subtle')
    }
  })
})
