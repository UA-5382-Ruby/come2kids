import type { PreferredLocale } from '@/types'

type LocaleMap<T> = Record<PreferredLocale, T>

function pluralUk(count: number, forms: [string, string, string]): string {
  const mod10 = count % 10
  const mod100 = count % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

function pluralEn(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural
}

export const logoStrings: LocaleMap<{
  ariaLabel: string
  inkText: string
  violetText: string
}> = {
  uk: { ariaLabel: 'Come2Kids', inkText: 'come2', violetText: 'kids' },
  en: { ariaLabel: 'Come2Kids', inkText: 'come2', violetText: 'kids' },
}

export const headerStrings: LocaleMap<{
  navAriaLabel: string
  navItems: { label: string; href: string; activeOn?: string[] }[]
  loginLabel: string
  loginHref: string
  registerLabel: string
  registerHref: string
  moderatorBadgeLabel: string
  organizationLabel: string
  organizationHref: string
  profileLabel: string
  profileHref: string
  ticketsLabel: string
  ticketsHref: string
  logoutLabel: string
}> = {
  uk: {
    navAriaLabel: 'Головна навігація',
    navItems: [
      { label: 'Події', href: '/events', activeOn: ['/', '/events'] },
      { label: 'Організації', href: '/organizations' },
      { label: 'Q&A', href: '/questions' },
    ],
    loginLabel: 'Увійти',
    loginHref: '/login',
    registerLabel: 'Реєстрація',
    registerHref: '/register',
    moderatorBadgeLabel: '• Модератор',
    organizationLabel: 'Моя організація',
    organizationHref: '/org',
    profileLabel: 'Профіль',
    profileHref: '/account/profile',
    ticketsLabel: 'Мої квитки',
    ticketsHref: '/account/tickets',
    logoutLabel: 'Вийти',
  },
  en: {
    navAriaLabel: 'Main navigation',
    navItems: [
      { label: 'Events', href: '/events', activeOn: ['/', '/events'] },
      { label: 'Organizations', href: '/organizations' },
      { label: 'Q&A', href: '/questions' },
    ],
    loginLabel: 'Log in',
    loginHref: '/login',
    registerLabel: 'Sign up',
    registerHref: '/register',
    moderatorBadgeLabel: '• Moderator',
    organizationLabel: 'My organization',
    organizationHref: '/org',
    profileLabel: 'Profile',
    profileHref: '/account/profile',
    ticketsLabel: 'My tickets',
    ticketsHref: '/account/tickets',
    logoutLabel: 'Log out',
  },
}

export const catalogSearchPlaceholder: LocaleMap<string> = {
  uk: 'Знайти подію за назвою…',
  en: 'Find an event by title…',
}

export const searchButtonLabel: LocaleMap<string> = {
  uk: 'Знайти',
  en: 'Search',
}

export const footerStrings: LocaleMap<{
  brandDescription: string
  sections: { title: string; links: { label: string; href: string }[] }[]
}> = {
  uk: {
    brandDescription:
      'Усі актуальні події для дітей в одному місці. Швидкий пошук за датою й категорією, оплата та електронний квиток одразу після оформлення.',
    sections: [
      {
        title: 'Платформа',
        links: [
          { label: 'Події', href: '/events' },
          { label: 'Організації', href: '/organizations' },
          { label: 'Питання та відповіді', href: '/questions' },
        ],
      },
      {
        title: 'Організаторам',
        links: [
          { label: 'Створити організацію', href: '/org/new' },
          { label: 'Кабінет організації', href: '/org' },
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
  },
  en: {
    brandDescription:
      'All current events for kids in one place. Quick search by date and category, payment and an e-ticket right after checkout.',
    sections: [
      {
        title: 'Platform',
        links: [
          { label: 'Events', href: '/events' },
          { label: 'Organizations', href: '/organizations' },
          { label: 'Questions & Answers', href: '/questions' },
        ],
      },
      {
        title: 'For organizers',
        links: [
          { label: 'Create an organization', href: '/org/new' },
          { label: 'Organization cabinet', href: '/org' },
        ],
      },
      {
        title: 'Account',
        links: [
          { label: 'Log in', href: '/login' },
          { label: 'Sign up', href: '/register' },
          { label: 'Reset password', href: '/forgot-password' },
        ],
      },
    ],
  },
}

export const footerCopyright: LocaleMap<(year: number) => string> = {
  uk: (year) => `© ${year} Come2Kids. Усі права захищено.`,
  en: (year) => `© ${year} Come2Kids. All rights reserved.`,
}

export const sidebarStrings: LocaleMap<{ ariaLabel: string }> = {
  uk: { ariaLabel: 'Навігація кабінету' },
  en: { ariaLabel: 'Cabinet navigation' },
}

export const accountSidebarLabels: LocaleMap<Record<string, string>> = {
  uk: {
    profile: 'Профіль',
    orders: 'Замовлення',
    tickets: 'Квитки',
    subscriptions: 'Підписки',
  },
  en: {
    profile: 'Profile',
    orders: 'Orders',
    tickets: 'Tickets',
    subscriptions: 'Subscriptions',
  },
}

export const organizationSidebarLabels: LocaleMap<Record<string, string>> = {
  uk: {
    dashboard: 'Огляд',
    events: 'Події',
    managers: 'Менеджери',
    questions: 'Питання',
    reviews: 'Відгуки',
    settings: 'Налаштування',
  },
  en: {
    dashboard: 'Overview',
    events: 'Events',
    managers: 'Managers',
    questions: 'Questions',
    reviews: 'Reviews',
    settings: 'Settings',
  },
}

export const moderationSidebarLabels: LocaleMap<Record<string, string>> = {
  uk: {
    organizations: 'Організації',
    events: 'Події',
    revisions: 'Ревізії',
    appeals: 'Апіляції',
    questions: 'Питання',
    logs: 'Журнал дій',
  },
  en: {
    organizations: 'Organizations',
    events: 'Events',
    revisions: 'Revisions',
    appeals: 'Appeals',
    questions: 'Questions',
    logs: 'Activity log',
  },
}

export const eventStrings: LocaleMap<{
  backLabel: string
  backHref: string
  chipOnline: string
  chipOffline: string
  aboutTitle: string
  aboutEmpty: string
  durationLabel: string
  durationText: (minutes: number) => string
  reviewsTitle: string
  reviewsEmpty: string
  leaveReviewLabel: string
  showMoreReviewsLabel: string
  questionsTitle: string
  questionsEmpty: string
  questionFormTitle: string
  questionPlaceholder: string
  questionErrorText: string
  sendQuestionLabel: string
  organizerBadge: string
  justNowBadge: string
  ticketsTitle: string
  ticketGroupLabel: string
  soldOutBadge: string
  soldOutAlertTitle: string
  soldOutPurchaseLabel: string
  finishedCardTitle: string
  finishedCardText: string
  reviewsEmptyTitle: string
  questionsEmptyTitle: string
  organizerOverline: string
  soldOutMeta: (sold: number, total: number) => string
  soldOutNote: string
  finishedBadge: string
  finishedNote: string
  quantityLabel: string
  decreaseLabel: string
  increaseLabel: string
  totalLabel: string
  totalEmpty: string
  purchaseLabel: string
  purchaseErrorText: string
  reserveNote: string
  reservationSuccessTitle: string
  reservationSuccess: (id: number) => string
  followOrganizerLabel: string
  unfollowOrganizerLabel: string
  followEventLabel: string
  unfollowEventLabel: string
  organizerProfileLabel: string
  reviewModalTitle: string
  reviewRatingLabel: string
  reviewTextLabel: string
  reviewTextPlaceholder: string
  reviewSubmitLabel: string
  reviewErrorText: string
  closeLabel: string
  retryLabel: string
  errorTitle: string
  errorDescription: string
  loadingLabel: string
  galleryEmpty: string
  previewLabel: string
  ratingLabel: string
  starOptionLabel: (star: number) => string
  reviewsCount: (count: number) => string
  eventsCount: (count: number) => string
  remaining: (count: number) => string
  saleDeadline: (date: string) => string
  perTicket: string
  freePrice: string
  uahLabel: string
  metroPrefix: string
}> = {
  uk: {
    soldOutAlertTitle: 'Усі квитки розпродано',
    soldOutPurchaseLabel: 'Квитки розпродано',
    finishedCardTitle: 'Подія завершилась',
    finishedCardText: 'Поділіться враженнями — відгук допоможе іншим батькам.',
    reviewsEmptyTitle: 'Ще немає відгуків',
    questionsEmptyTitle: 'Ще немає питань',
    organizerOverline: 'Організатор',
    soldOutMeta: (sold, total) => `Продано ${sold} з ${total}`,
    backLabel: 'Назад до каталогу',
    backHref: '/events',
    chipOnline: 'Онлайн',
    chipOffline: 'Офлайн',
    aboutTitle: 'Про подію',
    aboutEmpty: 'Опис незабаром.',
    durationLabel: 'Тривалість',
    durationText: (minutes) => {
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      if (hours === 0) return `${rest} хв`
      if (rest === 0) return `${hours} год`
      return `${hours} год ${rest} хв`
    },
    reviewsTitle: 'Відгуки',
    reviewsEmpty: 'Відгук можуть залишити учасники після завершення події.',
    leaveReviewLabel: 'Залишити відгук',
    showMoreReviewsLabel: 'Показати ще відгуки',
    questionsTitle: 'Питання організатору',
    questionsEmpty: 'Поставте перше — організатор отримає сповіщення.',
    questionFormTitle: 'Ваше питання',
    questionPlaceholder: 'Напишіть, що хочете уточнити...',
    questionErrorText: 'Не вдалося надіслати питання. Спробуйте ще раз.',
    sendQuestionLabel: 'Надіслати питання',
    organizerBadge: 'Організатор',
    justNowBadge: 'щойно',
    ticketsTitle: 'Квитки',
    ticketGroupLabel: 'Типи квитків',
    soldOutBadge: 'Розпродано',
    soldOutNote: 'Стежте за подією — повідомимо, якщо зʼявляться місця.',
    finishedBadge: 'Завершено',
    finishedNote: 'Доступно учасникам із квитком (valid або used).',
    quantityLabel: 'Кількість',
    decreaseLabel: 'Зменшити кількість',
    increaseLabel: 'Збільшити кількість',
    totalLabel: 'Разом',
    totalEmpty: '—',
    purchaseLabel: 'Придбати квитки',
    purchaseErrorText: 'Не вдалося створити резервацію. Спробуйте ще раз.',
    reserveNote: 'Після оформлення квитки резервуються на 15 хвилин.',
    reservationSuccessTitle: 'Резервацію створено',
    reservationSuccess: (id) => `Резервація №${id} очікує на оплату протягом 15 хвилин.`,
    followOrganizerLabel: 'Стежити за організатором',
    unfollowOrganizerLabel: 'Ви стежите за організатором',
    followEventLabel: 'Стежити за подією',
    unfollowEventLabel: 'Ви стежите за подією',
    organizerProfileLabel: 'Профіль організації',
    reviewModalTitle: 'Ваш відгук',
    reviewRatingLabel: 'Ваша оцінка',
    reviewTextLabel: 'Текст відгуку',
    reviewTextPlaceholder: 'Поділіться враженнями…',
    reviewSubmitLabel: 'Надіслати відгук',
    reviewErrorText: 'Не вдалося надіслати відгук. Спробуйте ще раз.',
    closeLabel: 'Закрити',
    retryLabel: 'Спробувати ще раз',
    errorTitle: 'Не вдалося завантажити',
    errorDescription: 'Перевірте зʼєднання та спробуйте ще раз.',
    loadingLabel: 'Завантаження події',
    galleryEmpty: 'Зображення незабаром',
    previewLabel: 'Превʼю',
    ratingLabel: 'Рейтинг',
    starOptionLabel: (star) => `${star} з 5`,
    reviewsCount: (count) => `${count} ${pluralUk(count, ['відгук', 'відгуки', 'відгуків'])}`,
    eventsCount: (count) => `${count} ${pluralUk(count, ['подія', 'події', 'подій'])}`,
    remaining: (count) => `Залишилось: ${count}`,
    saleDeadline: (date) => `Продаж до ${date}`,
    perTicket: 'за квиток',
    freePrice: 'Безкоштовно',
    uahLabel: 'грн',
    metroPrefix: 'м.',
  },
  en: {
    soldOutAlertTitle: 'All tickets are sold out',
    soldOutPurchaseLabel: 'Tickets sold out',
    finishedCardTitle: 'The event has finished',
    finishedCardText: 'Share your experience — a review helps other parents.',
    reviewsEmptyTitle: 'No reviews yet',
    questionsEmptyTitle: 'No questions yet',
    organizerOverline: 'Organizer',
    soldOutMeta: (sold, total) => `Sold ${sold} of ${total}`,
    backLabel: 'Back to catalog',
    backHref: '/events',
    chipOnline: 'Online',
    chipOffline: 'Offline',
    aboutTitle: 'About the event',
    aboutEmpty: 'Description coming soon.',
    durationLabel: 'Duration',
    durationText: (minutes) => {
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      if (hours === 0) return `${rest} min`
      if (rest === 0) return `${hours} h`
      return `${hours} h ${rest} min`
    },
    reviewsTitle: 'Reviews',
    reviewsEmpty: 'Only participants can leave a review after the event finishes.',
    leaveReviewLabel: 'Leave a review',
    showMoreReviewsLabel: 'Show more reviews',
    questionsTitle: 'Questions to the organizer',
    questionsEmpty: 'Ask the first one — the organizer will be notified.',
    questionFormTitle: 'Your question',
    questionPlaceholder: 'Write what you want to clarify...',
    questionErrorText: 'Failed to send the question. Please try again.',
    sendQuestionLabel: 'Send question',
    organizerBadge: 'Organizer',
    justNowBadge: 'just now',
    ticketsTitle: 'Tickets',
    ticketGroupLabel: 'Ticket types',
    soldOutBadge: 'Sold out',
    soldOutNote: 'Follow the event — we will notify you if seats appear.',
    finishedBadge: 'Finished',
    finishedNote: 'Available to participants with a ticket (valid or used).',
    quantityLabel: 'Quantity',
    decreaseLabel: 'Decrease quantity',
    increaseLabel: 'Increase quantity',
    totalLabel: 'Total',
    totalEmpty: '—',
    purchaseLabel: 'Buy tickets',
    purchaseErrorText: 'Failed to create the reservation. Please try again.',
    reserveNote: 'After checkout, tickets are reserved for 15 minutes.',
    reservationSuccessTitle: 'Reservation created',
    reservationSuccess: (id) => `Reservation #${id} awaits payment for 15 minutes.`,
    followOrganizerLabel: 'Follow organizer',
    unfollowOrganizerLabel: 'Following organizer',
    followEventLabel: 'Follow event',
    unfollowEventLabel: 'Following event',
    organizerProfileLabel: 'Organization profile',
    reviewModalTitle: 'Your review',
    reviewRatingLabel: 'Your rating',
    reviewTextLabel: 'Review text',
    reviewTextPlaceholder: 'Share your experience…',
    reviewSubmitLabel: 'Send review',
    reviewErrorText: 'Failed to send the review. Please try again.',
    closeLabel: 'Close',
    retryLabel: 'Try again',
    errorTitle: 'Failed to load',
    errorDescription: 'Check your connection and try again.',
    loadingLabel: 'Loading event',
    galleryEmpty: 'Images coming soon',
    previewLabel: 'Preview',
    ratingLabel: 'Rating',
    starOptionLabel: (star) => `${star} of 5`,
    reviewsCount: (count) => `${count} ${pluralEn(count, 'review', 'reviews')}`,
    eventsCount: (count) => `${count} ${pluralEn(count, 'event', 'events')}`,
    remaining: (count) => `Left: ${count}`,
    saleDeadline: (date) => `Sales until ${date}`,
    perTicket: 'per ticket',
    freePrice: 'Free',
    uahLabel: 'UAH',
    metroPrefix: 'm.',
  },
}

export const catalogStrings: LocaleMap<{
  eyebrow: string
  title: string
  subtitle: string
  searchAriaLabel: string
  categoriesAriaLabel: string
  allCategoriesLabel: string
  cityLabel: string
  fromLabel: string
  toLabel: string
  formatLabel: string
  sortLabel: string
  allCitiesLabel: string
  anyFormatLabel: string
  formatOffline: string
  formatOnline: string
  sortDate: string
  sortCreated: string
  found: (count: number) => string
  detailsLabel: string
  emptyTitle: string
  emptyHint: string
  resetLabel: string
  errorTitle: string
  errorDescription: string
  retryLabel: string
  loadingLabel: string
  ratingLabel: string
  pagination: {
    ariaLabel: string
    firstLabel: string
    previousLabel: string
    nextLabel: string
    lastLabel: string
    pageLabel: string
  }
}> = {
  uk: {
    eyebrow: 'каталог подій',
    title: 'Події для дітей поруч із вами',
    subtitle:
      'Майстер-класи, вистави, гуртки й табори від перевірених організацій. Оберіть дату, місто й формат.',
    searchAriaLabel: 'Пошук подій',
    categoriesAriaLabel: 'Категорії подій',
    allCategoriesLabel: 'Усі',
    cityLabel: 'Місто',
    fromLabel: 'Дата від',
    toLabel: 'Дата до',
    formatLabel: 'Формат',
    sortLabel: 'Сортування',
    allCitiesLabel: 'Усі міста',
    anyFormatLabel: 'Будь-який формат',
    formatOffline: 'Офлайн',
    formatOnline: 'Онлайн',
    sortDate: 'Спершу найближчі',
    sortCreated: 'Спершу новіші',
    found: (count) => `Знайдено ${count} ${pluralUk(count, ['подія', 'події', 'подій'])}`,
    detailsLabel: 'Детальніше',
    emptyTitle: 'Нічого не знайдено',
    emptyHint: 'Спробуйте інший запит, ширший діапазон дат або інше місто.',
    resetLabel: 'Скинути фільтри',
    errorTitle: 'Не вдалося завантажити',
    errorDescription: 'Перевірте зʼєднання та спробуйте ще раз.',
    retryLabel: 'Спробувати ще раз',
    loadingLabel: 'Завантаження подій',
    ratingLabel: 'Рейтинг',
    pagination: {
      ariaLabel: 'Пагінація каталогу',
      firstLabel: 'Перша сторінка',
      previousLabel: 'Попередня сторінка',
      nextLabel: 'Наступна сторінка',
      lastLabel: 'Остання сторінка',
      pageLabel: 'Сторінка',
    },
  },
  en: {
    eyebrow: 'event catalog',
    title: 'Events for kids near you',
    subtitle:
      'Workshops, performances, clubs and camps from verified organizations. Pick a date, city and format.',
    searchAriaLabel: 'Search events',
    categoriesAriaLabel: 'Event categories',
    allCategoriesLabel: 'All',
    cityLabel: 'City',
    fromLabel: 'Date from',
    toLabel: 'Date to',
    formatLabel: 'Format',
    sortLabel: 'Sorting',
    allCitiesLabel: 'All cities',
    anyFormatLabel: 'Any format',
    formatOffline: 'Offline',
    formatOnline: 'Online',
    sortDate: 'Nearest first',
    sortCreated: 'Newest first',
    found: (count) => `Found ${count} ${pluralEn(count, 'event', 'events')}`,
    detailsLabel: 'Details',
    emptyTitle: 'Nothing found',
    emptyHint: 'Try a different query, a wider date range or another city.',
    resetLabel: 'Reset filters',
    errorTitle: 'Failed to load',
    errorDescription: 'Check your connection and try again.',
    retryLabel: 'Try again',
    loadingLabel: 'Loading events',
    ratingLabel: 'Rating',
    pagination: {
      ariaLabel: 'Catalog pagination',
      firstLabel: 'First page',
      previousLabel: 'Previous page',
      nextLabel: 'Next page',
      lastLabel: 'Last page',
      pageLabel: 'Page',
    },
  },
}

export const checkInStrings: LocaleMap<{
  eyebrow: string
  title: string
  scanTitle: string
  manualLabel: string
  manualSubmit: string
  cameraError: string
  cameraHint: string
  manualHint: string
  qrAlt: string
  qrCaption: string
  modeQr: string
  modeCamera: string
  placeholderTitle: string
  placeholderText: string
  successTitle: string
  usedTitle: string
  usedAt: (time: string) => string
  notFoundTitle: string
  notFoundText: string
  cancelledTitle: string
  cancelledText: string
  counterLabel: string
  loadFailed: string
  checkFailed: string
  retry: string
  noOrganizationTitle: string
  noOrganizationText: string
  pdfTempLabel: string
  pdfTempBadge: string
  pdfDownload: string
  pdfDisabledHint: string
  pdfFailed: string
}> = {
  uk: {
    eyebrow: 'CHECK-IN',
    title: 'Вхід на подію',
    scanTitle: 'Сканування квитків',
    manualLabel: 'Код квитка',
    manualSubmit: 'Перевірити квиток',
    cameraError: 'Немає доступу до камери. Введіть код квитка вручну.',
    cameraHint: 'Наведіть камеру на QR-код квитка',
    manualHint: 'або введіть код вручну',
    qrAlt: 'QR-код для check-in цієї події',
    qrCaption: 'Відскануйте телефоном — відкриється check-in цієї події',
    modeQr: 'QR-код',
    modeCamera: 'Камера',
    placeholderTitle: 'Результат перевірки з’явиться тут',
    placeholderText: 'Відскануйте QR-код або введіть код квитка',
    successTitle: 'Вхід дозволено',
    usedTitle: 'Квиток уже використано',
    usedAt: (time) => `Відмічено сьогодні о ${time}`,
    notFoundTitle: 'Квиток не знайдено',
    notFoundText: 'Перевірте код і спробуйте ще раз',
    cancelledTitle: 'Квиток скасовано',
    cancelledText: 'Подію або квиток скасовано, вхід неможливий',
    counterLabel: 'Відмічено на вході',
    loadFailed: 'Не вдалося завантажити дані',
    checkFailed: 'Не вдалося перевірити квиток',
    retry: 'Спробувати ще раз',
    noOrganizationTitle: 'Організації ще немає',
    noOrganizationText: 'Створіть організацію або попросіть власника додати вас менеджером.',
    pdfTempLabel: 'PDF-квиток (тимчасово)',
    pdfTempBadge: 'temp',
    pdfDownload: 'Завантажити PDF',
    pdfDisabledHint: 'Доступно після успішної перевірки квитка',
    pdfFailed: 'Не вдалося завантажити PDF',
  },
  en: {
    eyebrow: 'CHECK-IN',
    title: 'Event check-in',
    scanTitle: 'Ticket scanning',
    manualLabel: 'Ticket code',
    manualSubmit: 'Check ticket',
    cameraError: 'Camera unavailable. Enter the ticket code manually.',
    cameraHint: 'Point the camera at the ticket QR code',
    manualHint: 'or enter the code manually',
    qrAlt: "QR code for this event's check-in",
    qrCaption: "Scan with a phone — this event's check-in opens",
    modeQr: 'QR code',
    modeCamera: 'Camera',
    placeholderTitle: 'The check result will appear here',
    placeholderText: 'Scan the QR code or enter the ticket code',
    successTitle: 'Entry allowed',
    usedTitle: 'Ticket already used',
    usedAt: (time) => `Checked in today at ${time}`,
    notFoundTitle: 'Ticket not found',
    notFoundText: 'Check the code and try again',
    cancelledTitle: 'Ticket cancelled',
    cancelledText: 'The event or ticket is cancelled, entry is not possible',
    counterLabel: 'Checked in at the entrance',
    loadFailed: 'Could not load data',
    checkFailed: 'Could not check the ticket',
    retry: 'Try again',
    noOrganizationTitle: 'No organization yet',
    noOrganizationText: 'Create an organization or ask its owner to add you as a manager.',
    pdfTempLabel: 'PDF ticket (temporary)',
    pdfTempBadge: 'temp',
    pdfDownload: 'Download PDF',
    pdfDisabledHint: 'Available after a successful ticket check',
    pdfFailed: 'Could not download the PDF',
  },
}
