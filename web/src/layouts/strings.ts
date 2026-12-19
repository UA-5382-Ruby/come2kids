export const logoStrings = {
  ariaLabel: 'Come2Kids',
  inkText: 'come2',
  violetText: 'kids',
}

export const headerStrings = {
  navAriaLabel: 'Головна навігація',
  navItems: [
    { label: 'Події', href: '/events' },
    { label: 'Організації', href: '/organizations' },
    { label: 'Q&A', href: '/faq' },
  ],
  searchPlaceholder: 'Пошук подій',
  loginLabel: 'Увійти',
  loginHref: '/login',
  registerLabel: 'Реєстрація',
  registerHref: '/register',
  moderatorBadgeLabel: '• Модератор',
  organizationLabel: 'Моя організація',
  organizationHref: '/organizations/my',
  profileLabel: 'Профіль',
  profileHref: '/profile',
  ticketsLabel: 'Мої квитки',
  ticketsHref: '/tickets',
  logoutLabel: 'Вийти',
}

export const footerStrings = {
  brandDescription:
    'Усі актуальні події для дітей в одному місці. Швидкий пошук за датою й категорією, оплата та електронний квиток одразу після оформлення.',
  sections: [
    {
      title: 'Платформа',
      links: [
        { label: 'Події', href: '/events' },
        { label: 'Організації', href: '/organizations' },
        { label: 'Питання та відповіді', href: '/faq' },
      ],
    },
    {
      title: 'Організаторам',
      links: [
        { label: 'Створити організацію', href: '/organizations/create' },
        { label: 'Кабінет організації', href: '/organizations/my' },
      ],
    },
    {
      title: 'Акаунт',
      links: [
        { label: 'Увійти', href: '/login' },
        { label: 'Реєстрація', href: '/register' },
        { label: 'Відновити пароль', href: '/forgot-password' },
      ],
    },
  ],
}

export function footerCopyright(year: number): string {
  return `© ${year} Come2Kids. Усі права захищено.`
}

export const sidebarStrings = {
  ariaLabel: 'Навігація кабінету',
}

export const accountSidebarLabels: Record<string, string> = {
  profile: 'Профіль',
  orders: 'Замовлення',
  tickets: 'Квитки',
  subscriptions: 'Підписки',
}

export const organizationSidebarLabels: Record<string, string> = {
  dashboard: 'Огляд',
  events: 'Події',
  managers: 'Менеджери',
  questions: 'Питання',
  reviews: 'Відгуки',
  settings: 'Налаштування',
}

export const moderationSidebarLabels: Record<string, string> = {
  organizations: 'Організації',
  events: 'Події',
  revisions: 'Ревізії',
  appeals: 'Апіляції',
  questions: 'Питання',
  logs: 'Журнал дій',
}
