# frozen_string_literal: true

module OwnershipTransfers
  class Cancel < Base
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
        transfer.update!(status: 'cancelled', responded_at: Time.current)
      end
      track(transfer, 'ownership_transfer.cancelled')
      Success(transfer)
    rescue StandardError => e
      Failure(e)
    end
  end
end
