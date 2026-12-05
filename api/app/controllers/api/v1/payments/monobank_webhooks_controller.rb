# frozen_string_literal: true

module Api
  module V1
    module Payments
      class MonobankWebhooksController < ApplicationController
        skip_after_action :verify_authorized

        # monobank calls this endpoint; no JWT.
        def create
          raw_body = request.raw_post
          signature = request.headers['X-Sign'].to_s

          verifier = ::Payments::Monobank::SignatureVerifier.new
          unless verifier.valid?(raw_body: raw_body, signature_base64: signature)
            ::Payments::Log.warn(msg: 'webhook_invalid_signature')
            return head :unauthorized
          end

          payload = JSON.parse(raw_body)
          ::Payments::ProcessWebhookJob.perform_later(payload)
          ::Payments::Log.info(
            msg: 'webhook_accepted',
            invoice_id: payload['invoiceId'],
            status: payload['status']
          )
          head :ok
        rescue JSON::ParserError
          ::Payments::Log.warn(msg: 'webhook_invalid_json')
          head :bad_request
        end
      end
    end
  end
end
