import { fireEvent, render, screen } from '@testing-library/react'
import { Radio } from '@/components'

describe('Radio', () => {
  it('switches selection between radios with the same name', () => {
    render(
      <div>
        <Radio name="format" value="offline" label="Офлайн" defaultChecked />
        <Radio name="format" value="online" label="Онлайн" />
      </div>,
    )

    const offline = screen.getByRole('radio', { name: 'Офлайн' })
    const online = screen.getByRole('radio', { name: 'Онлайн' })

    expect(offline).toBeChecked()
    expect(online).not.toBeChecked()

    fireEvent.click(online)
    expect(offline).not.toBeChecked()
    expect(online).toBeChecked()
  })

  it('shows error message and respects disabled state', () => {
    render(<Radio id="mode" label="Офлайн" error="Оберіть формат" disabled />)

    const radio = screen.getByRole('radio', { name: 'Офлайн' })
    expect(radio).toBeDisabled()
    expect(radio).toHaveAttribute('aria-invalid', 'true')
    expect(radio).toHaveAttribute('aria-describedby', 'mode-error')
    expect(screen.getByRole('alert')).toHaveTextContent('Оберіть формат')
  })
})
