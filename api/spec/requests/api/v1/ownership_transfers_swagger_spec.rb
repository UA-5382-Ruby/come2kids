# frozen_string_literal: true

require 'swagger_helper'

RSpec.describe 'Api::V1::Ownership transfers', type: :request do
  let(:organization) { create(:organization) }
  let(:owner) { create(:user, email_confirmed_at: Time.current) }
  let(:authorization) { "Bearer #{JwtService.encode(owner)}" }

  before { create(:company_member, :owner, organization: organization, user: owner) }

  it 'creates a transfer' do
    recipient = create(:user, email_confirmed_at: Time.current)
    post "/api/v1/organizations/#{organization.id}/ownership_transfers",
         params: { email: recipient.email }, headers: { 'Authorization' => authorization }
    expect(response).to have_http_status(:created)
  end

  path '/api/v1/organizations/{organization_id}/ownership_transfers' do
    post 'Start an ownership transfer' do
      tags 'Ownership transfers'
      consumes 'application/json'
      produces 'application/json'
      parameter name: :organization_id, in: :path, type: :integer, required: true
      parameter name: :authorization, in: :header, type: :string, required: true
      parameter name: :body, in: :body, schema: {
        type: :object, properties: { email: { type: :string } }, required: %w[email]
      }

      let(:organization_id) { organization.id }
      let(:body) { { email: create(:user, email_confirmed_at: Time.current).email } }

      response '201', 'transfer created' do
        run_test!
      end

      response '403', 'caller is not the owner' do
        let(:authorization) { "Bearer #{JwtService.encode(create(:user))}" }
        run_test!
      end
    end
  end
end
