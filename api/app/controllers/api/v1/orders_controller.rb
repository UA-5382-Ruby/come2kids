# frozen_string_literal: true

module Api
  module V1
    class OrdersController < ApplicationController
      before_action :authenticate_user!

      def my
        authorize Order
        orders, pagination = paginate_collection(
          Order.where(user: current_user).includes(:payments, tickets: :ticket_type),
          sortable: { created_at: :created_at, status: :status },
          filterable: { status: :status },
          default_sort: :created_at
        )

        render_collection orders, blueprint: Api::OrderBlueprint, pagination: pagination
      end

      def show
        order = Order.includes(:payments, tickets: :ticket_type).find(params[:id])
        authorize order

        render_resource order, blueprint: Api::OrderBlueprint
      end

      def create
        authorize Order
        if request.headers['Idempotency-Key'].blank?
          return render_error(code: 'PARAMETER_MISSING', message: 'Idempotency-Key is required', status: :bad_request)
        end

        event = Event.find(params[:event_id])

        service = OrderCreationService.new(
          user: current_user,
          event: event,
          ticket_type_id: params[:ticket_type_id],
          quantity: params[:quantity],
          idempotency_key: request.headers['Idempotency-Key']
        )

        order = service.call
        log_activity(action: 'order.create', result: 'success', entity: order, metadata: { event_id: event.id })
        App::Log.info(component: 'orders', msg: 'order_created', order_id: order.id, event_id: event.id, status: order.status)
        render_resource order, blueprint: Api::OrderBlueprint, status: :created
      rescue OrderCreationService::IdempotencyConflictError => e
        App::Log.warn(component: 'orders', msg: 'order_create_failed', reason: 'idempotency_conflict')
        render_error(code: 'IDEMPOTENCY_CONFLICT', message: e.message, status: :conflict)
      rescue OrderCreationService::TicketsSoldOutError => e
        App::Log.warn(component: 'orders', msg: 'order_create_failed', reason: 'sold_out', event_id: params[:event_id])
        render_error(code: 'EVENT_SOLD_OUT', message: e.message, status: :unprocessable_content)
      rescue OrderCreationService::InvoiceCreationError => e
        render_error(code: 'PAYMENT_INVOICE_FAILED', message: e.message, status: :unprocessable_content)
      rescue OrderCreationService::EventNotPublishedError, OrderCreationService::InvalidQuantityError => e
        App::Log.warn(component: 'orders', msg: 'order_create_failed', reason: e.class.name.demodulize)
        render_error(code: 'UNPROCESSABLE_ENTITY', message: e.message, status: :unprocessable_content)
      end
    end
  end
end
