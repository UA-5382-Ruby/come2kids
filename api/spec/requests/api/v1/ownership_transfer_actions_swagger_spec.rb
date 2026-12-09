# frozen_string_literal: true

require 'swagger_helper'

RSpec.describe 'Api::V1::Ownership transfer actions', type: :request do
  let(:organization) { create(:organization) }
  let(:owner) { create(:user, email_confirmed_at: Time.current) }
  let(:transfer) do
    create(:ownership_transfer, organization: organization, from_user: owner,
                                to_user: create(:user, email_confirmed_at: Time.current))
  end
  let(:authorization) { "Bearer #{JwtService.encode(transfer.to_user)}" }
  let(:id) { transfer.id }

  before do
    create(:company_member, :owner, organization: organization, user: owner)
    create(:company_member, :manager, organization: organization, user: create(:user))
  end

  it 'accepts a transfer' do
    post "/api/v1/ownership_transfers/#{id}/accept", headers: { 'Authorization' => authorization }
    expect(response).to have_http_status(:ok)
  end

  path '/api/v1/ownership_transfers/{id}/accept' do
    post 'Accept an ownership transfer' do
      tags 'Ownership transfers'
      produces 'application/json'
      parameter name: :id, in: :path, type: :integer, required: true
      parameter name: :authorization, in: :header, type: :string, required: true

      response '200', 'accepted' do
        run_test!
      end

      response '404', 'transfer not found' do
        let(:id) { 0 }
        run_test!
      end
    end
  end

  path '/api/v1/ownership_transfers/{id}/decline' do
    post 'Decline an ownership transfer' do
      tags 'Ownership transfers'
      produces 'application/json'
      parameter name: :id, in: :path, type: :integer, required: true
      parameter name: :authorization, in: :header, type: :string, required: true

      response '200', 'declined' do
        run_test!
      end
    end
  end

  path '/api/v1/ownership_transfers/{id}' do
    delete 'Cancel a pending ownership transfer' do
      tags 'Ownership transfers'
      parameter name: :id, in: :path, type: :integer, required: true
      parameter name: :authorization, in: :header, type: :string, required: true

      response '204', 'cancelled' do
        let(:authorization) { "Bearer #{JwtService.encode(owner)}" }
        run_test!
      end

      response '403', 'caller is not the owner' do
        run_test!
      end
    end
  end
end
