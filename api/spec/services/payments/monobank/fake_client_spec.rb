# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::Monobank::FakeClient do
  subject(:client) { described_class.new }

  it 'creates an invoice without network calls' do
    result = client.create_invoice(
      amount: 500,
      redirect_url: 'https://app.example/ok',
      web_hook_url: 'https://api.example/hook',
      validity: 900
    )

    expect(result).to include('invoiceId', 'pageUrl')
    expect(client.invoices[result['invoiceId']]['amount']).to eq(500)
    expect(WebMock).not_to have_requested(:any, /.*/)
  end

  it 'can force create failures for specs' do
    client.fail_next_create!
    expect {
      client.create_invoice(
        amount: 1,
        redirect_url: 'https://app.example/ok',
        web_hook_url: 'https://api.example/hook',
        validity: 900
      )
    }.to raise_error(Payments::Monobank::Client::ApiError)
  end
end
