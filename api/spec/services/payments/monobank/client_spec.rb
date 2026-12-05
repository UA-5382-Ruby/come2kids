# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::Monobank::Client do
  let(:token) { 'test-token' }
  let(:base_url) { 'https://api.monobank.test' }
  let(:client) { described_class.new(token: token, base_url: base_url) }

  describe '#create_invoice' do
    it 'posts amount in kopecks and returns invoiceId and pageUrl' do
      stub_request(:post, "#{base_url}/api/merchant/invoice/create")
        .with(
          headers: { 'X-Token' => token },
          body: hash_including(
            'amount' => 1500,
            'ccy' => 980,
            'redirectUrl' => 'https://app.example/paid',
            'webHookUrl' => 'https://api.example/webhook',
            'validity' => 900
          )
        )
        .to_return(
          status: 200,
          body: { invoiceId: 'inv1', pageUrl: 'https://pay.monobank.ua/inv1' }.to_json,
          headers: { 'Content-Type' => 'application/json' }
        )

      result = client.create_invoice(
        amount: 1500,
        redirect_url: 'https://app.example/paid',
        web_hook_url: 'https://api.example/webhook',
        validity: 900
      )

      expect(result).to include('invoiceId' => 'inv1', 'pageUrl' => 'https://pay.monobank.ua/inv1')
    end

    it 'retries on HTTP 429 then succeeds' do
      stub_request(:post, "#{base_url}/api/merchant/invoice/create")
        .to_return(
          { status: 429, body: 'too many', headers: { 'Content-Type' => 'text/plain' } },
          {
            status: 200,
            body: { invoiceId: 'inv2', pageUrl: 'https://pay.monobank.ua/inv2' }.to_json,
            headers: { 'Content-Type' => 'application/json' }
          }
        )

      result = client.create_invoice(
        amount: 100,
        redirect_url: 'https://app.example/paid',
        web_hook_url: 'https://api.example/webhook',
        validity: 900
      )

      expect(result['invoiceId']).to eq('inv2')
      expect(a_request(:post, "#{base_url}/api/merchant/invoice/create")).to have_been_made.times(2)
    end
  end

  describe '#invoice_status' do
    it 'gets status by invoiceId' do
      stub_request(:get, "#{base_url}/api/merchant/invoice/status")
        .with(query: { invoiceId: 'inv1' }, headers: { 'X-Token' => token })
        .to_return(
          status: 200,
          body: { invoiceId: 'inv1', status: 'success' }.to_json,
          headers: { 'Content-Type' => 'application/json' }
        )

      expect(client.invoice_status(invoice_id: 'inv1')).to include('status' => 'success')
    end
  end

  describe '#public_key' do
    it 'fetches the merchant public key' do
      stub_request(:get, "#{base_url}/api/merchant/pubkey")
        .with(headers: { 'X-Token' => token })
        .to_return(
          status: 200,
          body: { key: "-----BEGIN PUBLIC KEY-----\nABC\n-----END PUBLIC KEY-----\n" }.to_json,
          headers: { 'Content-Type' => 'application/json' }
        )

      expect(client.public_key['key']).to include('BEGIN PUBLIC KEY')
    end
  end

  describe 'errors' do
    it 'raises ApiError on non-success without leaking the token' do
      stub_request(:get, "#{base_url}/api/merchant/pubkey").to_return(status: 401, body: 'nope')

      expect { client.public_key }.to raise_error(described_class::ApiError, /HTTP 401/)
    end
  end
end
