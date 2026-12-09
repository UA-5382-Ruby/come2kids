# frozen_string_literal: true

require 'rails_helper'

RSpec.describe OwnershipTransfers::Create do
  let(:organization) { create(:organization) }
  let(:owner) { create(:user, email_confirmed_at: Time.current) }
  let(:recipient) { create(:user, email_confirmed_at: Time.current) }

  before { create(:company_member, :owner, organization: organization, user: owner) }

  def call(email: recipient.email)
    described_class.call(organization_id: organization.id, actor: owner, email: email)
  end

  it 'creates a pending transfer and enqueues the request email' do
    result = call
    expect(result).to be_success
    transfer = result.value!
    expect(transfer.status).to eq('pending')
    expect(transfer.expires_at).to be_within(1.minute).of(7.days.from_now)
    expect(EmailOutbox.sole.template).to eq('ownership_transfer_requested')
    expect(EmailOutbox.sole.to_email).to eq(recipient.email)
  end

  it 'rejects a second pending transfer' do
    call
    expect(call.failure.code).to eq(Api::ErrorCodes::OWNERSHIP_TRANSFER_PENDING)
    expect(OwnershipTransfer.count).to eq(1)
  end

  it 'rejects a recipient who already owns an organization' do
    create(:company_member, :owner, organization: create(:organization), user: recipient)
    expect(call.failure.code).to eq(Api::ErrorCodes::RECIPIENT_ALREADY_OWNER)
  end

  it 'rejects an unverified recipient' do
    recipient.update!(email_confirmed_at: nil)
    expect(call.failure.code).to eq(Api::ErrorCodes::VALIDATION_FAILED)
  end

  it 'rejects an unknown email' do
    expect(call(email: 'nobody@example.com').failure.code).to eq(Api::ErrorCodes::VALIDATION_FAILED)
  end

  it 'rejects a blocked organization' do
    organization.update!(status: 'blocked', blocked_at: Time.current, block_reason: 'Fraud')
    expect(call.failure.code).to eq(Api::ErrorCodes::INVALID_STATUS_TRANSITION)
  end
end
