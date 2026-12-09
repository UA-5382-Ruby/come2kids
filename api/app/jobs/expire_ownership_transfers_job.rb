# frozen_string_literal: true

class ExpireOwnershipTransfersJob < ApplicationJob
  queue_as :default

  def perform
    OwnershipTransfer.expired_pending.update_all(
      status: 'expired', responded_at: Time.current, updated_at: Time.current
    )
  end
end
