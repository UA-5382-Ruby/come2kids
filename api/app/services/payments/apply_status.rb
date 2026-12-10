# frozen_string_literal: true

module Payments
  # Maps a monobank invoice status onto Order / Payment and runs side effects.
  class ApplyStatus
    include Dry::Monads[:result]

    def self.call(payment:, remote_status:, modified_at: nil, err_code: nil, failure_reason: nil, payload: nil)
      new(
        payment: payment,
        remote_status: remote_status,
        modified_at: modified_at,
        err_code: err_code,
        failure_reason: failure_reason,
        payload: payload
      ).call
    end

    def initialize(payment:, remote_status:, modified_at:, err_code:, failure_reason:, payload:)
      @payment = payment
      @remote_status = remote_status.to_s
      @modified_at = modified_at
      @err_code = err_code
      @failure_reason = failure_reason
      @payload = payload
    end

    def call
      if @remote_status == 'reversed'
        Payments::Log.info(msg: 'status_ignored_reversed', payment_id: @payment.id, order_id: @payment.order_id)
        return Success(:ignored_reversed)
      end

      Order.transaction do
        payment = Payment.lock.find(@payment.id)
        order = Order.lock.find(payment.order_id)
        from_status = order.status

        if stale?(payment)
          Payments::Log.info(
            msg: 'status_stale',
            payment_id: payment.id,
            order_id: order.id,
            remote_status: @remote_status
          )
          next Success(:stale)
        end

        case @remote_status
        when 'created', 'processing'
          payment.update!(payment_attrs('processing'))
        when 'success'
          apply_success!(payment, order)
        when 'failure'
          apply_failure!(payment, order)
        when 'expired'
          apply_expired!(payment, order)
        else
          Payments::Log.info(msg: 'status_unknown', payment_id: payment.id, remote_status: @remote_status)
          next Success(:unknown)
        end

        Payments::Log.info(
          msg: 'status_applied',
          payment_id: payment.id,
          order_id: order.id,
          invoice_id: payment.invoice_id,
          remote_status: @remote_status,
          from_status: from_status,
          to_status: order.reload.status
        )
        ActivityLogs::LogService.call(
          user_id: order.user_id,
          role: order.user&.platform_role&.downcase || 'user',
          action: 'payment.status_changed',
          entity_type: 'Payment',
          entity_id: payment.id,
          result: @remote_status == 'failure' ? 'failure' : 'success',
          ip: Current.ip,
          user_agent: Current.user_agent,
          request_id: Current.request_id,
          metadata: {
            order_id: order.id,
            invoice_id: payment.invoice_id,
            remote_status: @remote_status,
            from_status: from_status,
            to_status: order.status
          }
        )
        Success(:applied)
      end
    end

    private

    def stale?(payment)
      return false if @modified_at.blank?
      return false if payment.remote_modified_at.blank?

      @modified_at <= payment.remote_modified_at
    end

    def payment_attrs(status)
      {
        status: status,
        remote_modified_at: @modified_at || payment_remote_or_now,
        last_webhook_payload: @payload,
        err_code: @err_code,
        failure_reason: @failure_reason
      }.compact
    end

    def payment_remote_or_now
      @payment.remote_modified_at || Time.current
    end

    def apply_success!(payment, order)
      payment.update!(payment_attrs('success'))
      return if order.paid?

      order.update!(status: :paid, reserved_until: nil)
      Orders::IssueTickets.call(order: order)
      Emails::EnqueuePurchase.call(order)
    end

    def apply_failure!(payment, order)
      payment.update!(payment_attrs('failure').merge(err_code: @err_code, failure_reason: @failure_reason))
      return if order.paid?

      # Keep reserved_until so the buyer can retry with a new invoice (FR-PAY-7).
      order.update!(status: :failed)
    end

    def apply_expired!(payment, order)
      payment.update!(payment_attrs('expired'))
      return if order.paid? || order.expired?

      Orders::ReleaseReservation.call(order: order, status: :expired)
    end
  end
end
