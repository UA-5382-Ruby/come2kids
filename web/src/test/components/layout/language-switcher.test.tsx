import { fireEvent, render, screen } from '@testing-library/react'
import { LanguageSwitcher } from '@/components'

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.lang = ''
  })

  it('defaults to uk and sets the document language', () => {
    render(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: 'uk' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('uk')
  })

  it('persists the selected locale and updates the document language', () => {
    render(<LanguageSwitcher />)
    fireEvent.click(screen.getByRole('button', { name: 'uk' }))

    fireEvent.click(screen.getByRole('menuitem', { name: 'en' }))

    expect(localStorage.getItem('locale')).toBe('en')
    expect(document.documentElement.lang).toBe('en')
    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'en' })).toBeInTheDocument()
  })

  it('restores the stored locale on mount', () => {
    localStorage.setItem('locale', 'en')

    render(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: 'en' })).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('falls back to uk for an unsupported stored locale', () => {
    localStorage.setItem('locale', 'fr')

    render(<LanguageSwitcher />)

    expect(screen.getByRole('button', { name: 'uk' })).toBeInTheDocument()
  })

  it('closes on Escape and returns focus to the button', () => {
    render(<LanguageSwitcher />)
    const button = screen.getByRole('button', { name: 'uk' })
    fireEvent.click(button)

    fireEvent.keyDown(document, { key: 'Escape' })

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
    expect(button).toHaveFocus()
  })

  it('closes on outside click', () => {
    render(<LanguageSwitcher />)
    fireEvent.click(screen.getByRole('button', { name: 'uk' }))

    fireEvent.mouseDown(document.body)

    expect(screen.queryByRole('menu')).not.toBeInTheDocument()
  })

  it('highlights the trigger while the menu is open', () => {
    render(<LanguageSwitcher />)
    const button = screen.getByRole('button', { name: 'uk' })
    expect(button).not.toHaveClass('text-brand')

    fireEvent.click(button)

    expect(screen.getByRole('button', { name: 'uk' })).toHaveClass('text-brand')
  })
})
