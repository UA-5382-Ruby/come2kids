import { render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { AppRouter } from '@/routes'
import { orgFeedbackService, organizationService } from '@/services'
import type { AuthUser } from '@/types'
import { AuthProvider } from '@/context'
import { ToastProvider } from '@/components'

// Moderation pages load queues on mount; routing tests only need empty pages.
jest.mock('@/services/moderation-service', () => {
  const emptyPage = () =>
    Promise.resolve({
      data: [],
      pagination: { page: 1, pageSize: 20, totalCount: 0, totalPages: 0 },
    })
  return {
    moderationService: new Proxy({}, { get: () => emptyPage }),
    questionsService: new Proxy({}, { get: () => emptyPage }),
  }
})

jest.mock('@/pages/events-catalog-page', () => ({
  EventsCatalogPage: () => <div>Events Catalog</div>,
}))

const regularUser: AuthUser = {
  id: 1,
  email: 'user@demo.com',
  platform_role: 'user',
}

const moderatorUser: AuthUser = {
  id: 2,
  email: 'moderator@come2kids.dev',
  platform_role: 'moderator',
}

function renderWithRouter(initialPath: string, user: AuthUser | null) {
  return render(
    <AuthProvider>
      <ToastProvider closeLabel="Закрити">
        <MemoryRouter initialEntries={[initialPath]}>
          <AppRouter user={user} />
        </MemoryRouter>
      </ToastProvider>
    </AuthProvider>,
  )
}

const kidsClub = {
  role: 'owner' as const,
  organization: {
    id: 1,
    slug: 'kids-club',
    status: 'approved' as const,
    name: 'Kids Club',
    logo_url: null,
  },
}

describe('AppRouter', () => {
  let myOrganizationsSpy: jest.SpyInstance
  let listMineSpy: jest.SpyInstance

  beforeEach(() => {
    myOrganizationsSpy = jest
      .spyOn(orgFeedbackService, 'myOrganizations')
      .mockResolvedValue({ data: [] })
    // The cabinet layout loads the memberships through the organization service.
    listMineSpy = jest.spyOn(organizationService, 'listMine').mockResolvedValue({ data: [] })
  })

  afterEach(() => {
    myOrganizationsSpy.mockRestore()
    listMineSpy.mockRestore()
  })

  function mockMembership() {
    myOrganizationsSpy.mockResolvedValue({ data: [kidsClub] })
    listMineSpy.mockResolvedValue({ data: [kidsClub] })
  }

  it('renders public pages for guests', () => {
    renderWithRouter('/organizations', null)
    expect(screen.getByRole('heading', { name: 'Організації' })).toBeInTheDocument()
  })

  it('allows guest to visit auth pages', () => {
    renderWithRouter('/login', null)
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
  })

  it('redirects guest from protected account route to login', () => {
    renderWithRouter('/account/profile', null)
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
  })

  it('redirects guest from protected org route to login', () => {
    renderWithRouter('/org/events', null)
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
  })

  it('redirects guest from moderation route to login', () => {
    renderWithRouter('/moderation', null)
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
  })

  it('redirects authenticated user from guest route to home', () => {
    renderWithRouter('/login', regularUser)
    expect(screen.getByText('Events Catalog')).toBeInTheDocument()
  })

  it('redirects /account to /account/profile for authenticated user', () => {
    renderWithRouter('/account', regularUser)
    expect(screen.getByRole('heading', { name: 'Профіль' })).toBeInTheDocument()
  })

  it('allows authenticated regular user to visit organization creation page', () => {
    renderWithRouter('/org/new', regularUser)
    expect(screen.getByRole('heading', { name: 'Створити організацію' })).toBeInTheDocument()
  })

  it('redirects user without organization membership from cabinet routes to home', async () => {
    renderWithRouter('/org/events/new', regularUser)
    expect(await screen.findByText('Events Catalog')).toBeInTheDocument()
  })

  it('shows the offer to create an organization on /org to a user without one', async () => {
    renderWithRouter('/org', regularUser)

    expect(
      await screen.findByRole('heading', { name: 'У вас ще немає організації' }),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('main')).getByRole('link', { name: 'Створити організацію' }),
    ).toHaveAttribute('href', '/org/new')
    expect(screen.queryByRole('navigation', { name: 'Навігація кабінету' })).not.toBeInTheDocument()
  })

  it('redirects a user without an organization from the cabinet settings to home', async () => {
    renderWithRouter('/org/settings', regularUser)
    expect(await screen.findByText('Events Catalog')).toBeInTheDocument()
  })

  it('redirects a guest from /org to login', () => {
    renderWithRouter('/org', null)
    expect(screen.getByRole('heading', { name: 'Вхід' })).toBeInTheDocument()
  })

  it('allows organization member to visit organization cabinet routes', async () => {
    mockMembership()

    renderWithRouter('/org/events/new', regularUser)
    expect(await screen.findByRole('heading', { name: 'Редактор події' })).toBeInTheDocument()
  })

  it('renders the cabinet sidebar on /org for an organization member', async () => {
    mockMembership()

    renderWithRouter('/org', regularUser)

    const nav = await screen.findByRole('navigation', { name: 'Навігація кабінету' })
    expect(await screen.findByText('Kids Club')).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Огляд' })).toHaveAttribute('href', '/org')
    expect(within(nav).getByRole('link', { name: 'Огляд' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Налаштування' })).toHaveAttribute(
      'href',
      '/org/settings',
    )
    expect(screen.getByRole('heading', { name: 'Кабінет організації' })).toBeInTheDocument()
  })

  it('keeps the questions page of the cabinet working under the sidebar', async () => {
    mockMembership()

    renderWithRouter('/org/questions', regularUser)

    expect(
      await screen.findByRole('navigation', { name: 'Навігація кабінету' }),
    ).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Питання', level: 1 })).toBeInTheDocument()
  })

  it('shows the creation page without a sidebar for a user without an organization', async () => {
    renderWithRouter('/org/new', regularUser)

    expect(screen.getByRole('heading', { name: 'Створити організацію' })).toBeInTheDocument()
    await waitFor(() => expect(listMineSpy).toHaveBeenCalled())
    expect(screen.queryByRole('navigation', { name: 'Навігація кабінету' })).not.toBeInTheDocument()
  })

  it('redirects regular user from moderation route to home', () => {
    renderWithRouter('/moderation/logs', regularUser)
    expect(screen.getByText('Events Catalog')).toBeInTheDocument()
  })

  it('redirects /moderation to /moderation/organizations for moderator', () => {
    renderWithRouter('/moderation', moderatorUser)
    expect(screen.getByRole('heading', { name: 'Організації', level: 1 })).toBeInTheDocument()
  })

  it('allows moderator to visit moderation logs page', () => {
    renderWithRouter('/moderation/logs', moderatorUser)
    expect(screen.getByRole('heading', { name: 'Журнал дій' })).toBeInTheDocument()
  })

  it('shows 404 page for unknown routes', () => {
    renderWithRouter('/unknown-page', null)
    expect(screen.getByText('404')).toBeInTheDocument()
  })
})
