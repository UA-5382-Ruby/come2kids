import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { toDataURL, type QRCodeToDataURLOptions } from 'qrcode'
import { AuthProvider } from '@/context'
import { i18n } from '@/i18n'
import { OrgEventCheckInPage } from '@/pages'
import { apiClient } from '@/services'

jest.mock('@zxing/browser', () => ({
  BrowserMultiFormatReader: jest.fn(),
}))

jest.mock('qrcode', () => ({
  toDataURL: jest.fn(),
}))

const toDataURLMock = jest.mocked(
  toDataURL as (text: string, options?: QRCodeToDataURLOptions) => Promise<string>,
)

type DecodeCallback = (
  result: { getText: () => string } | undefined,
  error: Error | undefined,
  controls: { stop: () => void },
) => void

let qrCalls = 0

const createObjectURLMock = jest.fn(() => 'blob:ticket-pdf')
const revokeObjectURLMock = jest.fn()
Object.assign(URL, { createObjectURL: createObjectURLMock, revokeObjectURL: revokeObjectURLMock })

const clickedAnchors: HTMLAnchorElement[] = []
jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
  this: HTMLAnchorElement,
) {
  clickedAnchors.push(this)
})

const membership = {
  role: 'owner',
  organization: { id: 3, slug: 'sonechko', status: 'approved', name: 'Сонечко', logo_url: null },
}

const eventTitle = 'Театр тіней «Світло»'
const statisticsUrl = '/api/v1/organizations/3/events/7/check_in_statistics'
const checkInsUrl = '/api/v1/organizations/3/events/7/check_ins'
const eventTicketsUrl = '/api/v1/organizations/3/events/7/tickets'
const lastTicketPdfUrl = '/api/v1/tickets/100/pdf'

interface Reply {
  status: number
  data: unknown
}

function json(data: unknown, status = 200): Reply {
  return { status, data }
}

const serverError: Reply = { status: 500, data: { code: 'UNKNOWN', message: 'Server error' } }
const conflictError: Reply = {
  status: 409,
  data: { code: 'CONFLICT', message: 'Ticket already used', details: [] },
}
const cancelledError: Reply = {
  status: 409,
  data: { code: 'INVALID_STATUS_TRANSITION', message: 'Ticket cancelled', details: [] },
}
const notFoundError: Reply = {
  status: 404,
  data: { code: 'NOT_FOUND', message: 'Ticket not found', details: [] },
}

let checkedIn = 48

function statisticsReply(): Reply {
  return json({
    data: {
      issued: 60,
      checked_in: checkedIn,
      remaining: 60 - checkedIn,
      cancelled: 0,
      attendance_rate: Math.round((checkedIn / 60) * 10000) / 100,
      by_ticket_type: [],
    },
  })
}

const seen: InternalAxiosRequestConfig[] = []
let routes: Record<string, (config: InternalAxiosRequestConfig) => Reply> = {}

function makeRoutes(): Record<string, (config: InternalAxiosRequestConfig) => Reply> {
  return {
    'GET /api/v1/organizations/my': () => json({ data: [membership] }),
    'GET /api/v1/events/7': () => json({ data: { id: 7, title: eventTitle } }),
    [`GET ${statisticsUrl}`]: () => statisticsReply(),
    [`POST ${checkInsUrl}`]: (config) => {
      const body = JSON.parse(String(config.data)) as { qr_token: string }
      checkedIn = 49
      return json(
        {
          data: {
            id: 100,
            code: body.qr_token,
            status: 'used',
            used_at: new Date().toISOString(),
            holder_name: 'Олена Коваль',
            ticket_type_name: 'Стандарт',
          },
        },
        201,
      )
    },
    [`GET ${lastTicketPdfUrl}`]: () => json(new Blob(['pdf'], { type: 'application/pdf' })),
  }
}

const adapter: AxiosAdapter = (config) => {
  seen.push(config)
  const key = `${(config.method ?? 'get').toUpperCase()} ${config.url ?? ''}`
  const handler = routes[key]
  if (!handler) {
    return Promise.reject(new AxiosError(`No mock for ${key}`, AxiosError.ERR_BAD_REQUEST, config))
  }
  const reply = handler(config)
  const response: AxiosResponse = {
    data: reply.data,
    status: reply.status,
    statusText: '',
    headers: new AxiosHeaders(),
    config,
  }
  if (reply.status < 200 || reply.status >= 300) {
    return Promise.reject(
      new AxiosError(
        `Request failed with status code ${reply.status}`,
        AxiosError.ERR_BAD_REQUEST,
        config,
        undefined,
        response,
      ),
    )
  }
  return Promise.resolve(response)
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/org/events/7/check-in']}>
        <Routes>
          <Route path="/org/events/:id/check-in" element={<OrgEventCheckInPage />} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  )
}

async function submitCode(code: string) {
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Код квитка'), code)
  await user.click(screen.getByRole('button', { name: 'Перевірити квиток' }))
  return user
}

function postedBody(): unknown {
  const config = seen.find((item) => item.url === checkInsUrl && item.method === 'post')
  return config ? JSON.parse(String(config.data)) : undefined
}

describe('OrgEventCheckInPage', () => {
  const originalAdapter = apiClient.defaults.adapter

  beforeEach(async () => {
    seen.length = 0
    clickedAnchors.length = 0
    createObjectURLMock.mockClear()
    revokeObjectURLMock.mockClear()
    checkedIn = 48
    qrCalls = 0
    localStorage.clear()
    routes = makeRoutes()
    apiClient.defaults.adapter = adapter
    toDataURLMock.mockReset()
    toDataURLMock.mockImplementation(async () => `data:image/png;base64,QR-${(qrCalls += 1)}`)
    jest.mocked(BrowserMultiFormatReader).mockReset()
    jest.mocked(BrowserMultiFormatReader).mockImplementation(
      () =>
        ({
          decodeFromVideoDevice: jest.fn().mockRejectedValue(new Error('camera unavailable')),
        }) as unknown as BrowserMultiFormatReader,
    )
    await act(() => i18n.changeLanguage('uk'))
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('renders the heading, idle placeholder, counter and the QR holder by default', async () => {
    const { container } = renderPage()

    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    expect(await screen.findByText(`CHECK-IN · ${eventTitle.toUpperCase()}`)).toBeInTheDocument()
    expect(screen.getByText('Результат перевірки з’явиться тут')).toBeInTheDocument()
    expect(screen.getByText('Відскануйте QR-код або введіть код квитка')).toBeInTheDocument()
    expect(await screen.findByText('48 / 60')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Відмічено на вході' })).toHaveAttribute(
      'aria-valuenow',
      '48',
    )

    const qrImage = await screen.findByRole('img', { name: 'QR-код для check-in цієї події' })
    expect(qrImage).toHaveAttribute('src', 'data:image/png;base64,QR-1')
    expect(
      screen.getByText('Відскануйте телефоном — відкриється check-in цієї події'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'QR-код' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'Камера' })).toHaveAttribute('aria-pressed', 'false')
    expect(container.querySelector('video')).not.toBeInTheDocument()
    expect(toDataURLMock).toHaveBeenCalledWith(`${window.location.origin}/org/events/7/check-in`, {
      margin: 1,
      width: 512,
      errorCorrectionLevel: 'M',
      color: { dark: '#1a1208', light: '#ffffff' },
    })
  })

  it('switches to camera mode and shows the fallback when the camera is unavailable', async () => {
    const user = userEvent.setup()
    const { container } = renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    await screen.findByRole('img', { name: 'QR-код для check-in цієї події' })

    await user.click(screen.getByRole('button', { name: 'Камера' }))

    expect(screen.getByRole('button', { name: 'Камера' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: 'QR-код' })).toHaveAttribute('aria-pressed', 'false')
    expect(
      screen.queryByRole('img', { name: 'QR-код для check-in цієї події' }),
    ).not.toBeInTheDocument()
    expect(await screen.findByText('Наведіть камеру на QR-код квитка')).toBeInTheDocument()
    const video = container.querySelector('video')
    expect(video).toBeInTheDocument()
    expect(video).not.toBeVisible()
    expect(jest.mocked(BrowserMultiFormatReader)).toHaveBeenCalled()
    expect(screen.getByLabelText('Код квитка')).toBeInTheDocument()
  })

  it('regenerates the QR when switching back from camera mode', async () => {
    const user = userEvent.setup()
    renderPage()
    const initial = await screen.findByRole('img', { name: 'QR-код для check-in цієї події' })
    expect(initial).toHaveAttribute('src', 'data:image/png;base64,QR-1')

    await user.click(screen.getByRole('button', { name: 'Камера' }))
    await screen.findByText('Наведіть камеру на QR-код квитка')
    await user.click(screen.getByRole('button', { name: 'QR-код' }))

    const regenerated = await screen.findByRole('img', { name: 'QR-код для check-in цієї події' })
    expect(regenerated).toHaveAttribute('src', 'data:image/png;base64,QR-2')
    expect(toDataURLMock).toHaveBeenCalledTimes(2)
  })

  it('keeps the page usable with the camera-hint fallback when QR generation fails', async () => {
    toDataURLMock.mockRejectedValueOnce(new Error('canvas unavailable'))
    renderPage()

    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    expect(await screen.findByText('Наведіть камеру на QR-код квитка')).toBeInTheDocument()
    expect(
      screen.queryByRole('img', { name: 'QR-код для check-in цієї події' }),
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText('Код квитка')).toBeInTheDocument()
  })

  it('checks in a ticket decoded by the camera', async () => {
    const stop = jest.fn()
    let decodeCallback: DecodeCallback
    jest.mocked(BrowserMultiFormatReader).mockImplementation(
      () =>
        ({
          decodeFromVideoDevice: jest
            .fn()
            .mockImplementation((_id, _video, callback: DecodeCallback) => {
              decodeCallback = callback
              return Promise.resolve({ stop })
            }),
        }) as unknown as BrowserMultiFormatReader,
    )
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    await user.click(screen.getByRole('button', { name: 'Камера' }))
    await waitFor(() => expect(decodeCallback).toBeDefined())

    act(() => decodeCallback({ getText: () => 'QR-CAMERA-1' }, undefined, { stop }))

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'success')
    expect(postedBody()).toEqual({ qr_token: 'QR-CAMERA-1' })
    expect(await screen.findByText('49 / 60')).toBeInTheDocument()
  })

  it('checks in a manual code, shows the success card and refreshes the counter', async () => {
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    await submitCode('QR-TOKEN-1')

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'success')
    expect(result).toHaveTextContent('Вхід дозволено')
    expect(result).toHaveTextContent('Олена Коваль · Стандарт')
    expect(await screen.findByText('49 / 60')).toBeInTheDocument()
    expect(postedBody()).toEqual({ qr_token: 'QR-TOKEN-1' })
    expect(screen.getByLabelText('Код квитка')).toHaveValue('')
  })

  it('shows the used state for a 409 CONFLICT', async () => {
    routes[`POST ${checkInsUrl}`] = () => conflictError
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    await submitCode('QR-TOKEN-1')

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'used')
    expect(result).toHaveTextContent('Квиток уже використано')
    expect(result).toHaveTextContent(/Відмічено сьогодні о \d{2}:\d{2}/)
    expect(screen.getByText('48 / 60')).toBeInTheDocument()
  })

  it('shows the cancelled state for a 409 INVALID_STATUS_TRANSITION', async () => {
    routes[`POST ${checkInsUrl}`] = () => cancelledError
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    await submitCode('QR-TOKEN-1')

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'cancelled')
    expect(result).toHaveTextContent('Квиток скасовано')
    expect(result).toHaveTextContent('Подію або квиток скасовано, вхід неможливий')
  })

  it('shows the not_found state for a 404', async () => {
    routes[`POST ${checkInsUrl}`] = () => notFoundError
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    await submitCode('QR-TOKEN-1')

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'not_found')
    expect(result).toHaveTextContent('Квиток не знайдено')
    expect(result).toHaveTextContent('Перевірте код і спробуйте ще раз')
  })

  it('shows a danger alert with retry for other errors and recovers on retry', async () => {
    let calls = 0
    const successHandler = routes[`POST ${checkInsUrl}`]
    routes[`POST ${checkInsUrl}`] = (config) => {
      calls += 1
      return calls === 1 ? serverError : successHandler(config)
    }
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    const user = await submitCode('QR-TOKEN-1')

    expect(await screen.findByText('Не вдалося перевірити квиток')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    const result = await screen.findByRole('status')
    expect(result).toHaveAttribute('data-state', 'success')
    expect(await screen.findByText('49 / 60')).toBeInTheDocument()
  })

  it('shows an alert and retries when the statistics fail to load', async () => {
    let calls = 0
    routes[`GET ${statisticsUrl}`] = () => {
      calls += 1
      return calls === 1 ? serverError : statisticsReply()
    }
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    expect(await screen.findByText('Не вдалося завантажити дані')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('48 / 60')).toBeInTheDocument()
  })

  it('retries when the organization list fails to load', async () => {
    let calls = 0
    routes['GET /api/v1/organizations/my'] = () => {
      calls += 1
      return calls === 1 ? serverError : json({ data: [membership] })
    }
    const user = userEvent.setup()
    renderPage()

    const retry = await screen.findByRole('button', { name: 'Спробувати ще раз' })
    await user.click(retry)

    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
  })

  it('shows an empty state when the user has no organization', async () => {
    routes['GET /api/v1/organizations/my'] = () => json({ data: [] })
    renderPage()

    expect(await screen.findByText('Організації ще немає')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument()
  })

  it('renders the temporary PDF block with a temp badge under the counter', async () => {
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })

    expect(await screen.findByText('PDF-квиток (тимчасово)')).toBeInTheDocument()
    expect(screen.getByText('temp')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Завантажити PDF' })).toBeInTheDocument()
  })

  it('disables the PDF button and shows a hint until a check-in succeeds', async () => {
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    await screen.findByText('48 / 60')

    expect(screen.getByRole('button', { name: 'Завантажити PDF' })).toBeDisabled()
    expect(screen.getByText('Доступно після успішної перевірки квитка')).toBeInTheDocument()
    expect(seen.some((item) => item.url === eventTicketsUrl)).toBe(false)
  })

  it('downloads the PDF of the last checked ticket', async () => {
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    await submitCode('QR-TOKEN-1')
    await screen.findByText('49 / 60')

    const button = screen.getByRole('button', { name: 'Завантажити PDF' })
    expect(button).toBeEnabled()
    expect(screen.queryByText('Доступно після успішної перевірки квитка')).not.toBeInTheDocument()

    await user.click(button)

    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(1))
    expect(createObjectURLMock).toHaveBeenCalledWith(expect.any(Blob))
    const anchor = clickedAnchors.find((item) => item.download === 'ticket-QR-TOKEN-1.pdf')
    expect(anchor).toBeDefined()
    expect(anchor?.getAttribute('href')).toBe('blob:ticket-pdf')
    expect(revokeObjectURLMock).toHaveBeenCalledWith('blob:ticket-pdf')
    expect(seen.some((item) => item.url === eventTicketsUrl)).toBe(false)
  })

  it('shows a danger alert with retry when the PDF request is forbidden and recovers', async () => {
    let calls = 0
    routes[`GET ${lastTicketPdfUrl}`] = () => {
      calls += 1
      return calls === 1
        ? { status: 403, data: { code: 'FORBIDDEN', message: 'Доступ заборонено' } }
        : json(new Blob(['pdf'], { type: 'application/pdf' }))
    }
    const user = userEvent.setup()
    renderPage()
    await screen.findByRole('heading', { level: 1, name: 'Вхід на подію' })
    await submitCode('QR-TOKEN-1')
    await screen.findByText('49 / 60')

    await user.click(screen.getByRole('button', { name: 'Завантажити PDF' }))

    expect(await screen.findByText('Не вдалося завантажити PDF')).toBeInTheDocument()
    expect(screen.getByText('Доступ заборонено')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    await waitFor(() => expect(createObjectURLMock).toHaveBeenCalledTimes(1))
    expect(screen.queryByText('Не вдалося завантажити PDF')).not.toBeInTheDocument()
    expect(clickedAnchors.some((item) => item.download === 'ticket-QR-TOKEN-1.pdf')).toBe(true)
  })
})
