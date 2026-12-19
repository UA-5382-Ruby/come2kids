import { DndContext } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { ImageTile } from '@/components'
import type { ImageTileProps } from '@/components'

const labels = {
  dragLabel: 'Перетягнути зображення',
  coverLabel: 'Зробити обкладинкою',
  deleteLabel: 'Видалити зображення',
}

function setup(props: Partial<ImageTileProps> = {}) {
  const onToggleCover = jest.fn()
  const onDelete = jest.fn()
  render(
    <DndContext>
      <SortableContext items={['a']}>
        <ImageTile
          id="a"
          src="/a.jpg"
          alt="Фото 1"
          isCover={false}
          onToggleCover={onToggleCover}
          onDelete={onDelete}
          {...labels}
          {...props}
        />
      </SortableContext>
    </DndContext>,
  )
  return { onToggleCover, onDelete }
}

describe('ImageTile', () => {
  it('renders the image with alt and a drag handle button', () => {
    setup()
    expect(screen.getByRole('img', { name: 'Фото 1' })).toHaveAttribute('src', '/a.jpg')
    expect(screen.getByRole('button', { name: labels.dragLabel })).toBeInTheDocument()
  })

  it('cover toggle reflects aria-pressed and calls onToggleCover', async () => {
    const user = userEvent.setup()
    const { onToggleCover } = setup({ isCover: true })
    const toggle = screen.getByRole('button', { name: labels.coverLabel })
    expect(toggle).toHaveAttribute('aria-pressed', 'true')
    await user.click(toggle)
    expect(onToggleCover).toHaveBeenCalledTimes(1)
  })

  it('cover toggle is not pressed when not cover', () => {
    setup()
    expect(screen.getByRole('button', { name: labels.coverLabel })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('describes cover and delete buttons with the tile alt text', () => {
    setup()
    expect(screen.getByRole('button', { name: labels.coverLabel })).toHaveAccessibleDescription(
      'Фото 1',
    )
    expect(screen.getByRole('button', { name: labels.deleteLabel })).toHaveAccessibleDescription(
      'Фото 1',
    )
  })

  it('calls onDelete', async () => {
    const user = userEvent.setup()
    const { onDelete } = setup()
    await user.click(screen.getByRole('button', { name: labels.deleteLabel }))
    expect(onDelete).toHaveBeenCalledTimes(1)
  })
})
