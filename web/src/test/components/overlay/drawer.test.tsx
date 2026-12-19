import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Drawer } from '@/components'

const baseProps = {
  title: 'Деталі замовлення',
  closeLabel: 'Закрити',
  onClose: jest.fn(),
}

describe('Drawer', () => {
  it('renders nothing while closed', () => {
    render(<Drawer open={false} {...baseProps} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders a full-height 480px dialog with aria attributes', () => {
    render(<Drawer open {...baseProps} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(dialog).toHaveClass('w-[480px]', 'h-full')
    const heading = screen.getByRole('heading', { name: 'Деталі замовлення' })
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id)
  })

  it('slides in from the right with the 250ms transition', async () => {
    render(<Drawer open {...baseProps} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveClass('duration-[250ms]', 'motion-reduce:transition-none')
    await waitFor(() => expect(dialog).toHaveClass('translate-x-0'))
  })

  it('closes via the close button, Escape and scrim click', () => {
    render(<Drawer open {...baseProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(baseProps.onClose).toHaveBeenCalledTimes(2)

    const scrim = screen.getByRole('dialog').previousElementSibling as HTMLElement
    fireEvent.mouseDown(scrim)
    expect(baseProps.onClose).toHaveBeenCalledTimes(3)
  })

  it('traps focus inside the drawer', () => {
    render(
      <Drawer open {...baseProps}>
        <button type="button">Дія</button>
      </Drawer>,
    )

    expect(screen.getByRole('dialog')).toHaveFocus()
    const closeButton = screen.getByRole('button', { name: 'Закрити' })
    const actionButton = screen.getByRole('button', { name: 'Дія' })

    actionButton.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(closeButton).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(actionButton).toHaveFocus()
  })

  it('locks body scroll while open and restores it on close', () => {
    const { rerender } = render(<Drawer open={false} {...baseProps} />)
    expect(document.body.style.overflow).toBe('')

    rerender(<Drawer open {...baseProps} />)
    expect(document.body.style.overflow).toBe('hidden')

    rerender(<Drawer open={false} {...baseProps} />)
    expect(document.body.style.overflow).toBe('')
  })
})
