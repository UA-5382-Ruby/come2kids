# frozen_string_literal: true

module OwnershipTransfers
  module Notifier
    REQUESTED = 'ownership_transfer_requested'
    ACCEPTED = 'ownership_transfer_accepted'
    DECLINED = 'ownership_transfer_declined'

    module_function

    def requested(transfer)
      enqueue(REQUESTED, transfer, transfer.to_user, "#{REQUESTED}:#{transfer.id}")
    end

    def accepted(transfer)
      enqueue(ACCEPTED, transfer, transfer.to_user, "#{ACCEPTED}:#{transfer.id}:to")
      enqueue(ACCEPTED, transfer, transfer.from_user, "#{ACCEPTED}:#{transfer.id}:from")
    end

    def declined(transfer)
      enqueue(DECLINED, transfer, transfer.from_user, "#{DECLINED}:#{transfer.id}")
    end

    def enqueue(template, transfer, user, dedup_key)
      return if EmailOutbox.exists?(dedup_key: dedup_key)

      EmailOutbox.create!(
        to_email: user.email, template: template, dedup_key: dedup_key,
        payload: { 'ownership_transfer_id' => transfer.id, 'user_id' => user.id }
      )
    end
  end
end
