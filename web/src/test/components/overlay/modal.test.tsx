import { useState } from 'react'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Modal } from '@/components'

const baseProps = {
  title: 'Підтвердження',
  closeLabel: 'Закрити',
  onClose: jest.fn(),
}

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(<Modal open={false} {...baseProps} />)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders a dialog with aria-modal and the title from props', () => {
    render(<Modal open {...baseProps} />)

    const dialog = screen.getByRole('dialog')
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    const heading = screen.getByRole('heading', { name: 'Підтвердження' })
    expect(dialog).toHaveAttribute('aria-labelledby', heading.id)
  })

  it('closes via the close button, Escape and scrim click', () => {
    const { rerender } = render(<Modal open {...baseProps} />)

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    expect(baseProps.onClose).toHaveBeenCalledTimes(1)

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(baseProps.onClose).toHaveBeenCalledTimes(2)

    const scrim = screen.getByRole('dialog').previousElementSibling as HTMLElement
    fireEvent.mouseDown(scrim)
    expect(baseProps.onClose).toHaveBeenCalledTimes(3)

    rerender(<Modal open={false} {...baseProps} />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('renders cancel and confirm buttons for the confirm type', () => {
    const handleConfirm = jest.fn()
    render(
      <Modal
        open
        type="confirm"
        confirmLabel="Видалити"
        cancelLabel="Скасувати"
        onConfirm={handleConfirm}
        {...baseProps}
      >
        <div>Тіло модалки</div>
      </Modal>,
    )

    expect(screen.getByText('Тіло модалки')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Видалити' }))
    expect(handleConfirm).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Скасувати' }))
    expect(baseProps.onClose).toHaveBeenCalled()
  })

  it('renders no action buttons for the default type', () => {
    render(<Modal open {...baseProps} />)

    expect(screen.getAllByRole('button')).toHaveLength(1)
    expect(screen.getByRole('button', { name: 'Закрити' })).toBeInTheDocument()
  })

  it('applies the scrim and the 200ms enter transition', async () => {
    render(<Modal open {...baseProps} />)

    const dialog = screen.getByRole('dialog')
    const scrim = dialog.previousElementSibling as HTMLElement
    expect(scrim).toHaveClass('bg-ink-900/40', 'duration-200', 'motion-reduce:transition-none')
    expect(dialog).toHaveClass('duration-200', 'motion-reduce:transition-none')
    await waitFor(() => expect(dialog).toHaveClass('opacity-100', 'scale-100'))
  })

  it('traps focus inside the dialog', () => {
    render(
      <Modal
        open
        type="confirm"
        confirmLabel="Видалити"
        cancelLabel="Скасувати"
        onConfirm={jest.fn()}
        {...baseProps}
      />,
    )

    expect(screen.getByRole('dialog')).toHaveFocus()
    const closeButton = screen.getByRole('button', { name: 'Закрити' })
    const confirmButton = screen.getByRole('button', { name: 'Видалити' })

    confirmButton.focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(closeButton).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(confirmButton).toHaveFocus()
  })

  it('locks body scroll while open and restores it on close', () => {
    const { rerender } = render(<Modal open={false} {...baseProps} />)
    expect(document.body.style.overflow).toBe('')

    rerender(<Modal open {...baseProps} />)
    expect(document.body.style.overflow).toBe('hidden')

    rerender(<Modal open={false} {...baseProps} />)
    expect(document.body.style.overflow).toBe('')
  })

  it('restores focus to the previously focused element on close', () => {
    function Harness() {
      const [open, setOpen] = useState(false)
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Відкрити
          </button>
          <Modal open={open} {...baseProps} onClose={() => setOpen(false)} />
        </>
      )
    }
    render(<Harness />)

    const trigger = screen.getByRole('button', { name: 'Відкрити' })
    trigger.focus()
    fireEvent.click(trigger)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })
})
