# frozen_string_literal: true

class Payment < ApplicationRecord
  PROVIDER_MONOBANK = 'monobank'
  STATUSES = %w[created processing success failure expired].freeze

  belongs_to :order

  enum :status, STATUSES.index_with(&:itself), validate: true

  validates :provider, presence: true
  validates :invoice_id, presence: true, uniqueness: true
  validates :page_url, presence: true
  validates :amount, presence: true, numericality: { greater_than_or_equal_to: 0 }
  validates :currency, presence: true
end
