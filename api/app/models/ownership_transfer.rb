# frozen_string_literal: true

class OwnershipTransfer < ApplicationRecord
  STATUSES = %w[pending accepted declined cancelled expired].freeze

  belongs_to :organization
  belongs_to :from_user, class_name: 'User'
  belongs_to :to_user, class_name: 'User'

  validates :status, inclusion: { in: STATUSES }
  validates :expires_at, presence: true

  scope :expired_pending, -> { where(status: 'pending').where(expires_at: ..Time.current) }

  def pending?
    status == 'pending'
  end
end
