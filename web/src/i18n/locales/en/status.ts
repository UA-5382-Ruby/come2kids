export const status = {
  event: {
    draft: 'Draft',
    under_review: 'Under review',
    published: 'Published',
    rejected: 'Rejected',
    cancelled: 'Cancelled',
    cancelled_by_organizer: 'Cancelled by organizer',
  },
  organization: {
    pending_approval: 'Pending approval',
    approved: 'Approved',
    rejected: 'Rejected',
    blocked: 'Blocked',
  },
  revision: {
    under_review: 'Under review',
    approved: 'Approved',
    rejected: 'Rejected',
    withdrawn: 'Withdrawn',
  },
  appeal: {
    open: 'Open',
    accepted: 'Accepted',
    rejected: 'Rejected',
  },
  ownershipTransfer: {
    pending: 'Pending',
    accepted: 'Accepted',
    declined: 'Declined',
    cancelled: 'Cancelled',
    expired: 'Expired',
  },
  order: {
    pending: 'Pending payment',
    paid: 'Paid',
    cancelled: 'Cancelled',
    expired: 'Expired',
    failed: 'Payment failed',
  },
  payment: {
    created: 'Created',
    processing: 'Processing',
    success: 'Succeeded',
    failure: 'Failed',
    expired: 'Expired',
  },
  ticket: {
    valid: 'Valid',
    used: 'Used',
    cancelled: 'Cancelled',
  },
} as const
