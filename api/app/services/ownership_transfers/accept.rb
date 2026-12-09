# frozen_string_literal: true

module OwnershipTransfers
  class Accept < Base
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
        raise error(Api::ErrorCodes::RECIPIENT_ALREADY_OWNER, 'recipient_is_owner') if recipient_owns_organization?

        swap_roles!(transfer)
        transfer.update!(status: 'accepted', responded_at: Time.current)
        Notifier.accepted(transfer)
      end
      track(transfer, 'ownership_transfer.accepted')
      Success(transfer)
    rescue StandardError => e
      Failure(e)
    end

    private

    def recipient_owns_organization?
      CompanyMember.exists?(user_id: @actor.id, role_id: Role::OWNER_ID)
    end

    def swap_roles!(transfer)
      members = CompanyMember.where(organization_id: transfer.organization_id).lock.to_a
      owner = members.find { |m| m.role_id == Role::OWNER_ID }
      recipient_member = members.find { |m| m.user_id == transfer.to_user_id }

      recipient_member&.destroy!
      owner&.update!(role_id: Role::MANAGER_ID)
      CompanyMember.create!(
        organization_id: transfer.organization_id, user_id: transfer.to_user_id,
        role_id: Role::OWNER_ID, added_by_id: transfer.from_user_id
      )
    end
  end
end
