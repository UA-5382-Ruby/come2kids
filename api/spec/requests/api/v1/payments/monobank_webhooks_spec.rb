# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'POST /api/v1/payments/monobank/webhook', type: :request do
  let(:ec_key) { OpenSSL::PKey::EC.generate('prime256v1') }
  let(:pem) { ec_key.public_to_pem }
  let(:payload) do
    {
      'invoiceId' => 'inv-webhook-1',
      'status' => 'success',
      'modifiedDate' => Time.current.utc.iso8601(3)
    }
  end
  let(:raw_body) { payload.to_json }
  let(:signature) do
    Base64.strict_encode64(ec_key.sign(OpenSSL::Digest.new('SHA256'), raw_body))
  end

  before do
    fake = Payments::Monobank::FakeClient.new
    allow(fake).to receive(:public_key).and_return({ 'key' => pem })
    Payments::Monobank::ClientResolver.use(fake)
    Rails.cache.delete(Payments::Monobank::SignatureVerifier::CACHE_KEY)

    order = create(:order, status: :pending, reserved_until: 10.minutes.from_now)
    create(:order_item, order: order, quantity: 1)
    create(:payment, order: order, invoice_id: 'inv-webhook-1')
  end

  it 'accepts a signed payload and enqueues processing' do
    expect {
      post '/api/v1/payments/monobank/webhook',
           params: raw_body,
           headers: { 'CONTENT_TYPE' => 'application/json', 'X-Sign' => signature }
    }.to have_enqueued_job(Payments::ProcessWebhookJob)

    expect(response).to have_http_status(:ok)
  end

  it 'rejects an unsigned payload' do
    allow(Payments::Log).to receive(:warn)

    post '/api/v1/payments/monobank/webhook',
         params: raw_body,
         headers: { 'CONTENT_TYPE' => 'application/json' }

    expect(response).to have_http_status(:unauthorized)
    expect(Payments::Log).to have_received(:warn).with(hash_including(msg: 'webhook_invalid_signature'))
  end
end
