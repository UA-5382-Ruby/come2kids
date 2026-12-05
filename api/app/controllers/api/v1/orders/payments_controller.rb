# frozen_string_literal: true

module Api
  module V1
    module Orders
      class PaymentsController < ApplicationController
        before_action :authenticate_user!

        def create
          order = Order.find(params[:order_id])
          authorize order, :create_payment?

          result = Payments::CreateInvoice.call(order: order)
          if result.success?
            render_resource order.reload, blueprint: Api::OrderBlueprint, status: :created
          else
            render_error(
              code: 'PAYMENT_INVOICE_FAILED',
              message: result.failure.message,
              status: :unprocessable_entity
            )
          end
        end
      end
    end
  end
end
