import { act, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { ActiveOrganizationProvider } from '@/context'
import { i18n } from '@/i18n'
import { OrgDashboardPage } from '@/pages/org/org-dashboard-page'
import { organizationService } from '@/services/organization-service'
import type { MyOrganization, OrganizationDetails } from '@/types'
import { membership, organizationDetails } from './org-test-utils'

jest.mock('@/services/organization-service', () => ({
  ...jest.requireActual<typeof import('@/services/organization-service')>(
    '@/services/organization-service',
  ),
  organizationService: { listMine: jest.fn(), get: jest.fn() },
}))

const listMine = jest.mocked(organizationService.listMine)
const get = jest.mocked(organizationService.get)

function mockApi(
  memberships: MyOrganization[],
  details: Record<number, Partial<OrganizationDetails>> = {},
) {
  listMine.mockResolvedValue({ data: memberships })
  get.mockImplementation((id) =>
    Promise.resolve({ data: { ...organizationDetails, id, ...details[id] } }),
  )
}

function renderPage() {
  return render(
    <ActiveOrganizationProvider>
      <MemoryRouter>
        <OrgDashboardPage />
      </MemoryRouter>
    </ActiveOrganizationProvider>,
  )
}

const link = (name: string) => screen.queryByRole('link', { name })

describe('OrgDashboardPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    await act(() => i18n.changeLanguage('uk'))
  })

  it('shows a skeleton while loading', () => {
    listMine.mockReturnValue(new Promise(() => {}))
    renderPage()

    expect(screen.getByRole('status', { name: 'Завантаження організації' })).toHaveAttribute(
      'aria-busy',
      'true',
    )
  })

  it('shows a skeleton while the details load', async () => {
    listMine.mockResolvedValue({ data: [membership(7)] })
    get.mockReturnValue(new Promise(() => {}))
    renderPage()

    expect(await screen.findByRole('status', { name: 'Завантаження організації' })).toBeVisible()
  })

  it('offers to create an organization when there is none', async () => {
    mockApi([])
    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'У вас ще немає організації' }),
    ).toBeInTheDocument()
    expect(link('Створити організацію')).toHaveAttribute('href', '/org/new')
    expect(get).not.toHaveBeenCalled()
  })

  it('retries after the list fails to load', async () => {
    listMine.mockRejectedValueOnce(new Error('fail'))
    renderPage()

    const retry = await screen.findByRole('button', { name: 'Спробувати ще раз' })
    mockApi([membership(7)])
    fireEvent.click(retry)

    expect(await screen.findByRole('heading', { level: 2, name: 'Сонечко' })).toBeInTheDocument()
  })

  it('retries after the details fail to load', async () => {
    mockApi([membership(7)])
    get.mockRejectedValueOnce(new Error('fail'))
    renderPage()

    fireEvent.click(await screen.findByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Сонечко' })).toBeInTheDocument()
    expect(get).toHaveBeenCalledTimes(2)
  })

  it('shows rating, reviews count and quick links for an approved organization', async () => {
    mockApi([membership(7)], { 7: { average_rating: 4.5, reviews_count: 12 } })
    renderPage()

    expect(await screen.findByRole('img', { name: 'Рейтинг 4.5 з 5' })).toBeInTheDocument()
    expect(screen.getByText('Відгуків: 12')).toBeInTheDocument()
    expect(screen.getByText('Підтверджено')).toBeInTheDocument()
    expect(screen.getByText('Ви власник')).toBeInTheDocument()
    expect(link('Події')).toHaveAttribute('href', '/org/events')
    expect(link('Створити подію')).toHaveAttribute('href', '/org/events/new')
    expect(link('Налаштування')).toHaveAttribute('href', '/org/settings')
    expect(link('Відгуки')).toHaveAttribute('href', '/org/reviews')
    expect(link('Питання')).toHaveAttribute('href', '/org/questions')
    expect(get).toHaveBeenCalledWith(7)
  })

  it('marks settings as read-only for a manager and handles no reviews', async () => {
    mockApi([membership(7, 'manager')])
    renderPage()

    expect(await screen.findByText('Ви менеджер')).toBeInTheDocument()
    expect(link('Налаштування (лише перегляд)')).toHaveAttribute('href', '/org/settings')
    expect(screen.getByText('Відгуків ще немає')).toBeInTheDocument()
  })

  it('shows the review notice for a pending organization', async () => {
    mockApi([membership(7)], { 7: { status: 'pending_approval' } })
    renderPage()

    expect(await screen.findByText('Організація на перевірці')).toBeInTheDocument()
    expect(screen.getByText('Очікує підтвердження')).toBeInTheDocument()
    expect(link('Події')).not.toBeInTheDocument()
  })

  it('tells a manager to turn to the owner about a pending or rejected organization', async () => {
    mockApi([membership(7, 'manager')], { 7: { status: 'rejected' } })
    renderPage()

    expect(await screen.findByText('Зверніться до власника організації.')).toBeInTheDocument()
  })

  it('shows the pending notice for a manager', async () => {
    mockApi([membership(7, 'manager')], { 7: { status: 'pending_approval' } })
    renderPage()

    expect(
      await screen.findByText(
        'Модератор перевіряє заявку. Після підтвердження можна буде публікувати події.',
      ),
    ).toBeInTheDocument()
  })

  it('shows the rejection reason', async () => {
    mockApi([membership(7)], { 7: { status: 'rejected', rejection_reason: 'Немає адреси' } })
    renderPage()

    expect(await screen.findByText('Причина: Немає адреси')).toBeInTheDocument()
    expect(link('Події')).not.toBeInTheDocument()
  })

  it.each([
    ['owner', true],
    ['manager', false],
  ] as const)('shows the block reason to the %s', async (role, canAppeal) => {
    mockApi([membership(7, role)], { 7: { status: 'blocked', block_reason: 'Скарги' } })
    renderPage()

    expect(await screen.findByText('Причина: Скарги')).toBeInTheDocument()
    if (canAppeal) {
      expect(link('Подати апеляцію')).toHaveAttribute('href', '/blocked')
    } else {
      expect(link('Подати апеляцію')).not.toBeInTheDocument()
      expect(screen.getByText('Подати апеляцію може лише власник організації.')).toBeInTheDocument()
    }
  })

  it('uses the current locale name, falls back to uk and switches organizations', async () => {
    mockApi([membership(7), membership(8, 'manager', 'Друга')], {
      7: {
        translations: {
          uk: { name: 'Сонечко', description: null },
          en: { name: 'Sunny', description: null },
        },
      },
    })
    await act(() => i18n.changeLanguage('en'))
    renderPage()

    expect(await screen.findByRole('heading', { level: 2, name: 'Sunny' })).toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'Organization' }), {
      target: { value: '8' },
    })

    expect(await screen.findByRole('heading', { level: 2, name: 'Сонечко' })).toBeInTheDocument()
    expect(screen.getByText('You are a manager')).toBeInTheDocument()
    expect(get).toHaveBeenCalledWith(8)
    expect(localStorage.getItem('active_organization_id')).toBe('8')
  })

  it.each([
    ['approved', 'Approved'],
    ['pending_approval', 'Pending approval'],
    ['rejected', 'Rejected'],
    ['blocked', 'Blocked'],
  ] as const)('shows the %s status label in English', async (status, label) => {
    mockApi([membership(7)], { 7: { status } })
    await act(() => i18n.changeLanguage('en'))
    renderPage()

    expect(await screen.findByText(label, { exact: true })).toBeInTheDocument()
  })

  it('hides the switcher for a single membership', async () => {
    mockApi([membership(7)])
    renderPage()

    await screen.findByRole('heading', { level: 2, name: 'Сонечко' })
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
  })
})
