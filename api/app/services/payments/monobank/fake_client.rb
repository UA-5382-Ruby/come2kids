# frozen_string_literal: true

require 'openssl'
require 'base64'

module Payments
  module Monobank
    # In-memory double used by specs. Never talks to the network.
    class FakeClient
      attr_reader :invoices, :create_calls, :status_calls, :signing_key

      def initialize
        @invoices = {}
        @create_calls = []
        @status_calls = []
        @create_error = nil
        @status_overrides = {}
        @signing_key = OpenSSL::PKey::EC.generate('prime256v1')
      end

      def fail_next_create!(error = Client::ApiError.new('forced failure'))
        @create_error = error
      end

      def stub_status(invoice_id, payload)
        @status_overrides[invoice_id] = payload
      end

      def create_invoice(amount:, ccy: 980, redirect_url:, web_hook_url:, validity:, merchant_paym_info: nil)
        @create_calls << {
          amount: amount,
          ccy: ccy,
          redirect_url: redirect_url,
          web_hook_url: web_hook_url,
          validity: validity,
          merchant_paym_info: merchant_paym_info
        }
        raise @create_error if @create_error

        invoice_id = "inv_#{SecureRandom.hex(8)}"
        page_url = "https://pay.monobank.ua/#{invoice_id}"
        @invoices[invoice_id] = {
          'invoiceId' => invoice_id,
          'pageUrl' => page_url,
          'amount' => amount,
          'ccy' => ccy,
          'status' => 'created',
          'modifiedDate' => Time.current.utc.iso8601(3)
        }
        { 'invoiceId' => invoice_id, 'pageUrl' => page_url }
      end

      def invoice_status(invoice_id:)
        @status_calls << invoice_id
        return @status_overrides[invoice_id] if @status_overrides.key?(invoice_id)

        @invoices.fetch(invoice_id) do
          raise Client::ApiError, "unknown invoice #{invoice_id}"
        end
      end

      # Matches monobank `/api/merchant/pubkey`: PEM wrapped in Base64.
      def public_key
        { 'key' => Base64.strict_encode64(@signing_key.public_to_pem) }
      end

      def sign(body)
        Base64.strict_encode64(@signing_key.sign(OpenSSL::Digest.new('SHA256'), body))
      end
    end
  end
end
