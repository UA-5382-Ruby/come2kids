# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::ReconcilePendingJob, type: :job do
  let(:order) { create(:order, status: :pending, total_amount: 200, reserved_until: 5.minutes.from_now) }
  let!(:payment) { create(:payment, order: order, invoice_id: 'inv-rec-1', status: 'created') }
  let(:fake) { Payments::Monobank::FakeClient.new }

  before do
    Payments::Monobank::ClientResolver.use(fake)
    create(:order_item, order: order, quantity: 1)
    fake.stub_status('inv-rec-1', {
      'invoiceId' => 'inv-rec-1',
      'status' => 'success',
      'modifiedDate' => Time.current.utc.iso8601(3)
    })
  end

  it 'applies remote success when the webhook was missed' do
    described_class.perform_now
    expect(order.reload).to be_paid
    expect(payment.reload).to be_success
  end
end
