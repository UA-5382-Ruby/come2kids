import { render, screen } from '@testing-library/react'
import { TicketCard } from '@/components'
import type { TicketStatus } from '@/types'

const baseProps = {
  code: 'TCK-0001',
  ticketType: 'Квиток на подію',
  dates: '20 грудня 2026, 12:00',
  place: 'Київ, Театр ляльок',
  qrSlot: <svg data-testid="qr" />,
}

function renderCard(status: TicketStatus) {
  return render(<TicketCard status={status} {...baseProps} />)
}

describe('TicketCard', () => {
  it('renders the code, type, dates and place from props', () => {
    renderCard('valid')

    expect(screen.getByText('TCK-0001')).toBeInTheDocument()
    expect(screen.getByText('Квиток на подію')).toBeInTheDocument()
    expect(screen.getByText('20 грудня 2026, 12:00')).toBeInTheDocument()
    expect(screen.getByText('Київ, Театр ляльок')).toBeInTheDocument()
  })

  it.each([
    ['valid', 'Дійсний'],
    ['used', 'Використаний'],
    ['cancelled', 'Скасований'],
  ] as [TicketStatus, string][])('renders the %s status badge', (status, label) => {
    renderCard(status)

    expect(screen.getByText(label)).toBeInTheDocument()
  })

  it('renders the qr slot inside a dashed square', () => {
    renderCard('valid')

    const slot = screen.getByTestId('qr').parentElement
    expect(slot).toHaveClass('border-dashed', 'border-ink-200')
  })
})
