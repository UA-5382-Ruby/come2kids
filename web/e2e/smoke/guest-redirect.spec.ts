import { expect, test } from '@playwright/test'
import { AppPage } from '../pages/app.page'

test('guest on /account is redirected to /login', async ({ page }) => {
  const app = new AppPage(page)
  await app.goto('/account')
  await expect(page).toHaveURL(/\/login$/)
})
