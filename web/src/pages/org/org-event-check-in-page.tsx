import type { IScannerControls } from '@zxing/browser'
import {
  AlertTriangle,
  Building,
  CheckCircle2,
  Download,
  HelpCircle,
  ScanLine,
  XCircle,
  type LucideIcon,
} from 'lucide-react'
import { toDataURL } from 'qrcode'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { useParams } from 'react-router-dom'

import { Alert, Button, EmptyState, Input, Skeleton } from '@/components'
import { fetchEvent } from '@/components/event'
import { useAsyncData } from '@/hooks/use-async-data'
import { checkInStrings } from '@/layouts/strings'
import { ApiRequestError } from '@/services'
import { checkInService, type CheckInTicket } from '@/services/check-in-service'
import { cn, useLocale } from '@/utils'

type CheckInStrings = (typeof checkInStrings)['uk']

type CheckInState = 'success' | 'used' | 'not_found' | 'cancelled'

type CheckInOutcome =
  | { kind: 'idle' }
  | { kind: 'result'; state: CheckInState; title: string; description?: string }
  | { kind: 'error'; message?: string }

function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${hours}:${minutes}`
}

function successDescription(ticket: CheckInTicket): string {
  return [ticket.holder_name, ticket.ticket_type_name].filter(Boolean).join(' · ')
}

function outcomeOf(error: unknown, s: CheckInStrings): CheckInOutcome {
  if (error instanceof ApiRequestError) {
    if (error.code === 'INVALID_STATUS_TRANSITION') {
      return {
        kind: 'result',
        state: 'cancelled',
        title: s.cancelledTitle,
        description: s.cancelledText,
      }
    }
    if (error.code === 'CONFLICT' || error.status === 409) {
      return {
        kind: 'result',
        state: 'used',
        title: s.usedTitle,
        description: s.usedAt(formatTime(new Date())),
      }
    }
    if (error.code === 'NOT_FOUND' || error.status === 404) {
      return {
        kind: 'result',
        state: 'not_found',
        title: s.notFoundTitle,
        description: s.notFoundText,
      }
    }
  }
  return {
    kind: 'error',
    message: error instanceof ApiRequestError ? error.message : undefined,
  }
}

const RESULT_STYLES: Record<
  CheckInState,
  { container: string; icon: LucideIcon; iconClass: string }
> = {
  success: {
    container: 'border-success bg-success-subtle',
    icon: CheckCircle2,
    iconClass: 'text-success',
  },
  used: {
    container: 'border-danger bg-danger-subtle',
    icon: AlertTriangle,
    iconClass: 'text-danger',
  },
  not_found: {
    container: 'border-danger bg-danger-subtle',
    icon: HelpCircle,
    iconClass: 'text-danger',
  },
  cancelled: {
    container: 'border-ink-400 bg-surface-muted',
    icon: XCircle,
    iconClass: 'text-ink-600',
  },
}

interface CheckInResultCardProps {
  state: CheckInState
  title: string
  description?: string
}

function CheckInResultCard({ state, title, description }: CheckInResultCardProps) {
  const { container, icon: Icon, iconClass } = RESULT_STYLES[state]

  return (
    <div
      role="status"
      aria-live="polite"
      data-state={state}
      className={cn(
        'flex flex-col items-center gap-2 rounded-xl border-2 px-6 py-6 text-center',
        container,
      )}
    >
      <Icon size={32} strokeWidth={2} aria-hidden="true" className={iconClass} />
      <p className="text-base font-bold text-ink-900">{title}</p>
      {description && <p className="text-xs text-ink-600">{description}</p>}
    </div>
  )
}

const DUPLICATE_WINDOW_MS = 2000
const FRAME_KINDS = new Set(['NotFoundException', 'ChecksumException', 'FormatException'])

function isFrameError(error: unknown): boolean {
  const getKind = (error as { getKind?: unknown } | null)?.getKind
  return typeof getKind === 'function' && FRAME_KINDS.has((getKind as () => string).call(error))
}

type HolderMode = 'qr' | 'camera'

interface CheckInHolderProps {
  eventId: number
  s: CheckInStrings
  onScan: (code: string) => void
}

function CheckInHolder({ eventId, s, onScan }: CheckInHolderProps) {
  const [mode, setMode] = useState<HolderMode>('qr')

  return (
    <div className="flex flex-col gap-3">
      <div role="group" aria-label={s.scanTitle} className="flex gap-2">
        {(['qr', 'camera'] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => setMode(value)}
            className={cn(
              'inline-flex cursor-pointer items-center rounded-full border-2 px-4 py-2 text-sm font-semibold transition-colors focus-visible:shadow-focus-ring focus-visible:outline-none',
              mode === value
                ? 'border-brand bg-brand-subtle text-brand'
                : 'border-border-subtle text-ink-600',
            )}
          >
            {value === 'qr' ? s.modeQr : s.modeCamera}
          </button>
        ))}
      </div>
      {mode === 'qr' ? (
        <QrPanel key={eventId} eventId={eventId} s={s} />
      ) : (
        <CameraPanel s={s} onScan={onScan} />
      )}
    </div>
  )
}

interface QrPanelProps {
  eventId: number
  s: CheckInStrings
}

function QrPanel({ eventId, s }: QrPanelProps) {
  const origin = window.location.origin
  const [dataUrl, setDataUrl] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    toDataURL(`${origin}/org/events/${eventId}/check-in`, {
      margin: 1,
      width: 512,
      errorCorrectionLevel: 'M',
      color: { dark: '#1a1208', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url)
      })
      .catch(() => undefined)
    return () => {
      cancelled = true
    }
  }, [eventId, origin])

  return (
    <div className="flex aspect-video flex-col items-center justify-center gap-3 rounded-md bg-ink-900 p-6">
      {dataUrl ? (
        <>
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <div className="aspect-square h-full max-w-full rounded-lg bg-white p-3">
              <img src={dataUrl} alt={s.qrAlt} className="h-full w-full object-contain" />
            </div>
          </div>
          <p className="text-xs text-white/80">{s.qrCaption}</p>
        </>
      ) : (
        <>
          <ScanLine aria-hidden="true" className="size-10 text-white" />
          <p className="text-xs text-white/80">{s.cameraHint}</p>
        </>
      )}
    </div>
  )
}

interface CameraPanelProps {
  s: CheckInStrings
  onScan: (code: string) => void
}

function CameraPanel({ s, onScan }: CameraPanelProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const onScanRef = useRef(onScan)
  const [cameraFailed, setCameraFailed] = useState(false)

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
              lastCode = text
              lastAt = now
              if (!isDuplicate) onScanRef.current(text)
            } else if (error && !isFrameError(error)) {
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

  return (
    <div className="relative aspect-video overflow-hidden rounded-md bg-ink-900">
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        hidden={cameraFailed}
        className="absolute inset-0 h-full w-full object-cover"
      />
      {cameraFailed && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6">
          <ScanLine aria-hidden="true" className="size-10 text-white" />
          <p className="text-xs text-white/80">{s.cameraHint}</p>
        </div>
      )}
    </div>
  )
}

export function OrgEventCheckInPage() {
  const { locale } = useLocale()
  const s = checkInStrings[locale]
  const { id } = useParams()
  const organizations = useAsyncData(() => checkInService.myOrganizations(), [])
  const organization = organizations.data?.data[0]?.organization ?? null

  if (organizations.isLoading && !organizations.data) {
    return <Skeleton className="h-40 w-full rounded-lg" />
  }

  if (organizations.error) {
    return (
      <Alert tone="danger" title={s.loadFailed}>
        <Button variant="ghost" size="m" className="-ml-4" onClick={organizations.reload}>
          {s.retry}
        </Button>
      </Alert>
    )
  }

  if (!organization) {
    return (
      <div className="flex justify-center rounded-lg border-2 border-border-subtle px-6 py-12">
        <EmptyState
          icon={<Building />}
          title={s.noOrganizationTitle}
          description={s.noOrganizationText}
        />
      </div>
    )
  }

  return <CheckInWorkspace organizationId={organization.id} eventId={Number(id)} />
}

interface CheckInWorkspaceProps {
  organizationId: number
  eventId: number
}

function CheckInWorkspace({ organizationId, eventId }: CheckInWorkspaceProps) {
  const { locale } = useLocale()
  const s = checkInStrings[locale]
  const event = useAsyncData(() => fetchEvent(String(eventId)), [eventId])
  const { reload: reloadEvent } = event
  const statistics = useAsyncData(
    () => checkInService.statistics(organizationId, eventId),
    [organizationId, eventId],
  )
  const { reload: reloadStatistics } = statistics
  const [outcome, setOutcome] = useState<CheckInOutcome>({ kind: 'idle' })
  const [busy, setBusy] = useState(false)
  const [manualCode, setManualCode] = useState('')
  const busyRef = useRef(false)
  const lastTokenRef = useRef('')
  const [lastTicket, setLastTicket] = useState<{ id: number; code: string } | null>(null)
  const [pdfBusy, setPdfBusy] = useState(false)
  const [pdfFailed, setPdfFailed] = useState(false)
  const [pdfMessage, setPdfMessage] = useState<string | undefined>(undefined)

  const check = useCallback(
    async (token: string) => {
      if (busyRef.current) return
      busyRef.current = true
      lastTokenRef.current = token
      setBusy(true)
      try {
        const { data } = await checkInService.checkIn(organizationId, eventId, token)
        setLastTicket({ id: data.id, code: data.code })
        setOutcome({
          kind: 'result',
          state: 'success',
          title: s.successTitle,
          description: successDescription(data),
        })
        reloadStatistics()
      } catch (error) {
        setOutcome(outcomeOf(error, s))
      } finally {
        busyRef.current = false
        setBusy(false)
      }
    },
    [organizationId, eventId, s, reloadStatistics],
  )

  function handleManualSubmit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault()
    const code = manualCode.trim()
    if (!code) return
    setManualCode('')
    void check(code)
  }

  async function downloadPdf() {
    if (!lastTicket) return
    setPdfBusy(true)
    setPdfFailed(false)
    setPdfMessage(undefined)
    try {
      const blob = await checkInService.ticketPdf(lastTicket.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `ticket-${lastTicket.code}.pdf`
      document.body.appendChild(link)
      link.click()
      link.remove()
      URL.revokeObjectURL(url)
    } catch (error) {
      setPdfFailed(true)
      setPdfMessage(error instanceof ApiRequestError ? error.message : undefined)
    } finally {
      setPdfBusy(false)
    }
  }

  const eventTitle = event.data?.data.title ?? null
  const eyebrow = eventTitle ? `${s.eyebrow} · ${eventTitle.toUpperCase()}` : s.eyebrow
  const stats = statistics.data?.data
  const progress =
    stats && stats.issued > 0 ? Math.min(100, (stats.checked_in / stats.issued) * 100) : 0

  const heading = (
    <div className="flex flex-col gap-3">
      <p className="typo-overline text-text-muted uppercase">{eyebrow}</p>
      <h1 className="typo-h2 text-text-primary">{s.title}</h1>
    </div>
  )

  if (event.error && !event.data) {
    return (
      <section className="flex flex-col gap-6">
        {heading}
        <Alert tone="danger" title={s.loadFailed}>
          <Button variant="ghost" size="m" className="-ml-4" onClick={reloadEvent}>
            {s.retry}
          </Button>
        </Alert>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      {heading}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-4 rounded-lg border border-border-subtle bg-surface-raised p-5">
          <CheckInHolder eventId={eventId} s={s} onScan={check} />

          <p className="text-center text-xs text-ink-400">{s.manualHint}</p>

          <form onSubmit={handleManualSubmit} className="flex flex-col gap-3">
            <Input
              label={s.manualLabel}
              value={manualCode}
              onChange={(changeEvent) => setManualCode(changeEvent.target.value)}
              autoComplete="off"
              containerClassName="w-full"
            />
            <Button type="submit" variant="primary" fullWidth isLoading={busy}>
              <span className="inline-flex items-center gap-2 leading-none">
                <ScanLine aria-hidden="true" className="size-4" />
                {s.manualSubmit}
              </span>
            </Button>
          </form>
        </div>

        <div className="flex flex-col gap-4">
          {outcome.kind === 'idle' && (
            <div className="flex flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-border-subtle px-5 py-10 text-center">
              <p className="text-sm font-semibold text-ink-600">{s.placeholderTitle}</p>
              <p className="text-xs text-ink-400">{s.placeholderText}</p>
            </div>
          )}
          {outcome.kind === 'result' && (
            <CheckInResultCard
              state={outcome.state}
              title={outcome.title}
              description={outcome.description}
            />
          )}
          {outcome.kind === 'error' && (
            <Alert
              tone="danger"
              title={s.checkFailed}
              action={
                <Button
                  variant="ghost"
                  size="m"
                  className="-ml-4"
                  disabled={busy}
                  onClick={() => void check(lastTokenRef.current)}
                >
                  {s.retry}
                </Button>
              }
            >
              {outcome.message}
            </Alert>
          )}

          {statistics.error ? (
            <Alert tone="danger" title={s.loadFailed}>
              <Button variant="ghost" size="m" className="-ml-4" onClick={reloadStatistics}>
                {s.retry}
              </Button>
            </Alert>
          ) : stats ? (
            <div className="rounded-lg border border-border-subtle bg-surface-raised p-5">
              <p className="text-xs text-ink-600">{s.counterLabel}</p>
              <p className="typo-h2 font-bold text-brand">
                {stats.checked_in} / {stats.issued}
              </p>
              <div
                role="progressbar"
                aria-label={s.counterLabel}
                aria-valuemin={0}
                aria-valuemax={stats.issued}
                aria-valuenow={stats.checked_in}
                className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted"
              >
                <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : (
            <Skeleton className="h-28 w-full rounded-lg" />
          )}

          <div className="flex flex-col gap-3 rounded-lg border-2 border-dashed border-border-subtle p-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-ink-600">{s.pdfTempLabel}</p>
                <span className="rounded-full bg-surface-muted px-2 text-xs text-ink-400">
                  {s.pdfTempBadge}
                </span>
              </div>
              <Button
                variant="secondary"
                size="m"
                disabled={!lastTicket}
                isLoading={pdfBusy}
                onClick={() => void downloadPdf()}
                leadingIcon={<Download aria-hidden="true" />}
              >
                {s.pdfDownload}
              </Button>
            </div>
            {!lastTicket && <p className="text-xs text-ink-400">{s.pdfDisabledHint}</p>}
            {pdfFailed && (
              <Alert
                tone="danger"
                title={s.pdfFailed}
                action={
                  <Button
                    variant="ghost"
                    size="m"
                    className="-ml-4"
                    disabled={pdfBusy}
                    onClick={() => void downloadPdf()}
                  >
                    {s.retry}
                  </Button>
                }
              >
                {pdfMessage}
              </Alert>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
