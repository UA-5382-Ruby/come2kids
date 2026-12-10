# frozen_string_literal: true

require 'rails_helper'

RSpec.describe App::Log do
  after { Current.reset }

  it 'writes JSON with level, timestamp, component and request_id' do
    Current.request_id = 'req-123'
    allow(Rails.logger).to receive(:info)

    described_class.info(component: 'auth', msg: 'login_ok', user_id: 1)

    expect(Rails.logger).to have_received(:info) do |payload|
      data = JSON.parse(payload)
      expect(data).to include('component' => 'auth', 'level' => 'info', 'request_id' => 'req-123', 'msg' => 'login_ok')
      expect(data['timestamp']).to be_present
    end
  end

  it 'strips blocked secret, personal and nested payment keys' do
    allow(Rails.logger).to receive(:info)

    described_class.info(
      component: 'auth',
      password: 'x',
      access_token: 'y',
      email: 'user@example.com',
      nested: { cvv: '123', ok: true }
    )

    expect(Rails.logger).to have_received(:info) do |payload|
      data = JSON.parse(payload)
      expect(data.keys).not_to include('password', 'access_token', 'email')
      expect(data['nested']).to eq('ok' => true)
    end
  end
end
