import type { Locator, Page } from '@playwright/test'

export class AppPage {
  readonly page: Page

  constructor(page: Page) {
    this.page = page
  }

  async goto(path = '/') {
    await this.page.goto(path)
  }

  heading(): Locator {
    return this.page.getByRole('heading', { level: 1 })
  }

  localeMenu(): Locator {
    return this.page.getByRole('button', { name: /^(uk|en)$/ })
  }

  async switchLocale(code: 'uk' | 'en') {
    await this.localeMenu().click()
    await this.page.getByRole('menuitem', { name: code, exact: true }).click()
  }
}
