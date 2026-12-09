# frozen_string_literal: true

module Api
  module V1
    module Orders
      class PaymentsController < ApplicationController
        before_action :authenticate_user!

        def create
          order = Order.find(params[:order_id])
          authorize order, :create_payment?

          result = ::Payments::CreateInvoice.call(order: order)
          if result.success?
            ::Payments::Log.info(msg: 'invoice_retry_ok', order_id: order.id, payment_id: result.value!.id)
            render_resource order.reload, blueprint: Api::OrderBlueprint, status: :created
          else
            ::Payments::Log.warn(msg: 'invoice_retry_failed', order_id: order.id, error: result.failure.class.name)
            render_error(
              code: 'PAYMENT_INVOICE_FAILED',
              message: result.failure.message,
              status: :unprocessable_content
            )
          end
        end
      end
    end
  end
end
