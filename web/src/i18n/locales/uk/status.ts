export const status = {
  event: {
    draft: 'Чернетка',
    under_review: 'На перевірці',
    published: 'Опубліковано',
    rejected: 'Відхилено',
    cancelled: 'Скасовано',
    cancelled_by_organizer: 'Скасовано організатором',
  },
  organization: {
    pending_approval: 'Очікує підтвердження',
    approved: 'Підтверджено',
    rejected: 'Відхилено',
    blocked: 'Заблоковано',
  },
  revision: {
    under_review: 'На перевірці',
    approved: 'Схвалено',
    rejected: 'Відхилено',
    withdrawn: 'Відкликано',
  },
  appeal: {
    open: 'Відкрито',
    accepted: 'Прийнято',
    rejected: 'Відхилено',
  },
  ownershipTransfer: {
    pending: 'Очікує підтвердження',
    accepted: 'Прийнято',
    declined: 'Відхилено',
    cancelled: 'Скасовано',
    expired: 'Прострочено',
  },
  order: {
    pending: 'Очікує оплати',
    paid: 'Оплачено',
    cancelled: 'Скасовано',
    expired: 'Прострочено',
    failed: 'Помилка оплати',
  },
  payment: {
    created: 'Створено',
    processing: 'В обробці',
    success: 'Успішно',
    failure: 'Помилка',
    expired: 'Прострочено',
  },
  ticket: {
    valid: 'Дійсний',
    used: 'Використаний',
    cancelled: 'Скасований',
  },
} as const
