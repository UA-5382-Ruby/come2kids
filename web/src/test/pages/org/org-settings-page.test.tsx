import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '@/components/ui'
import { ActiveOrganizationProvider, useActiveOrganization } from '@/context'
import { i18n } from '@/i18n'
import { OrgSettingsPage } from '@/pages/org/org-settings-page'
import { ApiRequestError } from '@/services/api-client'
import { organizationService } from '@/services/organization-service'
import type { MyOrganization, OrganizationDetails } from '@/types'
import { membership, organizationDetails } from './org-test-utils'

jest.mock('@/services/organization-service', () => ({
  ...jest.requireActual<typeof import('@/services/organization-service')>(
    '@/services/organization-service',
  ),
  organizationService: {
    listMine: jest.fn(),
    get: jest.fn(),
    update: jest.fn(),
    uploadLogo: jest.fn(),
    deleteLogo: jest.fn(),
  },
}))

const service = jest.mocked(organizationService)

let memberships: MyOrganization[]
let organizations: Record<number, OrganizationDetails>

function SwitchTo8() {
  const { setActive } = useActiveOrganization()
  return (
    <button type="button" onClick={() => setActive(8)}>
      switch
    </button>
  )
}

function renderPage() {
  return render(
    <ToastProvider closeLabel="close">
      <ActiveOrganizationProvider>
        <MemoryRouter>
          <SwitchTo8 />
          <OrgSettingsPage />
        </MemoryRouter>
      </ActiveOrganizationProvider>
    </ToastProvider>,
  )
}

async function renderLoaded() {
  const view = renderPage()
  await screen.findByLabelText('Контактний email')
  return { ...view, user: userEvent.setup() }
}

const field = (label: string) => screen.getByRole('textbox', { name: label })
const saveButton = () => screen.getByRole('button', { name: 'Зберегти зміни' })
const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')
const validationError = (details: { field: string; message: string }[]) =>
  new ApiRequestError(422, { code: 'VALIDATION_ERROR', message: 'Помилка', details })

describe('OrgSettingsPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    memberships = [membership(7)]
    organizations = {
      7: { ...organizationDetails, phone: '123' },
      8: {
        ...organizationDetails,
        id: 8,
        contact_email: 'other@org.test',
        translations: { uk: { name: 'Інша', description: 'Текст' }, en: null },
      },
    }
    service.listMine.mockImplementation(() => Promise.resolve({ data: memberships }))
    service.get.mockImplementation((id) => Promise.resolve({ data: organizations[id] }))
    await act(() => i18n.changeLanguage('uk'))
  })

  it('shows a loading state, then the organization with save disabled until a change', async () => {
    service.listMine.mockReturnValue(new Promise(() => {}))
    const { unmount } = renderPage()
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true')
    unmount()

    service.listMine.mockImplementation(() => Promise.resolve({ data: memberships }))
    const { user } = await renderLoaded()

    expect(service.get).toHaveBeenCalledWith(7)
    expect(field('Назва')).toHaveValue('Сонечко')
    expect(field('Контактний email')).toHaveValue('info@sonechko.test')
    expect(field('Місто')).toHaveValue('Lviv')
    expect(saveButton()).toBeDisabled()

    await user.type(field('Місто'), 'x')
    expect(saveButton()).toBeEnabled()
    await user.type(field('Місто'), '{Backspace}')
    expect(saveButton()).toBeDisabled()
  })

  it('sends every field, then reloads the details and the memberships', async () => {
    service.update.mockResolvedValue({
      message: 'ok',
      data: { ...organizations[7], phone: null, city: 'Kyiv' },
    })
    const { user } = await renderLoaded()
    const listCalls = service.listMine.mock.calls.length
    const getCalls = service.get.mock.calls.length

    await user.clear(field('Телефон'))
    await user.clear(field('Місто'))
    await user.type(field('Місто'), ' Kyiv ')
    await user.click(saveButton())

    expect(await screen.findByText('Зміни збережено')).toBeInTheDocument()
    expect(service.update).toHaveBeenCalledWith(7, {
      translations: {
        uk: { name: 'Сонечко', description: 'Опис' },
        en: { name: '', description: '' },
      },
      contact_email: 'info@sonechko.test',
      phone: '',
      website: '',
      address: '',
      city: 'Kyiv',
    })
    expect(field('Місто')).toHaveValue('Kyiv')
    expect(saveButton()).toBeDisabled()
    await waitFor(() => expect(service.listMine.mock.calls.length).toBeGreaterThan(listCalls))
    await waitFor(() => expect(service.get.mock.calls.length).toBeGreaterThan(getCalls))
  })

  it('validates on the client and focuses the field in the hidden locale tab', async () => {
    const { user } = await renderLoaded()

    await user.click(screen.getByRole('tab', { name: 'English' }))
    await user.type(field('Опис'), 'About')
    await user.click(screen.getByRole('tab', { name: /Українська/ }))
    await user.type(field('Вебсайт'), 'ftp://x')
    await user.click(saveButton())

    await waitFor(() => expect(field('Назва')).toHaveFocus())
    expect(screen.getByRole('tab', { name: /English/ })).toHaveAttribute('aria-selected', 'true')
    expect(field('Назва')).toHaveAttribute('aria-invalid', 'true')
    expect(field('Вебсайт')).toHaveAccessibleDescription(/http/)
    expect(service.update).not.toHaveBeenCalled()
  })

  it('shows server errors on fields, switches the tab and lists the rest', async () => {
    service.update.mockRejectedValue(
      validationError([
        { field: 'translations.en.name', message: 'занадто довга' },
        { field: 'contact_email', message: 'недійсна' },
        { field: 'base', message: 'Заблоковано' },
        { field: 'slug', message: 'зайнятий' },
      ]),
    )
    const { user } = await renderLoaded()

    await user.type(field('Місто'), 'x')
    await user.click(saveButton())

    await waitFor(() => expect(field('Назва')).toHaveFocus())
    expect(screen.getByRole('tab', { name: /English/ })).toHaveAttribute('aria-selected', 'true')
    expect(field('Назва')).toHaveAccessibleDescription('занадто довга')
    expect(field('Контактний email')).toHaveAccessibleDescription('недійсна')
    expect(screen.getByText('Заблоковано. зайнятий', { exact: false })).toBeInTheDocument()
    expect(field('Місто')).toHaveValue('Lvivx')
  })

  it('re-initializes the form when the active organization changes', async () => {
    memberships = [membership(7), membership(8, 'owner', 'Інша')]
    const { user } = await renderLoaded()
    await user.type(field('Місто'), 'x')

    await user.click(screen.getByRole('button', { name: 'switch' }))

    await waitFor(() => expect(field('Контактний email')).toHaveValue('other@org.test'))
    expect(field('Назва')).toHaveValue('Інша')
    expect(field('Місто')).toHaveValue('Lviv')
    expect(saveButton()).toBeDisabled()
  })

  it('uploads a logo, showing a server error first', async () => {
    const file = new File(['png'], 'logo.png', { type: 'image/png' })
    service.uploadLogo.mockRejectedValueOnce(
      validationError([{ field: 'logo', message: 'Замалий' }]),
    )
    const { user } = await renderLoaded()

    await user.upload(fileInput()!, file)
    expect(await screen.findByText('Замалий')).toBeInTheDocument()

    organizations[7] = { ...organizations[7], logo_url: '/rails/active_storage/a.png' }
    service.uploadLogo.mockResolvedValue({ data: organizations[7] })
    await user.upload(fileInput()!, file)

    const image = await screen.findByRole('img', { name: /Логотип організації/ })
    expect(image).toHaveAttribute('src', '/rails/active_storage/a.png')
    expect(screen.queryByText('Замалий')).not.toBeInTheDocument()
    expect(service.uploadLogo).toHaveBeenLastCalledWith(7, file)
  })

  it('rejects a wrong file type without a request', async () => {
    await renderLoaded()

    fireEvent.change(fileInput()!, {
      target: { files: [new File(['x'], 'a.gif', { type: 'image/gif' })] },
    })

    expect(screen.getByRole('alert')).toHaveTextContent('JPEG, PNG, WEBP')
    expect(service.uploadLogo).not.toHaveBeenCalled()
  })

  it('deletes the logo only after confirmation', async () => {
    organizations[7] = { ...organizations[7], logo_url: '/rails/active_storage/a.png' }
    service.deleteLogo.mockImplementation(() => {
      organizations[7] = { ...organizations[7], logo_url: null }
      return Promise.resolve({ data: organizations[7] })
    })
    const { user } = await renderLoaded()

    await user.click(screen.getByRole('button', { name: 'Видалити логотип' }))
    expect(service.deleteLogo).not.toHaveBeenCalled()
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Видалити' }))

    expect(await screen.findByRole('img', { name: 'Логотип не завантажено' })).toBeInTheDocument()
    expect(service.deleteLogo).toHaveBeenCalledWith(7)
  })

  it.each([
    ['manager', { role: 'manager' as const }, /Ви менеджер/, null],
    [
      'blocked',
      { status: 'blocked' as const, block_reason: 'Спам' },
      /Причина блокування: Спам/,
      '/blocked',
    ],
  ])('is read-only when %s', async (_kind, overrides, explanation, href) => {
    organizations[7] = {
      ...organizations[7],
      logo_url: '/rails/active_storage/a.png',
      ...overrides,
    }
    await renderLoaded()

    expect(screen.getByText(explanation)).toBeInTheDocument()
    screen.getAllByRole('textbox').forEach((input) => expect(input).toBeDisabled())
    expect(screen.queryByRole('button', { name: /Зберегти|Видалити/ })).not.toBeInTheDocument()
    expect(fileInput()).toBeNull()
    expect(screen.queryByRole('link', { name: /блокування/ })?.getAttribute('href') ?? null).toBe(
      href,
    )
  })

  it('links to organization creation when there is none', async () => {
    memberships = []
    renderPage()

    expect(await screen.findByRole('link', { name: 'Створити організацію' })).toHaveAttribute(
      'href',
      '/org/new',
    )
    expect(service.get).not.toHaveBeenCalled()
  })

  it('offers a retry when the details fail to load', async () => {
    service.get.mockRejectedValueOnce(new Error('offline'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByLabelText('Контактний email')).toBeInTheDocument()
  })

  it('offers a retry when the memberships fail to load', async () => {
    service.listMine.mockRejectedValueOnce(new Error('offline'))
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByLabelText('Контактний email')).toBeInTheDocument()
  })
})
