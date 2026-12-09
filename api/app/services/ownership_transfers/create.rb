# frozen_string_literal: true

module OwnershipTransfers
  class Create < Base
    TTL = 7.days

    def initialize(organization_id:, actor:, email:)
      @organization_id = organization_id
      @actor = actor
      @email = email.to_s.strip
    end

    def call
      transfer = nil
      ApplicationRecord.transaction do
        organization = Organization.lock.find(@organization_id)
        ensure_organization!(organization)
        recipient = User.find_by(email: @email)
        validate_recipient!(recipient)
        ensure_no_pending!(organization)

        transfer = OwnershipTransfer.create!(
          organization: organization, from_user: @actor, to_user: recipient,
          status: 'pending', expires_at: TTL.from_now
        )
        Notifier.requested(transfer)
      end
      track(transfer, 'ownership_transfer.created')
      Success(transfer)
    rescue StandardError => e
      Failure(e)
    end

    private

    def ensure_organization!(organization)
      return if organization.status == 'approved' && organization.deleted_at.nil?

      raise error(Api::ErrorCodes::INVALID_STATUS_TRANSITION, 'organization_not_approved')
    end

    def validate_recipient!(recipient)
      raise invalid('recipient_not_found') if recipient.nil?
      raise invalid('recipient_is_self') if recipient.id == @actor.id
      raise invalid('recipient_not_verified') if recipient.email_confirmed_at.nil?
      raise invalid('recipient_blocked') if recipient.blocked_at.present?
      return unless CompanyMember.exists?(user_id: recipient.id, role_id: Role::OWNER_ID)

      raise error(Api::ErrorCodes::RECIPIENT_ALREADY_OWNER, 'recipient_is_owner')
    end

    def ensure_no_pending!(organization)
      return unless OwnershipTransfer.exists?(organization_id: organization.id, status: 'pending')

      raise error(Api::ErrorCodes::OWNERSHIP_TRANSFER_PENDING, 'pending_exists')
    end
  end
end
