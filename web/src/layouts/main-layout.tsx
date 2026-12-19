import { Outlet } from 'react-router-dom'
import { PublicLayout } from './public-layout'

export function MainLayout() {
  return (
    <PublicLayout>
      <Outlet />
    </PublicLayout>
  )
}
