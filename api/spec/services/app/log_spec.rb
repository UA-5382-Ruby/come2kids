# frozen_string_literal: true

require 'rails_helper'

RSpec.describe App::Log do
  after { Current.reset }

  it 'writes JSON with level, timestamp, request_id and without blocked keys' do
    Current.request_id = 'req-123'
    allow(Rails.logger).to receive(:info)

    described_class.info(
      component: 'auth',
      msg: 'login_ok',
      password: 'x',
      access_token: 'y',
      email: 'user@example.com',
      nested: { cvv: '123', ok: true },
      user_id: 1
    )

    expect(Rails.logger).to have_received(:info) do |payload|
      data = JSON.parse(payload)
      expect(data['component']).to eq('auth')
      expect(data['level']).to eq('info')
      expect(data['request_id']).to eq('req-123')
      expect(data['msg']).to eq('login_ok')
      expect(data['timestamp']).to be_present
      expect(data).not_to have_key('password')
      expect(data).not_to have_key('access_token')
      expect(data).not_to have_key('email')
      expect(data['nested']).to eq('ok' => true)
    end
  end
end