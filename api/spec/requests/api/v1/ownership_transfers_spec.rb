# frozen_string_literal: true

require 'rails_helper'

RSpec.describe 'Api::V1::Ownership transfers', type: :request do
  let(:organization) { create(:organization) }
  let(:owner) { create(:user, email_confirmed_at: Time.current) }
  let(:recipient) { create(:user, email_confirmed_at: Time.current) }

  before do
    create(:company_member, :owner, organization: organization, user: owner)
    create(:company_member, :manager, organization: organization, user: recipient)
    OrganizationTranslation.create!(organization: organization, locale: 'uk', name: 'Демо Події')
  end

  def auth_headers(user)
    { 'Authorization' => "Bearer #{JwtService.encode(user)}" }
  end

  it 'creates a transfer for the owner' do
    post "/api/v1/organizations/#{organization.id}/ownership_transfers",
         params: { email: recipient.email }, headers: auth_headers(owner)
    expect(response).to have_http_status(:created)
    expect(response.parsed_body.fetch('data')).to include('status' => 'pending', 'to_user_id' => recipient.id)
  end

  it 'rejects a manager' do
    manager = create(:user, email_confirmed_at: Time.current)
    create(:company_member, :manager, organization: organization, user: manager)
    post "/api/v1/organizations/#{organization.id}/ownership_transfers",
         params: { email: recipient.email }, headers: auth_headers(manager)
    expect(response).to have_http_status(:forbidden)
  end

  it 'requires authentication' do
    post "/api/v1/organizations/#{organization.id}/ownership_transfers", params: { email: recipient.email }
    expect(response).to have_http_status(:unauthorized)
  end

  context 'with a pending transfer' do
    let!(:transfer) do
      create(:ownership_transfer, organization: organization, from_user: owner, to_user: recipient)
    end

    it 'accepts for the recipient' do
      post "/api/v1/ownership_transfers/#{transfer.id}/accept", headers: auth_headers(recipient)
      expect(response).to have_http_status(:ok)
      expect(transfer.reload.status).to eq('accepted')
    end

    it 'declines for the recipient' do
      post "/api/v1/ownership_transfers/#{transfer.id}/decline", headers: auth_headers(recipient)
      expect(response).to have_http_status(:ok)
      expect(transfer.reload.status).to eq('declined')
    end

    it 'rejects acceptance by the current owner' do
      post "/api/v1/ownership_transfers/#{transfer.id}/accept", headers: auth_headers(owner)
      expect(response).to have_http_status(:forbidden)
    end

    it 'cancels for the owner' do
      delete "/api/v1/ownership_transfers/#{transfer.id}", headers: auth_headers(owner)
      expect(response).to have_http_status(:no_content)
      expect(transfer.reload.status).to eq('cancelled')
    end

    it 'returns 404 for a missing transfer' do
      post '/api/v1/ownership_transfers/999999/accept', headers: auth_headers(recipient)
      expect(response).to have_http_status(:not_found)
    end
  end
end
