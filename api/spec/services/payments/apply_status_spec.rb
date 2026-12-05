# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::ApplyStatus do
  let(:user) { create(:user) }
  let(:event) { create(:event, :published) }
  let(:ticket_type) { create(:ticket_type, event: event, price: 100, total_quantity: 5, sold_quantity: 1) }
  let(:order) do
    create(:order, user: user, event: event, status: :pending, total_amount: 100, reserved_until: 10.minutes.from_now).tap do |o|
      create(:order_item, order: o, ticket_type: ticket_type, quantity: 1, unit_price: 100)
    end
  end
  let(:payment) { create(:payment, order: order, amount: 100, status: 'created') }

  it 'issues tickets and marks paid on success' do
    expect {
      described_class.call(payment: payment, remote_status: 'success', modified_at: Time.current)
    }.to change(Ticket, :count).by(1)

    expect(order.reload).to be_paid
    expect(payment.reload).to be_success
    expect(EmailOutbox.where(dedup_key: "ticket_purchase:#{order.id}")).to exist
  end

  it 'is idempotent for duplicate success' do
    described_class.call(payment: payment, remote_status: 'success', modified_at: Time.current)
    expect {
      described_class.call(payment: payment, remote_status: 'success', modified_at: Time.current + 1.second)
    }.not_to change(Ticket, :count)
  end

  it 'marks failed without releasing the reservation hold' do
    sold_before = ticket_type.reload.sold_quantity
    described_class.call(
      payment: payment,
      remote_status: 'failure',
      modified_at: Time.current,
      err_code: 'X',
      failure_reason: 'declined'
    )

    expect(order.reload).to be_failed
    expect(order.reserved_until).to be_present
    expect(ticket_type.reload.sold_quantity).to eq(sold_before)
    expect(payment.reload.err_code).to eq('X')
  end

  it 'ignores reversed without refunding' do
    described_class.call(payment: payment, remote_status: 'success', modified_at: Time.current)
    expect {
      described_class.call(payment: payment, remote_status: 'reversed', modified_at: Time.current + 1.second)
    }.not_to change { order.reload.status }
    expect(order.tickets.count).to eq(1)
  end

  it 'ignores stale modifiedDate' do
    payment.update!(remote_modified_at: Time.current)
    described_class.call(
      payment: payment,
      remote_status: 'success',
      modified_at: 1.minute.ago
    )
    expect(order.reload).to be_pending
  end
end
