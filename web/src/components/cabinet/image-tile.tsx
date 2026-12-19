import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useId } from 'react'

import { Button } from '@/components/ui'
import { cn } from '@/utils'

export interface ImageTileProps {
  /** Sortable id; the screen owns `DndContext` and `SortableContext`. */
  id: string
  src: string
  alt: string
  isCover: boolean
  onToggleCover: () => void
  onDelete: () => void
  dragLabel: string
  coverLabel: string
  deleteLabel: string
}

/** Sortable image tile with a drag handle, a cover toggle (`aria-pressed`) and delete. */
export function ImageTile({
  id,
  src,
  alt,
  isCover,
  onToggleCover,
  onDelete,
  dragLabel,
  coverLabel,
  deleteLabel,
}: ImageTileProps) {
  const altId = useId()
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id })

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'flex flex-col gap-2 rounded-md border-2 bg-surface-raised p-2',
        isCover ? 'border-brand' : 'border-ink-200',
        isDragging && 'relative z-10 opacity-80 shadow-elevation-3',
      )}
    >
      <img src={src} alt={alt} className="aspect-square w-full rounded-sm object-cover" />
      <span id={altId} className="sr-only">
        {alt}
      </span>
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          ref={setActivatorNodeRef}
          aria-label={dragLabel}
          className="cursor-grab touch-none rounded-sm px-2 py-1 text-ink-600 focus-visible:shadow-focus-ring focus-visible:outline-none"
          {...attributes}
          {...listeners}
        >
          <span aria-hidden="true">⠿</span>
        </button>
        <Button
          variant={isCover ? 'brand' : 'outline'}
          size="sm"
          aria-pressed={isCover}
          aria-describedby={altId}
          onClick={onToggleCover}
        >
          {coverLabel}
        </Button>
        <Button variant="danger" size="sm" aria-describedby={altId} onClick={onDelete}>
          {deleteLabel}
        </Button>
      </div>
    </div>
  )
}
