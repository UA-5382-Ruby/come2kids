# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Activity logging instrumentation', type: :request do
  let(:user) { create(:user) }
  let(:password) { 'Password123' }

  before do
    Rails.cache.clear
    allow(ActivityLogs::LogService).to receive(:call)
  end

  describe 'POST /api/v1/auth/login' do
    it 'logs successful login' do
      post '/api/v1/auth/login', params: { email: user.email, password: password }, as: :json

      expect(response).to have_http_status(:ok)
      expect(ActivityLogs::LogService).to have_received(:call).with(
        hash_including(
          user_id: user.id,
          action: 'user.login',
          entity_type: 'User',
          entity_id: user.id,
          result: 'success'
        )
      )
    end

    it 'logs failed login with invalid credentials' do
      post '/api/v1/auth/login', params: { email: user.email, password: 'WrongPassword1' }, as: :json

      expect(response).to have_http_status(:unauthorized)
      expect(ActivityLogs::LogService).to have_received(:call).with(
        hash_including(
          user_id: nil,
          action: 'user.login',
          result: 'failure',
          metadata: { reason: 'invalid_credentials' }
        )
      )
    end
  end

  describe 'PUT /api/v1/users/me' do
    let(:headers) { { 'Authorization' => "Bearer #{JwtService.encode(user)}" } }

    it 'logs profile update with changed fields' do
      put '/api/v1/users/me', params: { user: { first_name: 'Updated' } }, headers: headers, as: :json

      expect(response).to have_http_status(:ok)
      expect(ActivityLogs::LogService).to have_received(:call).with(
        hash_including(
          user_id: user.id,
          action: 'user.profile_update',
          entity_type: 'User',
          entity_id: user.id,
          result: 'success',
          metadata: { changed_fields: [ 'first_name' ] }
        )
      )
    end
  end
end
