# frozen_string_literal: true

FactoryBot.define do
  factory :payment do
    association :order
    provider { Payment::PROVIDER_MONOBANK }
    sequence(:invoice_id) { |n| "inv-#{n}" }
    page_url { "https://pay.monobank.ua/#{invoice_id}" }
    amount { order.total_amount }
    currency { '980' }
    status { 'created' }
  end
end
