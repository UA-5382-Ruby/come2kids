# frozen_string_literal: true

class TicketPolicy < ApplicationPolicy
  def my?
    user.present?
  end

  def show?
    user.present? && record.user_id == user.id
  end

  def qr?
    record.user_id == user.id
  end

  def pdf?
    user.present? && (record.user_id == user.id || user.moderator? ||
      CompanyMember.exists?(organization_id: record.event.organization_id, user_id: user.id))
  end
end
