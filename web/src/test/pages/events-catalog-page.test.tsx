import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes, useLocation, useSearchParams } from 'react-router-dom'
import {
  AxiosError,
  AxiosHeaders,
  type AxiosAdapter,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { AuthProvider } from '@/context'
import { i18n } from '@/i18n'
import { EventsCatalogPage } from '@/pages'
import { AppRouter } from '@/routes'
import { apiClient } from '@/services'

jest.setTimeout(15000)

const futureDate = new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString()

function makeItem(id: number, overrides: Record<string, unknown> = {}) {
  return {
    id,
    title: `Подія ${id}`,
    time_zone: 'Europe/Kyiv',
    location_type: 'offline',
    address: 'вул. Хрещатик, 1',
    city: 'Київ',
    online_url: null,
    banner_url: null,
    status: 'published',
    reviews_count: 23,
    average_rating: 4.8,
    start_at: futureDate,
    end_at: futureDate,
    finished: false,
    category: { id: 1, slug: 'teatr', name: 'Театр' },
    organization: {
      id: 3,
      slug: 'svitlo',
      name: 'Театр «Світло»',
      city: 'Київ',
      logo_url: null,
      reviews_count: 10,
      average_rating: 4.9,
    },
    ...overrides,
  }
}

const pageOne = {
  data: [makeItem(101), makeItem(102), makeItem(103)],
  pagination: { page: 1, pageSize: 6, totalCount: 12, totalPages: 2 },
}
const pageTwo = {
  data: [makeItem(201), makeItem(202), makeItem(203)],
  pagination: { page: 2, pageSize: 6, totalCount: 12, totalPages: 2 },
}
const emptyPage = {
  data: [],
  pagination: { page: 1, pageSize: 6, totalCount: 0, totalPages: 1 },
}
const categoriesReply = {
  data: [
    { id: 1, slug: 'teatr', name: 'Театр', events_count: 5 },
    { id: 2, slug: 'workshops', name: 'Майстер-класи', events_count: 7 },
  ],
}

interface Reply {
  status: number
  data: unknown
}

function json(data: unknown, status = 200): Reply {
  return { status, data }
}

const serverError: Reply = {
  status: 500,
  data: { code: 'BAD_REQUEST', message: 'Invalid query parameters.' },
}

const seen: InternalAxiosRequestConfig[] = []
let routes: Record<string, (config: InternalAxiosRequestConfig) => Reply> = {}
let pendingEvents = false

function makeRoutes(): Record<string, (config: InternalAxiosRequestConfig) => Reply> {
  return {
    'GET /api/v1/events': (config) => {
      if (config.params?.q === 'нічого') return json(emptyPage)
      return json(config.params?.page === 2 ? pageTwo : pageOne)
    },
    'GET /api/v1/categories': () => json(categoriesReply),
  }
}

const adapter: AxiosAdapter = (config) => {
  seen.push(config)
  const key = `${(config.method ?? 'get').toUpperCase()} ${config.url ?? ''}`
  if (pendingEvents && config.url === '/api/v1/events') {
    return new Promise<AxiosResponse>(() => undefined)
  }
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

function UrlProbe() {
  const [params] = useSearchParams()
  return <div data-testid="url">{params.toString()}</div>
}

function LocationProbe() {
  const location = useLocation()
  return <div data-testid="pathname">{location.pathname}</div>
}

function renderCatalog(initialEntry = '/') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/" element={<EventsCatalogPage />} />
        <Route path="/events/:id" element={<div>event details page</div>} />
      </Routes>
      <UrlProbe />
    </MemoryRouter>,
  )
}

function renderApp(initialEntry: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialEntry]}>
        <AppRouter user={null} />
        <LocationProbe />
      </MemoryRouter>
    </AuthProvider>,
  )
}

function eventsConfigs(): InternalAxiosRequestConfig[] {
  return seen.filter((config) => config.url === '/api/v1/events' && config.method === 'get')
}

function lastEventsParams(): Record<string, unknown> {
  const configs = eventsConfigs()
  return (configs[configs.length - 1]?.params ?? {}) as Record<string, unknown>
}

function urlParams(): URLSearchParams {
  return new URLSearchParams(screen.getByTestId('url').textContent ?? '')
}

async function waitForCards() {
  await screen.findByText('Подія 101')
}

describe('EventsCatalogPage', () => {
  const originalAdapter = apiClient.defaults.adapter

  beforeEach(async () => {
    seen.length = 0
    pendingEvents = false
    routes = makeRoutes()
    apiClient.defaults.adapter = adapter
    localStorage.clear()
    await i18n.changeLanguage('uk')
  })

  afterEach(() => {
    apiClient.defaults.adapter = originalAdapter
  })

  it('renders the filled catalog at / with the exact default query contract', async () => {
    renderCatalog()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Події для дітей поруч із вами' }),
    ).toBeInTheDocument()
    expect(screen.getByText('каталог подій')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Майстер-класи, вистави, гуртки й табори від перевірених організацій. Оберіть дату, місто й формат.',
      ),
    ).toBeInTheDocument()
    expect(await screen.findByText('Знайдено 12 подій')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Детальніше' })).toHaveLength(3)
    const ratings = screen.getAllByRole('img', { name: 'Рейтинг' })
    expect(ratings).toHaveLength(3)
    ratings.forEach((rating) => expect(rating).toHaveTextContent('4.8 (23 відгуки)'))

    expect(lastEventsParams()).toEqual({
      page: 1,
      pageSize: 6,
      sort: 'date',
      direction: 'asc',
      locale: 'uk',
    })
  })

  it('sends every filter exactly as the controller expects', async () => {
    renderCatalog(
      '/?q=театр&category=2&city=Київ&from=2026-12-20&to=2026-12-31&format=online&sort=created&page=2',
    )

    await screen.findByText('Подія 201')
    expect(lastEventsParams()).toEqual({
      page: 2,
      pageSize: 6,
      sort: 'created',
      direction: 'desc',
      locale: 'uk',
      q: 'театр',
      category_id: 2,
      city: 'Київ',
      date_from: '2026-12-20',
      date_to: '2026-12-31',
      location_type: 'online',
    })
  })

  it('renders category counters as numbers from the API field', async () => {
    renderCatalog()
    await waitForCards()

    const chips = screen.getByRole('group', { name: 'Категорії подій' })
    expect(chips).toHaveClass('flex-nowrap')
    expect(screen.getByRole('button', { name: /Театр/ })).toHaveTextContent('5')
    expect(screen.getByRole('button', { name: /Майстер-класи/ })).toHaveTextContent('7')
    expect(screen.getByRole('button', { name: /Усі/ })).toHaveTextContent('12')
    expect(screen.queryByText('NaN')).not.toBeInTheDocument()
  })

  it('guards missing counters: zero categories are hidden and the total stays numeric', async () => {
    routes['GET /api/v1/categories'] = () =>
      json({ data: [{ id: 1, slug: 'teatr', name: 'Театр' }] })

    renderCatalog()
    await waitForCards()

    expect(screen.queryByRole('button', { name: /Театр/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Усі/ })).toHaveTextContent('0')
    expect(screen.queryByText('NaN')).not.toBeInTheDocument()
  })

  it('shows the empty state with the accent reset and clears every filter', async () => {
    const user = userEvent.setup()
    renderCatalog('/?q=нічого&category=1&city=Київ&sort=created&page=2')

    expect(await screen.findByText('Нічого не знайдено')).toBeInTheDocument()
    expect(
      screen.getByText('Спробуйте інший запит, ширший діапазон дат або інше місто.'),
    ).toBeInTheDocument()
    const reset = screen.getByRole('button', { name: 'Скинути фільтри' })
    expect(reset).toHaveClass('bg-bg-accent')

    await user.click(reset)

    await waitForCards()
    expect(urlParams().toString()).toBe('')
    expect(lastEventsParams()).toEqual({
      page: 1,
      pageSize: 6,
      sort: 'date',
      direction: 'asc',
      locale: 'uk',
    })
  })

  it('shows skeleton cards while loading', async () => {
    pendingEvents = true
    renderCatalog()

    const skeleton = await screen.findByLabelText('Завантаження подій')
    expect(skeleton).toHaveAttribute('aria-busy', 'true')
    expect(screen.queryByText('Подія 101')).not.toBeInTheDocument()
  })

  it('shows an error alert and repeats the request on retry', async () => {
    const user = userEvent.setup()
    let calls = 0
    routes['GET /api/v1/events'] = (config) => {
      calls += 1
      if (calls === 1) return serverError
      return json(config.params?.page === 2 ? pageTwo : pageOne)
    }

    renderCatalog()

    const retry = await screen.findByRole('button', { name: 'Спробувати ще раз' })
    expect(screen.getByRole('alert')).toHaveTextContent('Не вдалося завантажити')

    await user.click(retry)

    await waitForCards()
    expect(calls).toBe(2)
  })

  it('uses compact pagination and requests the next page', async () => {
    const user = userEvent.setup()
    renderCatalog()
    await waitForCards()

    expect(screen.getByText('1 / 2')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Сторінка 2' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Наступна сторінка' }))

    await screen.findByText('Подія 201')
    expect(lastEventsParams().page).toBe(2)
    expect(urlParams().get('page')).toBe('2')
    expect(screen.getByText('2 / 2')).toBeInTheDocument()
  })

  it('resets page to 1 when a filter changes', async () => {
    const user = userEvent.setup()
    renderCatalog('/?page=2')
    await screen.findByText('Подія 201')

    await user.selectOptions(screen.getByRole('combobox', { name: 'Місто' }), 'Київ')

    await waitFor(() => {
      expect(lastEventsParams().city).toBe('Київ')
    })
    expect(lastEventsParams().page).toBe(1)
    expect(urlParams().get('page')).toBeNull()
  })

  it('navigates to /events/:id from a card', async () => {
    const user = userEvent.setup()
    renderCatalog()
    await waitForCards()

    const link = screen.getAllByRole('link', { name: 'Детальніше' })[0]
    expect(link).toHaveAttribute('href', '/events/101')

    await user.click(link)

    expect(screen.getByText('event details page')).toBeInTheDocument()
  })

  it('serves the catalog at /events without redirecting', async () => {
    renderApp('/events')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Події для дітей поруч із вами' }),
    ).toBeInTheDocument()
    expect(screen.getByTestId('pathname').textContent).toBe('/events')
  })

  it('switches the shell and catalog copy to en via the language switcher', async () => {
    const user = userEvent.setup()
    renderApp('/')

    await screen.findByRole('heading', { level: 1, name: 'Події для дітей поруч із вами' })

    await user.click(screen.getByRole('button', { name: 'uk' }))
    await user.click(screen.getByRole('menuitem', { name: 'en' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Events for kids near you' }),
    ).toBeInTheDocument()
    expect(screen.getByText('event catalog')).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'City' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Search' })).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Events' }).length).toBeGreaterThan(0)
    expect(screen.getByText('Platform')).toBeInTheDocument()
    await waitFor(() => {
      expect(lastEventsParams().locale).toBe('en')
    })
  })
})
