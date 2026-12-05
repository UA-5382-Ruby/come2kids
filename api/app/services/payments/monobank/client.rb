# frozen_string_literal: true

require 'faraday'
require 'faraday/retry'

module Payments
  module Monobank
    # Thin Faraday wrapper around monobank acquiring (test token only for the internship).
    class Client
      Error = Class.new(StandardError)
      ApiError = Class.new(Error)
      NetworkError = Class.new(Error)

      DEFAULT_BASE_URL = 'https://api.monobank.ua'
      DEFAULT_TIMEOUT = 10

      def initialize(token: ENV.fetch('MONOBANK_TOKEN'),
                     base_url: ENV.fetch('MONOBANK_API_BASE_URL', DEFAULT_BASE_URL),
                     connection: nil)
        @token = token
        @base_url = base_url
        @connection = connection || build_connection
      end

      def create_invoice(amount:, ccy: 980, redirect_url:, web_hook_url:, validity:, merchant_paym_info: nil)
        body = {
          amount: amount,
          ccy: ccy,
          redirectUrl: redirect_url,
          webHookUrl: web_hook_url,
          validity: validity
        }
        body[:merchantPaymInfo] = merchant_paym_info if merchant_paym_info.present?

        request(:post, '/api/merchant/invoice/create', body: body)
      end

      def invoice_status(invoice_id:)
        request(:get, '/api/merchant/invoice/status', params: { invoiceId: invoice_id })
      end

      def public_key
        request(:get, '/api/merchant/pubkey')
      end

      private

      def build_connection
        Faraday.new(url: @base_url) do |f|
          f.request :json
          f.request :retry, retry_options
          f.response :json, content_type: /\bjson$/
          f.adapter Faraday.default_adapter
          f.options.timeout = DEFAULT_TIMEOUT
          f.options.open_timeout = DEFAULT_TIMEOUT
        end
      end

      def retry_options
        {
          max: 3,
          interval: 0.5,
          interval_randomness: 0.2,
          backoff_factor: 2,
          retry_statuses: [ 429, 500, 502, 503, 504 ],
          methods: %i[get post],
          exceptions: [
            Faraday::TimeoutError,
            Faraday::ConnectionFailed,
            Faraday::RetriableResponse
          ],
          retry_block: lambda { |env:, options:, retry_count:, exception:, will_retry_in:|
            Payments::Log.warn(
              msg: 'monobank_retry',
              path: env.url.path,
              status: env.status,
              retry_count: retry_count,
              error: exception&.class&.name,
              will_retry_in: will_retry_in,
              max: options.max
            )
          }
        }
      end

      def request(method, path, body: nil, params: nil)
        Payments::Log.info(msg: 'monobank_request', method: method, path: path)
        response = @connection.run_request(method, path, body, request_headers) do |req|
          req.params.update(params) if params
        end

        unless response.success?
          Payments::Log.warn(msg: 'monobank_api_error', method: method, path: path, status: response.status)
          raise ApiError, "monobank HTTP #{response.status}"
        end

        Payments::Log.info(msg: 'monobank_response', method: method, path: path, status: response.status)
        response.body
      rescue Faraday::TimeoutError, Faraday::ConnectionFailed => e
        Payments::Log.warn(msg: 'monobank_network_error', method: method, path: path, error: e.class.name)
        raise NetworkError, e.message
      end

      def request_headers
        {
          'X-Token' => @token,
          'Accept' => 'application/json',
          'Content-Type' => 'application/json'
        }
      end
    end
  end
end
