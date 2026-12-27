import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ActiveOrganizationProvider, useActiveOrganization } from '@/context'
import { ACTIVE_ORGANIZATION_STORAGE_KEY } from '@/context/active-organization-storage'
import { organizationService } from '@/services'
import type { MyOrganization } from '@/types'

jest.mock('@/services', () => {
  const actual = jest.requireActual<typeof import('@/services')>('@/services')
  return { ...actual, organizationService: { ...actual.organizationService, listMine: jest.fn() } }
})

const listMine = jest.mocked(organizationService.listMine)

function membership(id: number, role: MyOrganization['role']): MyOrganization {
  return {
    role,
    organization: {
      id,
      slug: `org-${id}`,
      status: 'approved',
      name: `Org ${id}`,
      logo_url: null,
    },
  }
}

function Probe() {
  const { memberships, active, role, isLoading, isFetching, isError, refetch, setActive } =
    useActiveOrganization()
  return (
    <div>
      <p data-testid="state">
        {isLoading ? 'loading' : isError ? 'error' : isFetching ? 'fetching' : 'ready'}
      </p>
      <p data-testid="count">{memberships.length}</p>
      <p data-testid="active">{active ? active.organization.id : 'none'}</p>
      <p data-testid="role">{role ?? 'none'}</p>
      <button type="button" onClick={refetch}>
        refetch
      </button>
      <button type="button" onClick={() => setActive(30)}>
        pick-30
      </button>
      <button type="button" onClick={() => setActive(20)}>
        pick-20
      </button>
    </div>
  )
}

function renderProvider() {
  return render(
    <ActiveOrganizationProvider>
      <Probe />
    </ActiveOrganizationProvider>,
  )
}

function deferred<T>() {
  let resolve!: (value: T) => void
  let reject!: (reason: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

describe('ActiveOrganizationProvider', () => {
  beforeEach(() => {
    localStorage.clear()
    localStorage.setItem('access_token', 'token-1')
    listMine.mockReset()
  })

  it('has no active organization for a user without memberships', async () => {
    listMine.mockResolvedValue({ data: [] })
    renderProvider()

    expect(screen.getByTestId('state')).toHaveTextContent('loading')
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'))
    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('active')).toHaveTextContent('none')
    expect(screen.getByTestId('role')).toHaveTextContent('none')
  })

  it('activates the only membership with its role', async () => {
    listMine.mockResolvedValue({ data: [membership(10, 'manager')] })
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('10'))
    expect(screen.getByTestId('role')).toHaveTextContent('manager')
  })

  it('prefers an owned organization when several exist and nothing is stored', async () => {
    listMine.mockResolvedValue({
      data: [membership(10, 'manager'), membership(20, 'owner'), membership(30, 'manager')],
    })
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'))
    expect(screen.getByTestId('active')).toHaveTextContent('20')
    expect(screen.getByTestId('role')).toHaveTextContent('owner')
  })

  it('restores the persisted choice and persists a new one', async () => {
    localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '30')
    listMine.mockResolvedValue({
      data: [membership(10, 'manager'), membership(20, 'owner'), membership(30, 'manager')],
    })
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('30'))
    await userEvent.click(screen.getByRole('button', { name: 'pick-20' }))
    expect(screen.getByTestId('active')).toHaveTextContent('20')
    expect(localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY)).toBe('20')
  })

  it('falls back when the persisted organization is not in the list', async () => {
    localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, '99')
    listMine.mockResolvedValue({ data: [membership(10, 'manager'), membership(20, 'owner')] })
    renderProvider()

    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('20'))
  })

  it('applies a chosen id once a refetch brings it into the list', async () => {
    listMine.mockResolvedValueOnce({ data: [membership(20, 'owner')] })
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('20'))

    await userEvent.click(screen.getByRole('button', { name: 'pick-30' }))
    expect(screen.getByTestId('active')).toHaveTextContent('20')

    listMine.mockResolvedValueOnce({ data: [membership(20, 'owner'), membership(30, 'manager')] })
    await userEvent.click(screen.getByRole('button', { name: 'refetch' }))
    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('30'))
  })

  it('reports a failed first load and recovers on refetch', async () => {
    listMine.mockRejectedValueOnce(new Error('offline'))
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('error'))

    listMine.mockResolvedValueOnce({ data: [membership(10, 'owner')] })
    await userEvent.click(screen.getByRole('button', { name: 'refetch' }))
    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('10'))
    expect(screen.getByTestId('state')).toHaveTextContent('ready')
  })

  it('keeps the list when a refetch fails', async () => {
    listMine.mockResolvedValueOnce({ data: [membership(10, 'owner')] })
    renderProvider()
    await waitFor(() => expect(screen.getByTestId('active')).toHaveTextContent('10'))

    listMine.mockRejectedValueOnce(new Error('offline'))
    await userEvent.click(screen.getByRole('button', { name: 'refetch' }))
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('ready'))
    expect(screen.getByTestId('active')).toHaveTextContent('10')
  })

  it('ignores a response that finishes after logout', async () => {
    const pending = deferred<{ data: MyOrganization[] }>()
    listMine.mockReturnValueOnce(pending.promise)
    renderProvider()

    localStorage.removeItem('access_token')
    await act(async () => {
      pending.resolve({ data: [membership(10, 'owner')] })
      await pending.promise
    })

    expect(screen.getByTestId('count')).toHaveTextContent('0')
    expect(screen.getByTestId('active')).toHaveTextContent('none')
    expect(screen.getByTestId('state')).toHaveTextContent('loading')
  })

  it('ignores a response of the previous session after another login', async () => {
    const pending = deferred<{ data: MyOrganization[] }>()
    listMine.mockReturnValueOnce(pending.promise)
    renderProvider()

    localStorage.setItem('access_token', 'token-2')
    await act(async () => {
      pending.resolve({ data: [membership(10, 'owner')] })
      await pending.promise
    })

    expect(screen.getByTestId('count')).toHaveTextContent('0')
  })

  it('ignores a failure that finishes after logout', async () => {
    const pending = deferred<{ data: MyOrganization[] }>()
    listMine.mockReturnValueOnce(pending.promise)
    renderProvider()

    localStorage.removeItem('access_token')
    await act(async () => {
      pending.reject(new Error('offline'))
      await pending.promise.catch(() => undefined)
    })

    expect(screen.getByTestId('state')).toHaveTextContent('loading')
  })

  it('drops the response of an unmounted provider', async () => {
    const pending = deferred<{ data: MyOrganization[] }>()
    listMine.mockReturnValueOnce(pending.promise)
    const { unmount } = renderProvider()
    const signal = listMine.mock.calls[0][0]?.signal

    unmount()

    expect(signal?.aborted).toBe(true)
  })
})

describe('useActiveOrganization', () => {
  it('throws outside of the provider', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(() => render(<Probe />)).toThrow(/ActiveOrganizationProvider/)
    spy.mockRestore()
  })
})
