import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'

import type { IScannerControls } from '@zxing/browser'

import { Alert, Button, Input } from '@/components/ui'

/** Identical codes decoded within this window of the previous frame fire `onScan` only once. */
const DUPLICATE_WINDOW_MS = 2000

/**
 * Per-frame decode errors that just mean "no readable code in this frame".
 * Matched by zxing's `getKind()` (a string literal that survives minification),
 * not by `error.name`, which is the constructor name and gets mangled in builds.
 */
const FRAME_KINDS = new Set(['NotFoundException', 'ChecksumException', 'FormatException'])

function isFrameError(error: unknown): boolean {
  const getKind = (error as { getKind?: unknown } | null)?.getKind
  return typeof getKind === 'function' && FRAME_KINDS.has((getKind as () => string).call(error))
}

export interface ScanPanelProps {
  title: string
  manualLabel: string
  manualSubmitLabel: string
  /** Shown when the camera cannot be used; the manual form stays available. */
  cameraErrorLabel: string
  /** Called with the decoded or manually entered (trimmed) code. */
  onScan: (code: string) => void
}

/**
 * QR/barcode scanner with an always-visible manual entry form.
 * Camera denial or failure shows an alert but never blocks manual input.
 */
export function ScanPanel({
  title,
  manualLabel,
  manualSubmitLabel,
  cameraErrorLabel,
  onScan,
}: ScanPanelProps) {
  const titleId = useId()
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  const [cameraFailed, setCameraFailed] = useState(false)
  const [manualCode, setManualCode] = useState('')

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let cancelled = false
    let controls: IScannerControls | undefined
    let lastCode = ''
    let lastAt = 0

    // Loaded lazily so zxing stays out of the main bundle (the cabinet barrel is imported everywhere).
    import('@zxing/browser')
      .then(({ BrowserMultiFormatReader }) => {
        if (cancelled) return undefined
        return new BrowserMultiFormatReader().decodeFromVideoDevice(
          undefined,
          video,
          (result, error, scanControls) => {
            if (cancelled) return
            if (result) {
              const text = result.getText()
              const now = Date.now()
              const isDuplicate = text === lastCode && now - lastAt < DUPLICATE_WINDOW_MS
              // Sliding window: a code held in view keeps refreshing the timestamp.
              lastCode = text
              lastAt = now
              if (!isDuplicate) onScanRef.current(text)
            } else if (error && !isFrameError(error)) {
              // Fatal: release the camera. `controls` may not be assigned yet (callback can fire before
              // decodeFromVideoDevice resolves), so also use the controls zxing passes to the callback.
              ;(controls ?? scanControls)?.stop()
              setCameraFailed(true)
            }
          },
        )
      })
      .then((c) => {
        if (!c) return
        if (cancelled) c.stop()
        else controls = c
      })
      .catch(() => {
        if (!cancelled) setCameraFailed(true)
      })

    return () => {
      cancelled = true
      controls?.stop()
    }
  }, [])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const code = manualCode.trim()
    if (!code) return
    onScan(code)
    setManualCode('')
  }

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-4">
      <h2 id={titleId} className="text-xl font-semibold text-ink-900">
        {title}
      </h2>

      {cameraFailed && <Alert variant="error">{cameraErrorLabel}</Alert>}

      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        hidden={cameraFailed}
        className="aspect-video w-full rounded-md bg-surface-muted object-cover"
      />

      <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <Input
          label={manualLabel}
          value={manualCode}
          onChange={(event) => setManualCode(event.target.value)}
          autoComplete="off"
          containerClassName="flex-1"
        />
        <Button type="submit" variant="accent">
          {manualSubmitLabel}
        </Button>
      </form>
    </section>
  )
}
