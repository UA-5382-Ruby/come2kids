import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from '@/app'
import { QueryProvider } from '@/api/query/provider'
import '@/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryProvider>
      <App />
    </QueryProvider>
  </StrictMode>,
)
