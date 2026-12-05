# frozen_string_literal: true

module Payments
  # Creates a monobank invoice for a paid order and stores the Payment row.
  class CreateInvoice
    include Dry::Monads[:result]

    class Error < StandardError; end
    class ReservationInvalid < Error; end

    def self.call(order:, client: Monobank::ClientResolver.client)
      new(order: order, client: client).call
    end

    def initialize(order:, client:)
      @order = order
      @client = client
    end

    def call
      unless retryable?
        Payments::Log.warn(msg: 'invoice_skipped_invalid_reservation', order_id: @order.id, status: @order.status)
        return Failure(ReservationInvalid.new('Order is not awaiting payment'))
      end

      response = @client.create_invoice(
        amount: amount_minor,
        ccy: 980,
        redirect_url: ENV.fetch('MONOBANK_REDIRECT_URL'),
        web_hook_url: ENV.fetch('MONOBANK_WEBHOOK_URL'),
        validity: validity_seconds,
        merchant_paym_info: {
          reference: @order.id.to_s,
          destination: "Order #{@order.id}"
        }
      )

      payment = @order.payments.create!(
        provider: Payment::PROVIDER_MONOBANK,
        invoice_id: response.fetch('invoiceId'),
        page_url: response.fetch('pageUrl'),
        amount: amount_minor,
        currency: '980',
        status: 'created'
      )

      Payments::Log.info(
        msg: 'invoice_created',
        order_id: @order.id,
        payment_id: payment.id,
        invoice_id: payment.invoice_id,
        amount: payment.amount
      )
      Success(payment)
    rescue Monobank::Client::Error => e
      Payments::Log.warn(msg: 'invoice_create_failed', order_id: @order.id, error: e.class.name)
      Failure(e)
    end

    private

    def retryable?
      return false unless @order.pending? || @order.failed?
      return false if @order.reserved_until.blank?

      @order.reserved_until > Time.current
    end

    def amount_minor
      # TicketType prices are already stored in minor units (kopecks) on orders.total_amount.
      @order.total_amount
    end

    def validity_seconds
      seconds = (@order.reserved_until - Time.current).to_i
      [ seconds, 60 ].max
    end
  end
end
