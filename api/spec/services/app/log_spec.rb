# frozen_string_literal: true

require 'rails_helper'

RSpec.describe App::Log do
  it 'writes JSON without blocked secret keys' do
    allow(Rails.logger).to receive(:info)

    described_class.info(component: 'auth', msg: 'login_ok', password: 'x', access_token: 'y', user_id: 1)

    expect(Rails.logger).to have_received(:info) do |payload|
      data = JSON.parse(payload)
      expect(data['component']).to eq('auth')
      expect(data['msg']).to eq('login_ok')
      expect(data).not_to have_key('password')
      expect(data).not_to have_key('access_token')
    end
  end
end
