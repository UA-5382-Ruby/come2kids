export const dashboard = {
  title: 'Organization cabinet',
  loading: 'Loading organization',
  loadError: 'Could not load organization data',
  retry: 'Try again',
  emptyTitle: 'You do not have an organization yet',
  emptyDescription: 'Create an organization to publish events for children.',
  emptyAction: 'Create organization',
  switcherLabel: 'Organization',
  roles: {
    owner: 'You are the owner',
    manager: 'You are a manager',
  },
  pending: {
    title: 'Organization under review',
    owner: 'A moderator is reviewing your request. You can publish events once it is approved.',
    manager: 'A moderator is reviewing the request. Events can be published once it is approved.',
  },
  rejected: {
    title: 'Request rejected',
    reason: 'Reason: {{reason}}',
    manager: 'Contact the organization owner.',
  },
  blocked: {
    title: 'Organization blocked',
    reason: 'Reason: {{reason}}',
    manager: 'Only the organization owner can file an appeal.',
    appeal: 'File an appeal',
  },
  approved: {
    title: 'Organization approved',
    description: 'You can manage events and answer visitors.',
  },
  rating: {
    title: 'Rating',
    value: 'Rating {{value}} out of 5',
    reviewsCount: 'Reviews: {{count}}',
    empty: 'No reviews yet',
  },
  links: {
    title: 'Quick actions',
    events: 'Events',
    newEvent: 'Create event',
    settings: 'Settings',
    settingsReadOnly: 'Settings (view only)',
    reviews: 'Reviews',
    questions: 'Questions',
  },
}
