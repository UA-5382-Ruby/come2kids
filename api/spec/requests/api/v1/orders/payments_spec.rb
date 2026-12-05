# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'POST /api/v1/orders/:order_id/payments', type: :request do
  let(:user) { create(:user) }
  let(:other) { create(:user) }
  let(:order) { create(:order, user: user, status: :pending, total_amount: 300, reserved_until: 10.minutes.from_now) }
  let(:token) { JwtService.encode(user) }

  it 'creates a new invoice for the order owner' do
    post "/api/v1/orders/#{order.id}/payments", headers: { 'Authorization' => "Bearer #{token}" }

    expect(response).to have_http_status(:created)
    body = JSON.parse(response.body)
    expect(body.dig('data', 'pageUrl')).to be_present
    expect(order.payments.count).to eq(1)
  end

  it 'forbids another user' do
    post "/api/v1/orders/#{order.id}/payments",
         headers: { 'Authorization' => "Bearer #{JwtService.encode(other)}" }

    expect(response).to have_http_status(:forbidden)
  end
end
