import { useEffect, useState } from 'react'

import { TicketStatusBadge } from '@/components/ticket-status-badge'
import { fetchHealth } from '@/services/health'

type HealthState = 'loading' | 'up' | 'down'

export function HomePage() {
  const [health, setHealth] = useState<HealthState>('loading')

  useEffect(() => {
    let active = true

    fetchHealth()
      .then((ok) => {
        if (active) setHealth(ok ? 'up' : 'down')
      })
      .catch(() => {
        if (active) setHealth('down')
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <main className="mx-auto max-w-2xl p-8">
      <h1 className="text-3xl font-bold text-slate-900">Come2Kids</h1>
      <p className="mt-2 text-slate-600">React + Vite + TypeScript + Tailwind + Jest</p>

      <p className="mt-6 text-sm text-slate-700" role="status">
        {health === 'loading' && 'Перевіряємо API…'}
        {health === 'up' && 'API доступний'}
        {health === 'down' && 'API недоступний'}
      </p>

      <div className="mt-6 flex gap-2">
        <TicketStatusBadge status="valid" />
        <TicketStatusBadge status="used" />
        <TicketStatusBadge status="cancelled" />
      </div>
    </main>
  )
}
