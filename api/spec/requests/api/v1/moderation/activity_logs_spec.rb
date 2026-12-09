# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'GET /api/v1/moderation/activity-logs', type: :request do
  let(:moderator) { create(:user, :moderator) }
  let(:regular_user) { create(:user) }
  let(:moderator_headers) { { 'Authorization' => "Bearer #{JwtService.encode(moderator)}" } }
  let(:user_headers) { { 'Authorization' => "Bearer #{JwtService.encode(regular_user)}" } }

  before { ActivityLog.delete_all }
  after { ActivityLog.delete_all }

  let!(:older_log) do
    ActivityLog.create!(
      timestamp: 2.days.ago.utc,
      user_id: regular_user.id,
      role: 'user',
      action: 'user.login',
      entity_type: 'User',
      entity_id: regular_user.id.to_s,
      result: 'success',
      ip: '127.0.0.1',
      request_id: 'req-1'
    )
  end

  let!(:newer_log) do
    ActivityLog.create!(
      timestamp: 1.hour.ago.utc,
      user_id: moderator.id,
      role: 'moderator',
      action: 'order.create',
      entity_type: 'Order',
      entity_id: '42',
      result: 'success',
      ip: '127.0.0.1',
      request_id: 'req-2'
    )
  end

  context 'when authenticated as a moderator' do
    it 'returns paginated logs sorted by timestamp desc' do
      get '/api/v1/moderation/activity-logs', params: { page: 1, pageSize: 1 }, headers: moderator_headers

      expect(response).to have_http_status(:ok)
      body = response.parsed_body
      expect(body['data'].size).to eq(1)
      expect(body['data'].first['id']).to eq(newer_log.id.to_s)
      expect(body['pagination']).to include(
        'page' => 1,
        'pageSize' => 1,
        'totalCount' => 2,
        'totalPages' => 2
      )
    end

    it 'filters by user_id and action' do
      get '/api/v1/moderation/activity-logs',
          params: { user_id: regular_user.id, action: 'user.login' },
          headers: moderator_headers

      expect(response).to have_http_status(:ok)
      ids = response.parsed_body['data'].map { |item| item['id'] }
      expect(ids).to eq([ older_log.id.to_s ])
    end

    it 'filters by date range (from and to)' do
      get '/api/v1/moderation/activity-logs',
          params: { from: 3.hours.ago.utc.iso8601, to: Time.current.utc.iso8601 },
          headers: moderator_headers

      expect(response).to have_http_status(:ok)
      ids = response.parsed_body['data'].map { |item| item['id'] }
      expect(ids).to eq([ newer_log.id.to_s ])
    end

    it 'returns 400 for invalid ISO 8601 timestamp' do
      get '/api/v1/moderation/activity-logs', params: { from: 'not-a-date' }, headers: moderator_headers

      expect(response).to have_http_status(:bad_request)
    end
  end

  context 'when authenticated as a regular user' do
    it 'returns 403 forbidden' do
      get '/api/v1/moderation/activity-logs', headers: user_headers

      expect(response).to have_http_status(:forbidden)
    end
  end

  context 'when unauthenticated' do
    it 'returns 401 unauthorized' do
      get '/api/v1/moderation/activity-logs'

      expect(response).to have_http_status(:unauthorized)
    end
  end
end