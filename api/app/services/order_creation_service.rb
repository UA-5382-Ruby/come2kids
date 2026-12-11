# frozen_string_literal: true

class OrderCreationService
  class EventNotPublishedError < StandardError; end
  class TicketsSoldOutError < StandardError; end
  class IdempotencyConflictError < StandardError; end
  class InvalidQuantityError < StandardError; end
  class InvoiceCreationError < StandardError; end

  RESERVATION_TTL = 15.minutes

  def initialize(user:, event:, ticket_type_id:, quantity:, idempotency_key: nil,
                 monobank_client: Payments::Monobank::ClientResolver.client)
    @user = user
    @event = event
    @ticket_type_id = ticket_type_id
    @quantity = quantity
    @idempotency_key = idempotency_key
    @monobank_client = monobank_client
  end

  def call
    unless (@quantity.is_a?(Integer) && @quantity.positive?) ||
           (@quantity.is_a?(String) && @quantity.match?(/\A[0-9]+\z/) && @quantity.to_i.positive?)
      raise InvalidQuantityError, I18n.t('errors.orders.invalid_quantity')
    end
    @quantity = @quantity.to_i

    existing_order = find_existing_order
    return existing_order if existing_order

    raise EventNotPublishedError, I18n.t('errors.orders.event_not_published') unless @event.ticket_sales_open?

    order = reserve_order!
    return order if order.paid?

    create_invoice_or_release!(order)
    order.reload
  end

  private

  def find_existing_order
    return if @idempotency_key.blank?

    order = Order.find_by(idempotency_key: @idempotency_key)
    if order && order.user_id != @user.id
      raise IdempotencyConflictError, I18n.t('errors.orders.idempotency_conflict')
    end
    order
  end

  def reserve_order!
    Order.transaction do
      if @idempotency_key.present?
        connection = Order.connection
        connection.execute("SELECT pg_advisory_xact_lock(hashtextextended(#{connection.quote(@idempotency_key)}, 0))")
        existing_order = find_existing_order
        next existing_order if existing_order
      end

      ticket_type = @event.ticket_types.lock.find(@ticket_type_id)

      if ticket_type.sold_quantity + @quantity > ticket_type.total_quantity
        raise TicketsSoldOutError, I18n.t('errors.orders.tickets_sold_out')
      end

      total_amount = ticket_type.price * @quantity
      status = total_amount.zero? ? 'paid' : 'pending'
      reserved_until = status == 'pending' ? RESERVATION_TTL.from_now : nil

      order = Order.create!(
        user: @user,
        event: @event,
        total_amount: total_amount,
        currency: ticket_type.currency,
        status: status,
        idempotency_key: @idempotency_key,
        reserved_until: reserved_until
      )

      order.order_items.create!(
        ticket_type: ticket_type,
        quantity: @quantity,
        unit_price: ticket_type.price
      )

      ticket_type.update!(sold_quantity: ticket_type.sold_quantity + @quantity)
      Orders::IssueTickets.call(order: order) if order.paid?
      order
    end
  end

  def create_invoice_or_release!(order)
    result = Payments::CreateInvoice.call(order: order, client: @monobank_client)
    return if result.success?

    Payments::Log.warn(msg: 'order_invoice_failed_releasing', order_id: order.id)
    Orders::ReleaseReservation.call(order: order, status: :failed)
    raise InvoiceCreationError, I18n.t('errors.orders.invoice_creation_failed')
  end
end
