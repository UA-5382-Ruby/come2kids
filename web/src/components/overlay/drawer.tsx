import { useEffect, useId, useState } from 'react'
import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/utils'
import { useOverlay } from './use-overlay'

export interface DrawerProps {
  open: boolean
  onClose: () => void
  title: string
  closeLabel: string
  children?: ReactNode
}

const CLOSE_BUTTON_CLASS =
  'inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full p-1 text-ink-600 transition-colors hover:text-brand focus-visible:shadow-focus-ring'

export function Drawer({ open, onClose, title, closeLabel, children }: DrawerProps) {
  const titleId = useId()
  const panelRef = useOverlay(open, onClose)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setVisible(open))
    return () => cancelAnimationFrame(frame)
  }, [open])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        aria-hidden="true"
        onMouseDown={onClose}
        className={cn(
          'absolute inset-0 bg-ink-900/40 transition-opacity duration-[250ms] motion-reduce:transition-none',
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
          'relative flex h-full w-[480px] flex-col gap-4 bg-surface-raised p-6 shadow-elevation-3 transition-transform duration-[250ms] focus:outline-none motion-reduce:transition-none',
          visible ? 'translate-x-0' : 'translate-x-full',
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
      </div>
    </div>,
    document.body,
  )
}
