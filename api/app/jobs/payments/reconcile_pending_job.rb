# frozen_string_literal: true

module Payments
  class ReconcilePendingJob < ApplicationJob
    queue_as :default

    # Re-check invoices that are not terminal yet (missed / delayed webhooks).
    def perform
      Payments::Log.info(msg: 'reconcile_started')
      checked = 0

      Payment.where(status: %w[created processing]).find_each do |payment|
        order = payment.order
        next unless order.pending? || order.failed?

        checked += 1
        remote = Monobank::ClientResolver.client.invoice_status(invoice_id: payment.invoice_id)
        result = ApplyStatus.call(
          payment: payment,
          remote_status: remote['status'],
          modified_at: parse_time(remote['modifiedDate']),
          err_code: remote['errCode'],
          failure_reason: remote['failureReason'],
          payload: remote
        )
        Payments::Log.info(
          msg: 'reconcile_payment',
          payment_id: payment.id,
          invoice_id: payment.invoice_id,
          remote_status: remote['status'],
          result: result.success? ? result.value! : result.failure.class.name
        )
      rescue Monobank::Client::Error => e
        Payments::Log.warn(msg: 'reconcile_client_error', payment_id: payment.id, error: e.class.name)
      end

      Payments::Log.info(msg: 'reconcile_finished', checked: checked)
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
