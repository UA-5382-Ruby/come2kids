# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Order create activity logging', type: :request do
  let(:user) { create(:user) }
  let(:event) { create(:event, :published) }
  let!(:ticket_type) { create(:ticket_type, event: event, price: 0, total_quantity: 5) }
  let(:headers) do
    {
      'Authorization' => "Bearer #{JwtService.encode(user)}",
      'Idempotency-Key' => 'activity-log-order-1'
    }
  end

  before { allow(ActivityLogs::LogService).to receive(:call).and_call_original }

  it 'writes an order.create activity log on success' do
    post "/api/v1/events/#{event.id}/orders",
         params: { ticket_type_id: ticket_type.id, quantity: 1 },
         headers: headers

    expect(response).to have_http_status(:created)
    expect(ActivityLogs::LogService).to have_received(:call).with(
      hash_including(action: 'order.create', result: 'success')
    )
  end
end
