import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { TicketTypeEditorRow } from '@/components'
import type { TicketTypeEditorRowProps } from '@/components'

const labels = {
  nameLabel: 'Назва квитка',
  priceLabel: 'Ціна',
  quantityLabel: 'Кількість',
  saleStartLabel: 'Початок продажу',
  saleEndLabel: 'Кінець продажу',
  lockedHint: 'Є продані квитки — ціну й кількість змінити не можна',
  priceInvalidLabel: 'Невірна ціна',
  quantityInvalidLabel: 'Невірна кількість',
}

function setup(props: Partial<TicketTypeEditorRowProps> = {}) {
  const onChange = jest.fn()
  render(
    <TicketTypeEditorRow
      locked={false}
      name="Дитячий"
      priceMinor={1999}
      quantity={10}
      onChange={onChange}
      {...labels}
      {...props}
    />,
  )
  return onChange
}

describe('TicketTypeEditorRow', () => {
  it('renders values with price formatted to 2 decimals', () => {
    setup({ saleStartAt: '2026-06-01T10:00', saleEndAt: '2026-06-02T10:00' })

    expect(screen.getByLabelText(labels.nameLabel)).toHaveValue('Дитячий')
    expect(screen.getByLabelText(labels.priceLabel)).toHaveValue('19.99')
    expect(screen.getByLabelText(labels.quantityLabel)).toHaveValue('10')
    expect(screen.getByLabelText(labels.saleStartLabel)).toHaveValue('2026-06-01T10:00')
    expect(screen.getByLabelText(labels.saleEndLabel)).toHaveValue('2026-06-02T10:00')
  })

  it('emits name patch', async () => {
    const user = userEvent.setup()
    const onChange = setup({ name: '' })
    await user.type(screen.getByLabelText(labels.nameLabel), 'A')
    expect(onChange).toHaveBeenLastCalledWith({ name: 'A' })
  })

  it('emits quantity patch as a number', async () => {
    const user = userEvent.setup()
    const onChange = setup({ quantity: 1 })
    await user.type(screen.getByLabelText(labels.quantityLabel), '5')
    expect(onChange).toHaveBeenLastCalledWith({ quantity: 15 })
  })

  it('lets the quantity be cleared and retyped', async () => {
    const user = userEvent.setup()
    const onChange = setup({ quantity: 10 })
    const q = screen.getByLabelText(labels.quantityLabel)
    await user.clear(q)
    expect(q).toHaveValue('')
    expect(q).toHaveAttribute('aria-invalid', 'true')
    onChange.mockClear()
    await user.type(q, '7')
    expect(q).toHaveValue('7')
    expect(onChange).toHaveBeenLastCalledWith({ quantity: 7 })
  })

  it('does not emit invalid quantity, marks it invalid and reverts on blur', async () => {
    const user = userEvent.setup()
    const onChange = setup({ quantity: 10 })
    const q = screen.getByLabelText(labels.quantityLabel)
    await user.clear(q)
    onChange.mockClear()
    await user.type(q, '-1')
    expect(onChange).not.toHaveBeenCalled()
    expect(q).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(labels.quantityInvalidLabel)).toBeInTheDocument()
    await user.clear(q)
    await user.type(q, '1.5')
    expect(onChange).not.toHaveBeenCalledWith({ quantity: 15 })
    expect(q).toHaveAttribute('aria-invalid', 'true')
    await user.tab()
    expect(q).toHaveValue('10')
    expect(q).not.toHaveAttribute('aria-invalid')
  })

  it('resyncs drafts when the row becomes locked while a field is focused', async () => {
    const user = userEvent.setup()
    const onChange = jest.fn()
    const base = { name: 'x', onChange, ...labels }
    const { rerender } = render(
      <TicketTypeEditorRow locked={false} priceMinor={100} quantity={1} {...base} />,
    )
    await user.type(screen.getByLabelText(labels.priceLabel), 'x')
    await user.type(screen.getByLabelText(labels.quantityLabel), 'x')
    rerender(<TicketTypeEditorRow locked priceMinor={250} quantity={3} {...base} />)
    expect(screen.getByLabelText(labels.priceLabel)).toHaveValue('2.50')
    expect(screen.getByLabelText(labels.quantityLabel)).toHaveValue('3')
  })

  it('emits sale date patches', async () => {
    const user = userEvent.setup()
    const onChange = setup()
    await user.type(screen.getByLabelText(labels.saleStartLabel), '2026-06-01T10:00')
    expect(onChange).toHaveBeenLastCalledWith({ saleStartAt: '2026-06-01T10:00' })
  })

  it('lets the user type an intermediate price like "1." without reformatting', async () => {
    const user = userEvent.setup()
    const onChange = setup({ priceMinor: 0 })
    const price = screen.getByLabelText(labels.priceLabel)
    await user.clear(price)
    await user.type(price, '1.')
    expect(price).toHaveValue('1.')
    expect(onChange).toHaveBeenLastCalledWith({ priceMinor: 100 })
  })

  it('emits parsed price on valid input and not on invalid input', async () => {
    const user = userEvent.setup()
    const onChange = setup({ priceMinor: 0 })
    const price = screen.getByLabelText(labels.priceLabel)
    await user.clear(price)
    onChange.mockClear()
    await user.type(price, '1,15')
    expect(onChange).toHaveBeenLastCalledWith({ priceMinor: 115 })

    onChange.mockClear()
    await user.type(price, '4')
    expect(onChange).not.toHaveBeenCalled()
    expect(price).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText(labels.priceInvalidLabel)).toBeInTheDocument()
  })

  it('reformats the draft to canonical on blur', async () => {
    const user = userEvent.setup()
    setup({ priceMinor: 1250 })
    const price = screen.getByLabelText(labels.priceLabel)
    await user.clear(price)
    await user.type(price, '12.5')
    await user.tab()
    expect(price).toHaveValue('12.50')
  })

  it('resyncs the draft when priceMinor changes while not focused', () => {
    const onChange = jest.fn()
    const { rerender } = render(
      <TicketTypeEditorRow
        locked={false}
        name="x"
        priceMinor={100}
        quantity={1}
        onChange={onChange}
        {...labels}
      />,
    )
    rerender(
      <TicketTypeEditorRow
        locked={false}
        name="x"
        priceMinor={2550}
        quantity={1}
        onChange={onChange}
        {...labels}
      />,
    )
    expect(screen.getByLabelText(labels.priceLabel)).toHaveValue('25.50')
  })

  it('locks price and quantity and never emits for them', async () => {
    const user = userEvent.setup()
    const onChange = setup({ locked: true })
    const price = screen.getByLabelText(labels.priceLabel)
    const quantity = screen.getByLabelText(labels.quantityLabel)

    expect(price).toBeDisabled()
    expect(quantity).toBeDisabled()
    expect(price).toHaveAccessibleDescription(labels.lockedHint)
    expect(quantity).toHaveAccessibleDescription(labels.lockedHint)

    await user.type(price, '5')
    await user.type(quantity, '5')
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps name and sale dates editable when locked', async () => {
    const user = userEvent.setup()
    const onChange = setup({ locked: true, name: '' })
    await user.type(screen.getByLabelText(labels.nameLabel), 'B')
    expect(onChange).toHaveBeenLastCalledWith({ name: 'B' })
  })

  it('does not render the locked hint when unlocked', () => {
    setup()
    expect(screen.queryByText(labels.lockedHint)).not.toBeInTheDocument()
  })
})
