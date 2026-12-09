# frozen_string_literal: true

FactoryBot.define do
  factory :ownership_transfer do
    organization
    association :from_user, factory: :user
    association :to_user, factory: :user
    status { 'pending' }
    expires_at { 7.days.from_now }
  end
end
