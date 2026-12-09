# frozen_string_literal: true

module OwnershipTransfers
  class Base
    include Dry::Monads[:result]

    def self.call(**args)
      new(**args).call
    end

    private

    def error(code, key, details: [])
      Api::ApplicationError.new(code: code, message: I18n.t("ownership_transfers.errors.#{key}"), details: details)
    end

    def invalid(key, field: 'email')
      error(Api::ErrorCodes::VALIDATION_FAILED, 'validation_failed',
            details: [ { field: field, message: I18n.t("ownership_transfers.errors.#{key}") } ])
    end

    def mark_expired(transfer_id)
      OwnershipTransfer.where(id: transfer_id, status: 'pending').where(expires_at: ..Time.current)
                       .update_all(status: 'expired', responded_at: Time.current, updated_at: Time.current)
    end

    def ensure_respondable!(transfer)
      raise error(Api::ErrorCodes::OWNERSHIP_TRANSFER_EXPIRED, 'expired') if transfer.status == 'expired'
      return if transfer.pending?

      raise error(Api::ErrorCodes::INVALID_STATUS_TRANSITION, 'not_pending')
    end

    def ensure_actor_is_recipient!(transfer)
      return if transfer.to_user_id == @actor.id

      raise error(Api::ErrorCodes::NOT_FOUND, 'not_recipient')
    end

    def track(transfer, action)
      ActivityLogJob.perform_later(
        'timestamp' => Time.current.utc, 'user_id' => @actor.id,
        'role' => @actor.moderator? ? 'moderator' : 'user',
        'action' => action, 'entity_type' => 'OwnershipTransfer', 'entity_id' => transfer.id.to_s,
        'result' => 'success', 'ip' => Current.ip, 'user_agent' => Current.user_agent,
        'request_id' => Current.request_id, 'metadata' => { 'organization_id' => transfer.organization_id }
      )
    end
  end
end
