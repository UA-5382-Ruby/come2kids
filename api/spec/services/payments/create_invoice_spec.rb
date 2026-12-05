# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::CreateInvoice do
  let(:order) { create(:order, status: :pending, total_amount: 500, reserved_until: 10.minutes.from_now) }
  let(:fake) { Payments::Monobank::FakeClient.new }

  it 'stores invoiceId and pageUrl on a payment' do
    result = described_class.call(order: order, client: fake)

    expect(result).to be_success
    payment = result.value!
    expect(payment.invoice_id).to be_present
    expect(payment.page_url).to start_with('https://pay.monobank.ua/')
    expect(fake.create_calls.last[:amount]).to eq(500)
  end

  it 'fails when the reservation is no longer valid' do
    order.update!(reserved_until: 1.minute.ago)
    result = described_class.call(order: order, client: fake)
    expect(result).to be_failure
  end
end
