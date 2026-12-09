# frozen_string_literal: true

module OwnershipTransfers
  class Decline < Base
    def initialize(transfer_id:, actor:)
      @transfer_id = transfer_id
      @actor = actor
    end

    def call
      mark_expired(@transfer_id)
      transfer = nil
      ApplicationRecord.transaction do
        transfer = OwnershipTransfer.lock.find(@transfer_id)
        ensure_respondable!(transfer)
        ensure_actor_is_recipient!(transfer)

        transfer.update!(status: 'declined', responded_at: Time.current)
        Notifier.declined(transfer)
      end
      track(transfer, 'ownership_transfer.declined')
      Success(transfer)
    rescue StandardError => e
      Failure(e)
    end
  end
end
