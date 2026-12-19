import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { BrowserMultiFormatReader } from '@zxing/browser'

import { ScanPanel } from '@/components'

jest.mock('@zxing/browser')

type DecodeCallback = (
  result: { getText: () => string } | undefined,
  error: Error | undefined,
  controls: { stop: () => void },
) => void

const decodeMock = jest.fn()
const flush = () =>
  act(async () => {
    for (let i = 0; i < 5; i++) await Promise.resolve()
  })
const frameError = (kind: string, name = 'Mangled') =>
  Object.assign(new Error(kind), { name, getKind: () => kind })
const stop = jest.fn()
let callback: DecodeCallback

const labels = {
  title: 'Сканування',
  manualLabel: 'Код квитка',
  manualSubmitLabel: 'Перевірити',
  cameraErrorLabel: 'Немає доступу до камери',
}

function renderPanel(onScan = jest.fn()) {
  render(<ScanPanel {...labels} onScan={onScan} />)
  return onScan
}

beforeEach(() => {
  jest.useFakeTimers()
  jest.clearAllMocks()
  decodeMock.mockImplementation((_id, _el, cb: DecodeCallback) => {
    callback = cb
    return Promise.resolve({ stop })
  })
  jest
    .mocked(BrowserMultiFormatReader)
    .mockImplementation(
      () => ({ decodeFromVideoDevice: decodeMock }) as unknown as BrowserMultiFormatReader,
    )
})

afterEach(() => {
  jest.useRealTimers()
})

describe('ScanPanel', () => {
  it('starts the camera scan and stops it on unmount', async () => {
    const { unmount } = render(<ScanPanel {...labels} onScan={jest.fn()} />)
    await flush()
    expect(decodeMock).toHaveBeenCalledWith(
      undefined,
      expect.any(HTMLVideoElement),
      expect.any(Function),
    )
    unmount()
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('stops the scan when unmounted before the camera promise resolves', async () => {
    let resolve!: (controls: { stop: () => void }) => void
    decodeMock.mockImplementation(
      () =>
        new Promise((r) => {
          resolve = r
        }),
    )
    const { unmount } = render(<ScanPanel {...labels} onScan={jest.fn()} />)
    await flush()
    unmount()
    expect(stop).not.toHaveBeenCalled()
    await act(async () => resolve({ stop }))
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('calls onScan with a decoded code and debounces identical codes', async () => {
    const onScan = renderPanel()
    await flush()
    const result = { getText: () => 'TICKET-1' }
    act(() => callback(result, undefined, { stop }))
    act(() => callback(result, undefined, { stop }))
    expect(onScan).toHaveBeenCalledTimes(1)
    expect(onScan).toHaveBeenCalledWith('TICKET-1')

    act(() => callback({ getText: () => 'TICKET-2' }, undefined, { stop }))
    expect(onScan).toHaveBeenCalledTimes(2)

    act(() => {
      jest.advanceTimersByTime(2500)
    })
    act(() => callback(result, undefined, { stop }))
    expect(onScan).toHaveBeenCalledTimes(3)
  })

  it('ignores per-frame "no code found" errors', async () => {
    renderPanel()
    await flush()
    for (const kind of ['NotFoundException', 'ChecksumException', 'FormatException']) {
      act(() => callback(undefined, frameError(kind), { stop }))
    }
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('classifies frame errors by getKind(), not by the (minifiable) name', async () => {
    renderPanel()
    await flush()
    const nameOnly = Object.assign(new Error('x'), { name: 'NotFoundException' })
    act(() => callback(undefined, nameOnly, { stop }))
    expect(screen.getByRole('alert')).toHaveTextContent('Немає доступу до камери')
  })

  it('keeps a code suppressed while it stays in view (sliding debounce)', async () => {
    const onScan = renderPanel()
    await flush()
    const result = { getText: () => 'HELD' }
    act(() => callback(result, undefined, { stop }))
    for (let i = 0; i < 3; i++) {
      act(() => {
        jest.advanceTimersByTime(1500)
      })
      act(() => callback(result, undefined, { stop }))
    }
    expect(onScan).toHaveBeenCalledTimes(1)
    act(() => {
      jest.advanceTimersByTime(2100)
    })
    act(() => callback(result, undefined, { stop }))
    expect(onScan).toHaveBeenCalledTimes(2)
  })

  it('hides the video once the camera has failed', async () => {
    const { container } = render(<ScanPanel {...labels} onScan={jest.fn()} />)
    await flush()
    expect(container.querySelector('video')).toBeVisible()
    act(() => callback(undefined, new Error('boom'), { stop }))
    expect(container.querySelector('video')).not.toBeVisible()
  })

  it('shows the camera error but keeps the manual form when access is denied', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    decodeMock.mockRejectedValue(new Error('denied'))
    const onScan = renderPanel()
    expect(await screen.findByRole('alert')).toHaveTextContent('Немає доступу до камери')
    await user.type(screen.getByLabelText('Код квитка'), 'ABC')
    await user.click(screen.getByRole('button', { name: 'Перевірити' }))
    expect(onScan).toHaveBeenCalledWith('ABC')
  })

  it('shows the camera error on a fatal decode error', async () => {
    renderPanel()
    await flush()
    act(() => callback(undefined, new Error('boom'), { stop }))
    expect(screen.getByRole('alert')).toHaveTextContent('Немає доступу до камери')
  })

  it('stops the scanner so the camera is released on a fatal decode error', async () => {
    renderPanel()
    await flush()
    expect(stop).not.toHaveBeenCalled()
    act(() => callback(undefined, new Error('boom'), { stop }))
    expect(stop).toHaveBeenCalled()
  })

  it('stops the scanner via callback controls when it fails before the decode promise resolves', async () => {
    let resolve!: (controls: { stop: () => void }) => void
    decodeMock.mockImplementation((_id, _el, cb: DecodeCallback) => {
      callback = cb
      return new Promise((r) => {
        resolve = r
      })
    })
    renderPanel()
    await flush()
    act(() => callback(undefined, new Error('boom'), { stop }))
    expect(stop).toHaveBeenCalledTimes(1)
    await act(async () => resolve({ stop }))
  })

  it('submits trimmed manual input and clears it', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const onScan = renderPanel()
    const input = screen.getByLabelText('Код квитка')
    await user.type(input, '  XYZ  {enter}')
    expect(onScan).toHaveBeenCalledWith('XYZ')
    expect(input).toHaveValue('')
  })

  it('does not submit empty or whitespace-only input', async () => {
    const user = userEvent.setup({ advanceTimers: jest.advanceTimersByTime })
    const onScan = renderPanel()
    await user.click(screen.getByRole('button', { name: 'Перевірити' }))
    await user.type(screen.getByLabelText('Код квитка'), '   {enter}')
    expect(onScan).not.toHaveBeenCalled()
  })
})
