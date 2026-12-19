import { render, screen } from '@testing-library/react'

import { CheckInResult } from '@/components'
import type { CheckInResultState } from '@/components'

describe('CheckInResult', () => {
  it.each<CheckInResultState>(['success', 'used', 'not_found', 'cancelled'])(
    'renders the %s state as a status with title and description',
    (state) => {
      render(<CheckInResult state={state} title="Заголовок" description="Опис" />)
      const status = screen.getByRole('status')
      expect(status).toHaveTextContent('Заголовок')
      expect(status).toHaveTextContent('Опис')
      expect(status).toHaveAttribute('data-state', state)
    },
  )

  it('omits the description when not provided', () => {
    render(<CheckInResult state="success" title="Ок" />)
    expect(screen.getByRole('status')).toHaveTextContent(/^Ок$/)
  })
})
