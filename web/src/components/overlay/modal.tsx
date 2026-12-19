import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { Button } from '@/components/ui'
import { cn } from '@/utils'
import { useOverlay } from './use-overlay'

export type ModalType = 'default' | 'confirm'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  type?: ModalType
  children?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  onConfirm?: () => void
}

const CLOSE_BUTTON_CLASS =
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full p-1 text-ink-600 transition-colors hover:text-brand focus-visible:shadow-focus-ring'

export function Modal({
  open,
  onClose,
  title,
  closeLabel,
  type = 'default',
  children,
  confirmLabel,
  cancelLabel,
  onConfirm,
}: ModalProps) {
  const titleId = useId()
  const panelRef = useOverlay(open, onClose)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(open))
    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-6">
      <div
        aria-hidden="true"
        onMouseDown={onClose}
        className={cn(
          'absolute inset-0 bg-ink-900/40 transition-opacity duration-200 motion-reduce:transition-none',
          visible ? 'opacity-100' : 'opacity-0',
        )}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'relative flex w-full max-w-[560px] flex-col gap-4 rounded-lg bg-surface-raised p-6 shadow-elevation-3 transition-all duration-200 focus:outline-none motion-reduce:transition-none',
          visible ? 'scale-100 opacity-100' : 'scale-95 opacity-0',
        )}
      >
        <div className="flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-heading text-xl font-bold leading-tight text-ink-900">
            {title}
          </h2>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className={CLOSE_BUTTON_CLASS}
          >
            <X size={24} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>
        {children}
        {type === 'confirm' && (
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={onClose}>
              {cancelLabel}
            </Button>
            <Button variant="brand" onClick={onConfirm}>
              {confirmLabel}
            </Button>
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
