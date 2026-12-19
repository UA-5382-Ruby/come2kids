import { expect, test } from '@playwright/test'
import { AppPage } from '../pages/app.page'

test('home page renders a heading', async ({ page }) => {
  const app = new AppPage(page)
  await app.goto('/')
  await expect(app.heading()).toBeVisible()
})
