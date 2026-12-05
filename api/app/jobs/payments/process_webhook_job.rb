# frozen_string_literal: true

module Payments
  class ProcessWebhookJob < ApplicationJob
    queue_as :default

    def perform(payload)
      invoice_id = payload['invoiceId'] || payload[:invoiceId]
      return if invoice_id.blank?

      payment = Payment.find_by(invoice_id: invoice_id)
      return if payment.blank?

      modified_at = parse_time(payload['modifiedDate'] || payload[:modifiedDate])
      ApplyStatus.call(
        payment: payment,
        remote_status: payload['status'] || payload[:status],
        modified_at: modified_at,
        err_code: payload['errCode'] || payload[:errCode],
        failure_reason: payload['failureReason'] || payload[:failureReason],
        payload: payload
      )
    end

    private

    def parse_time(value)
      return if value.blank?

      Time.zone.parse(value.to_s)
    rescue ArgumentError, TypeError
      nil
    end
  end
end
