import { expect, test } from '@playwright/test'
import { AppPage } from '../pages/app.page'

test('switching locale persists it and updates html[lang]', async ({ page }) => {
  const app = new AppPage(page)
  await app.goto('/')
  await app.switchLocale('en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  expect(await page.evaluate(() => localStorage.getItem('locale'))).toBe('en')
})
