# frozen_string_literal: true

module Orders
  # Returns reserved ticket quantities to sale and optionally sets a terminal status.
  class ReleaseReservation
    def self.call(order:, status: nil)
      new(order: order, status: status).call
    end

    def initialize(order:, status:)
      @order = order
      @status = status
    end

    def call
      Order.transaction do
        order = Order.lock.find(@order.id)
        order.order_items.order(:ticket_type_id).each do |item|
          ticket_type = TicketType.lock.find(item.ticket_type_id)
          new_sold = [ ticket_type.sold_quantity - item.quantity, 0 ].max
          ticket_type.update!(sold_quantity: new_sold)
        end
        attrs = { reserved_until: nil }
        attrs[:status] = @status if @status
        order.update!(attrs)
        order
      end
    end
  end
end
