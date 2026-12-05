# frozen_string_literal: true

require 'rails_helper'

RSpec.describe Payments::Log do
  it 'writes JSON without blocked secret keys' do
    allow(Rails.logger).to receive(:info)

    described_class.info(msg: 'monobank_request', token: 'secret', page_url: 'https://pay.example', path: '/x')

    expect(Rails.logger).to have_received(:info) do |payload|
      data = JSON.parse(payload)
      expect(data['msg']).to eq('monobank_request')
      expect(data['component']).to eq('payments')
      expect(data).not_to have_key('token')
      expect(data).not_to have_key('page_url')
    end
  end
end
