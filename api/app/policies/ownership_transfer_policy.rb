# frozen_string_literal: true

class OwnershipTransferPolicy < ApplicationPolicy
  def create?
    owner_of_organization?
  end

  def cancel?
    owner_of_organization?
  end

  def accept?
    record.to_user_id == user.id
  end

  def decline?
    record.to_user_id == user.id
  end

  private

  def owner_of_organization?
    CompanyMember.exists?(organization_id: record.organization_id, user_id: user.id, role_id: Role::OWNER_ID)
  end
end
