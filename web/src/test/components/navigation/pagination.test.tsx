import { fireEvent, render, screen } from '@testing-library/react'
import { Pagination } from '@/components'

const labelProps = {
  ariaLabel: 'Пагінація',
  firstLabel: 'Перша сторінка',
  previousLabel: 'Попередня сторінка',
  nextLabel: 'Наступна сторінка',
  lastLabel: 'Остання сторінка',
  pageLabel: 'Сторінка',
}

function renderPagination(page: number, totalPages: number) {
  const onPageChange = jest.fn()
  render(
    <Pagination
      pagination={{ page, pageSize: 10, totalCount: totalPages * 10, totalPages }}
      onPageChange={onPageChange}
      {...labelProps}
    />,
  )
  return onPageChange
}

describe('Pagination', () => {
  it('renders the navigation landmark with the aria-label', () => {
    renderPagination(1, 10)

    expect(screen.getByRole('navigation', { name: 'Пагінація' })).toBeInTheDocument()
  })

  it('disables first and previous on the first page and marks it active', () => {
    renderPagination(1, 10)

    expect(screen.getByRole('button', { name: 'Перша сторінка' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Попередня сторінка' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Наступна сторінка' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Остання сторінка' })).toBeEnabled()

    const current = screen.getByRole('button', { name: 'Сторінка 1' })
    expect(current).toHaveAttribute('aria-current', 'page')
    expect(current).toHaveClass('bg-brand', 'text-on-brand')
  })

  it('disables next and last on the final page', () => {
    renderPagination(10, 10)

    expect(screen.getByRole('button', { name: 'Наступна сторінка' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Остання сторінка' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Перша сторінка' })).toBeEnabled()
    expect(screen.getByRole('button', { name: 'Попередня сторінка' })).toBeEnabled()
  })

  it('shows the first page, a window around the current page and the last page with ellipses', () => {
    renderPagination(5, 10)

    for (const page of [1, 4, 5, 6, 10]) {
      expect(screen.getByRole('button', { name: `Сторінка ${page}` })).toBeInTheDocument()
    }
    expect(screen.queryByRole('button', { name: 'Сторінка 2' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Сторінка 9' })).not.toBeInTheDocument()
    expect(screen.getAllByText('…')).toHaveLength(2)
  })

  it('shows every page without ellipses for a small page count', () => {
    renderPagination(3, 5)

    for (const page of [1, 2, 3, 4, 5]) {
      expect(screen.getByRole('button', { name: `Сторінка ${page}` })).toBeInTheDocument()
    }
    expect(screen.queryByText('…')).not.toBeInTheDocument()
  })

  it('calls onPageChange for page, first, previous, next and last buttons', () => {
    const onPageChange = renderPagination(5, 10)

    fireEvent.click(screen.getByRole('button', { name: 'Сторінка 6' }))
    expect(onPageChange).toHaveBeenLastCalledWith(6)

    fireEvent.click(screen.getByRole('button', { name: 'Перша сторінка' }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)

    fireEvent.click(screen.getByRole('button', { name: 'Попередня сторінка' }))
    expect(onPageChange).toHaveBeenLastCalledWith(4)

    fireEvent.click(screen.getByRole('button', { name: 'Наступна сторінка' }))
    expect(onPageChange).toHaveBeenLastCalledWith(6)

    fireEvent.click(screen.getByRole('button', { name: 'Остання сторінка' }))
    expect(onPageChange).toHaveBeenLastCalledWith(10)
  })

  it('styles disabled and hoverable buttons differently', () => {
    renderPagination(1, 10)

    expect(screen.getByRole('button', { name: 'Перша сторінка' })).toHaveClass(
      'cursor-not-allowed',
      'text-ink-400',
    )
    expect(screen.getByRole('button', { name: 'Наступна сторінка' })).toHaveClass(
      'hover:bg-brand-subtle',
      'hover:text-brand',
    )
  })
})
