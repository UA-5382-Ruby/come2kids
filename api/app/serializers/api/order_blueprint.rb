# frozen_string_literal: true

module Api
  class OrderBlueprint < Blueprinter::Base
    identifier :id
    fields :event_id, :status, :currency

    field :amountMinor do |order|
      order.total_amount
    end

    field :reserved_until do |order|
      order.reserved_until&.utc&.iso8601(3)
    end

    field :created_at do |order|
      order.created_at&.utc&.iso8601(3)
    end

    field :pageUrl do |order|
      order.payments.order(created_at: :desc).limit(1).pick(:page_url)
    end

    field :paymentStatus do |order|
      order.payments.order(created_at: :desc).limit(1).pick(:status)
    end

    association :tickets, blueprint: Api::TicketBlueprint
  end
end
