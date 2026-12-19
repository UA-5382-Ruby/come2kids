import { expect, test } from '@playwright/test'
import { AppPage } from '../pages/app.page'

test('unknown route shows the 404 page', async ({ page }) => {
  const app = new AppPage(page)
  await app.goto('/nonexistent')
  await expect(app.heading()).toHaveText('404')
})
