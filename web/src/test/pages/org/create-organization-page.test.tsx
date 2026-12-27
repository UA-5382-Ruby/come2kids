import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '@/components/ui'
import { ActiveOrganizationProvider } from '@/context'
import { i18n } from '@/i18n'
import { CreateOrganizationPage } from '@/pages/org/create-organization-page'
import { ApiRequestError } from '@/services/api-client'
import { organizationService } from '@/services/organization-service'
import type { MyOrganization } from '@/types'
import { membership } from './org-test-utils'

jest.mock('@/services/organization-service', () => ({
  ...jest.requireActual<typeof import('@/services/organization-service')>(
    '@/services/organization-service',
  ),
  organizationService: { listMine: jest.fn(), create: jest.fn() },
}))

const listMine = jest.mocked(organizationService.listMine)
const create = jest.mocked(organizationService.create)

const CREATED = {
  message: 'ok',
  organization: {
    id: 9,
    slug: 'new',
    status: 'pending_approval' as const,
    contact_email: 'a@b.test',
  },
}

let memberships: MyOrganization[]

async function renderPage() {
  const view = render(
    <ToastProvider closeLabel="close">
      <ActiveOrganizationProvider>
        <MemoryRouter initialEntries={['/org/new']}>
          <Routes>
            <Route path="/org/new" element={<CreateOrganizationPage />} />
            <Route path="/org" element={<p>dashboard</p>} />
          </Routes>
        </MemoryRouter>
      </ActiveOrganizationProvider>
    </ToastProvider>,
  )
  await waitFor(() => expect(listMine).toHaveBeenCalled())
  return view
}

const nameField = () => screen.getByRole('textbox', { name: 'Name' })
const descriptionField = () => screen.getByRole('textbox', { name: 'Description' })
const emailField = () => screen.getByRole('textbox', { name: 'Contact email' })
const tab = (name: 'Українська' | 'English') => screen.getByRole('tab', { name })
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Create organization' }))

async function fillRequired() {
  await userEvent.type(nameField(), 'Сонечко')
  await userEvent.type(descriptionField(), 'Опис')
  await userEvent.type(emailField(), 'info@sonechko.test')
}

function rejectWith(details: { field: string; message: string }[]) {
  create.mockRejectedValue(
    new ApiRequestError(422, { code: 'VALIDATION_ERROR', message: 'Invalid', details }),
  )
}

describe('CreateOrganizationPage', () => {
  beforeEach(async () => {
    localStorage.clear()
    memberships = []
    listMine.mockImplementation(() => Promise.resolve({ data: memberships }))
    create.mockImplementation(() => {
      memberships = [membership(9, 'owner')]
      return Promise.resolve(CREATED)
    })
    await act(() => i18n.changeLanguage('en'))
  })

  afterEach(() => act(() => i18n.changeLanguage('uk')))

  it('requires the Ukrainian fields and the email and focuses the first one', async () => {
    await renderPage()

    await submit()

    expect(screen.getAllByText('This field is required')).toHaveLength(3)
    expect(nameField()).toHaveAttribute('aria-invalid', 'true')
    expect(descriptionField()).toHaveAttribute('aria-invalid', 'true')
    expect(emailField()).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(nameField()).toHaveFocus())
    expect(screen.getByTestId('locale-tab-error-uk')).toBeInTheDocument()
    expect(screen.queryByTestId('locale-tab-error-en')).not.toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('validates the email format and the name length', async () => {
    await renderPage()
    await userEvent.type(nameField(), 'a'.repeat(151))
    await userEvent.type(descriptionField(), 'Опис')
    await userEvent.type(emailField(), 'nope')

    await submit()

    expect(screen.getByText('Maximum length is 150 characters')).toBeInTheDocument()
    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('switches to the English tab to require its name, and drops the error once cleared', async () => {
    await renderPage()
    await fillRequired()
    await userEvent.click(tab('English'))
    await userEvent.type(descriptionField(), 'About')
    await userEvent.click(tab('Українська'))

    await submit()

    expect(tab('English')).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(nameField()).toHaveFocus())
    expect(nameField()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByTestId('locale-tab-error-en')).toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()

    await userEvent.clear(descriptionField())

    await waitFor(() => expect(nameField()).not.toHaveAttribute('aria-invalid'))
  })

  it('omits an empty English version, then activates the organization and navigates', async () => {
    await renderPage()
    await fillRequired()
    await userEvent.click(tab('English'))
    await userEvent.type(nameField(), '   ')

    await submit()

    expect(await screen.findByText('dashboard')).toBeInTheDocument()
    expect(screen.getByText('Organization created and sent for moderation')).toBeInTheDocument()
    expect(localStorage.getItem('active_organization_id')).toBe('9')
    expect(create).toHaveBeenCalledTimes(1)
    expect(create).toHaveBeenCalledWith({
      translations: { uk: { name: 'Сонечко', description: 'Опис' } },
      contact_email: 'info@sonechko.test',
    })
    // The memberships are loaded again so the sidebar sees the new organization.
    expect(listMine.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('sends the English version when it is filled', async () => {
    await renderPage()
    await fillRequired()
    await userEvent.click(tab('English'))
    await userEvent.type(nameField(), 'Sunny')

    await submit()

    await screen.findByText('dashboard')
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        translations: expect.objectContaining({ en: { name: 'Sunny', description: '' } }),
      }),
    )
  })

  it('shows a hidden-tab server error on its field', async () => {
    rejectWith([{ field: 'translations.en.name', message: 'is too long' }])
    await renderPage()
    await fillRequired()
    await userEvent.click(tab('English'))
    await userEvent.type(nameField(), 'Sunny')
    await userEvent.click(tab('Українська'))

    await submit()

    expect(await screen.findByText('is too long')).toBeInTheDocument()
    expect(tab('English')).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(nameField()).toHaveFocus())
  })

  it('maps slug to the Ukrainian name and shows base and unknown errors in an alert', async () => {
    rejectWith([
      { field: 'slug', message: 'has already been taken' },
      { field: 'base', message: 'Base problem' },
      { field: 'status', message: 'Status problem' },
    ])
    await renderPage()
    await fillRequired()
    await userEvent.click(tab('English'))
    // Submitting from the English tab has to come back to the Ukrainian one.
    await submit()

    expect(await screen.findByText('has already been taken')).toBeInTheDocument()
    expect(tab('Українська')).toHaveAttribute('aria-selected', 'true')
    await waitFor(() => expect(nameField()).toHaveFocus())
    expect(screen.getByText('Base problem. Status problem')).toBeInTheDocument()
  })

  it('focuses the email on its server error', async () => {
    rejectWith([{ field: 'contact_email', message: 'is invalid' }])
    await renderPage()
    await fillRequired()

    await submit()

    expect(await screen.findByText('is invalid')).toBeInTheDocument()
    await waitFor(() => expect(emailField()).toHaveFocus())
  })

  it.each([
    new ApiRequestError(403, { code: 'FORBIDDEN', message: 'Not allowed to create' }),
    new ApiRequestError(422, { code: 'ALREADY_OWNER', message: 'You already own one' }),
  ])('tells an existing owner ($code) and redirects them', async (error) => {
    create.mockImplementation(() => {
      memberships = [membership(1, 'owner')]
      return Promise.reject(error)
    })
    await renderPage()
    await fillRequired()

    await submit()

    expect(await screen.findByText('dashboard')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('You already own an organization')
    expect(screen.queryByText(error.message)).not.toBeInTheDocument()
  })

  it('shows a general error in an alert', async () => {
    create.mockRejectedValue(new ApiRequestError(0, { code: 'UNKNOWN', message: 'Network Error' }))
    await renderPage()
    await fillRequired()

    await submit()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server error. Please try again later.',
    )
    expect(screen.queryByText('dashboard')).not.toBeInTheDocument()
  })

  it('ignores a response that arrives after logout', async () => {
    localStorage.setItem('access_token', 'first-user')
    let finish: (value: typeof CREATED) => void = () => {}
    create.mockReturnValue(new Promise((resolve) => (finish = resolve)))
    await renderPage()
    await fillRequired()
    await submit()
    await waitFor(() => expect(create).toHaveBeenCalled())

    localStorage.removeItem('access_token')
    await act(async () => finish(CREATED))

    expect(screen.queryByText('dashboard')).not.toBeInTheDocument()
    expect(
      screen.queryByText('Organization created and sent for moderation'),
    ).not.toBeInTheDocument()
    expect(localStorage.getItem('active_organization_id')).toBeNull()
  })

  it('ignores a failure that arrives after logout', async () => {
    localStorage.setItem('access_token', 'first-user')
    let fail: (error: unknown) => void = () => {}
    create.mockReturnValue(new Promise((_resolve, reject) => (fail = reject)))
    await renderPage()
    await fillRequired()
    await submit()
    await waitFor(() => expect(create).toHaveBeenCalled())

    localStorage.removeItem('access_token')
    await act(async () => fail(new ApiRequestError(500, { code: 'X', message: 'boom' })))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('redirects a user who already owns an organization', async () => {
    memberships = [membership(1, 'owner')]

    await renderPage()

    expect(await screen.findByText('dashboard')).toBeInTheDocument()
  })

  it('lets a manager create one', async () => {
    memberships = [membership(1, 'manager')]

    await renderPage()

    expect(nameField()).toBeInTheDocument()
    await waitFor(() => expect(listMine).toHaveBeenCalled())
  })
})
