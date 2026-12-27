import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'

import '@/i18n'
import { ToastProvider } from '@/components'
import { BlockUserModal } from '@/pages/moderation/moderation-dialogs'
import { ModerationOrganizationsPage } from '@/pages/moderation/moderation-organizations-page'
import { ApiRequestError } from '@/services/api-client'
import { moderationService } from '@/services/moderation-service'
import type { ModerationOrganization } from '@/types'

jest.mock('@/services/moderation-service', () => ({
  moderationService: {
    organizations: jest.fn(),
    approveOrganization: jest.fn(),
    rejectOrganization: jest.fn(),
    blockOrganization: jest.fn(),
    unblockOrganization: jest.fn(),
    blockUser: jest.fn(),
  },
  questionsService: {},
}))

const service = moderationService as jest.Mocked<typeof moderationService>

const glyna: ModerationOrganization = {
  id: 11,
  slug: 'glyna',
  name: 'Студія «Глина»',
  status: 'pending_approval',
  contact_email: 'hello@glyna.ua',
  phone: '+380670000000',
  website: 'glyna.ua',
  address: 'вул. Городоцька, 5',
  city: 'Львів',
  logo_url: null,
  rejection_reason: null,
  block_reason: null,
  approved_by_id: null,
  blocked_by_id: null,
  translations: [{ locale: 'uk', description: 'Керамічна студія для дітей і батьків.' }],
  owner: { id: 5, email: 'olena@gmail.com', first_name: 'Олена', last_name: 'Коваль' },
  created_at: '2026-12-05T10:00:00Z',
  updated_at: '2026-12-05T10:00:00Z',
}

const page = (data: ModerationOrganization[]) => ({
  data,
  pagination: { page: 1, pageSize: 20, totalCount: data.length, totalPages: 1 },
})

function renderPage() {
  return render(
    <ToastProvider closeLabel="Закрити">
      <MemoryRouter>
        <ModerationOrganizationsPage />
      </MemoryRouter>
    </ToastProvider>,
  )
}

describe('ModerationOrganizationsPage (S5.01)', () => {
  beforeEach(() => {
    service.organizations.mockResolvedValue(page([glyna]))
  })

  it('shows the queue and opens the drawer with request details', async () => {
    renderPage()
    const table = await screen.findByRole('table', { name: 'Організації' })
    expect(within(table).getByText('olena@gmail.com')).toBeInTheDocument()
    expect(within(table).getByText('05.12.2026')).toBeInTheDocument()

    await userEvent.click(within(table).getByRole('button', { name: 'Переглянути' }))
    const drawer = screen.getByRole('dialog', { name: 'Студія «Глина»' })
    expect(
      within(drawer).getByText('hello@glyna.ua · +380670000000 · glyna.ua'),
    ).toBeInTheDocument()
    expect(within(drawer).getByText('Олена Коваль · olena@gmail.com')).toBeInTheDocument()
  })

  it('requires a reason, shows a 422 and confirms a rejection with a toast', async () => {
    service.rejectOrganization
      .mockRejectedValueOnce(
        new ApiRequestError(422, {
          code: 'VALIDATION_FAILED',
          message: 'Validation failed',
          details: [{ field: 'reason', message: 'Причина задовга' }],
        }),
      )
      .mockResolvedValueOnce({ data: glyna })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Переглянути' }))
    await userEvent.click(screen.getByRole('button', { name: 'Відхилити' }))
    const modal = screen.getByRole('dialog', { name: 'Відхилити заявку?' })

    await userEvent.click(within(modal).getByRole('button', { name: 'Відхилити' }))
    expect(within(modal).getByText('Вкажіть причину відхилення')).toBeInTheDocument()
    expect(service.rejectOrganization).not.toHaveBeenCalled()

    await userEvent.type(within(modal).getByLabelText('Причина'), 'Немає ліцензії')
    await userEvent.click(within(modal).getByRole('button', { name: 'Відхилити' }))
    expect(await within(modal).findByText('Причина задовга')).toBeInTheDocument()

    await userEvent.click(within(modal).getByRole('button', { name: 'Відхилити' }))
    expect(service.rejectOrganization).toHaveBeenLastCalledWith(11, 'Немає ліцензії')
    expect(await screen.findByText('Рішення збережено')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('shows the empty queue state', async () => {
    service.organizations.mockResolvedValue(page([]))
    renderPage()
    expect(await screen.findByText('Черга порожня')).toBeInTheDocument()
    expect(screen.getByText('Нових заявок від організацій немає.')).toBeInTheDocument()
  })

  it('returns to the last existing page when a decision empties the current one', async () => {
    const lastOnPage2 = { ...glyna, id: 12, name: 'Гурток «Ліпка»' }
    let approved = false
    service.organizations.mockImplementation(async (params) => {
      const totalPages = approved ? 1 : 2
      const requested = Number(params?.page ?? 1)
      const data = requested === 1 ? [glyna] : approved ? [] : [lastOnPage2]
      return {
        data,
        pagination: { page: requested, pageSize: 1, totalCount: totalPages, totalPages },
      }
    })
    service.approveOrganization.mockImplementation(async () => {
      approved = true
      return { data: lastOnPage2 }
    })
    renderPage()

    await userEvent.click(await screen.findByRole('button', { name: 'Наступна' }))
    expect(await screen.findByText('Гурток «Ліпка»')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Переглянути' }))
    await userEvent.click(screen.getByRole('button', { name: 'Схвалити' }))

    expect(await screen.findByText('Студія «Глина»')).toBeInTheDocument()
    expect(screen.queryByText('Черга порожня')).not.toBeInTheDocument()
  })
})

describe('BlockUserModal (O/S5)', () => {
  it('switches to the moderator alert on CANNOT_BLOCK_MODERATOR', async () => {
    const onConfirm = jest
      .fn()
      .mockRejectedValue(
        new ApiRequestError(422, { code: 'CANNOT_BLOCK_MODERATOR', message: 'Moderator' }),
      )
    render(
      <BlockUserModal
        user={{ id: 2, name: 'Ігор · igor@come2kids.ua' }}
        onClose={jest.fn()}
        onConfirm={onConfirm}
      />,
    )

    await userEvent.type(screen.getByLabelText('Причина'), 'Спам')
    await userEvent.click(screen.getByRole('button', { name: 'Заблокувати' }))

    expect(await screen.findByText('Неможливо заблокувати')).toBeInTheDocument()
    expect(screen.getByText('Цей користувач — модератор платформи.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Заблокувати' })).toBeDisabled()
  })
})
