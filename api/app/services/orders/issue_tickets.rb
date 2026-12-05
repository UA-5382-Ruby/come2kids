# frozen_string_literal: true

module Orders
  # Issues one Ticket row per unit on each order item (idempotent if tickets already exist).
  class IssueTickets
    def self.call(order:)
      new(order: order).call
    end

    def initialize(order:)
      @order = order
    end

    def call
      @order.order_items.includes(:tickets, :ticket_type).find_each do |item|
        missing = item.quantity - item.tickets.size
        next if missing <= 0

        missing.times do
          item.tickets.create!(user: @order.user, event: @order.event)
        end
      end
    end
  end
end
