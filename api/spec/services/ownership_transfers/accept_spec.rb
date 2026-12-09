# frozen_string_literal: true

require 'rails_helper'

RSpec.describe OwnershipTransfers::Accept do
  let(:organization) { create(:organization) }
  let(:owner) { create(:user, email_confirmed_at: Time.current) }
  let(:recipient) { create(:user, email_confirmed_at: Time.current) }
  let(:transfer) do
    create(:ownership_transfer, organization: organization, from_user: owner, to_user: recipient)
  end

  before do
    create(:company_member, :owner, organization: organization, user: owner)
    create(:company_member, :manager, organization: organization, user: recipient)
  end

  it 'swaps roles atomically and notifies both parties' do
    result = described_class.call(transfer_id: transfer.id, actor: recipient)
    expect(result).to be_success
    expect(transfer.reload.status).to eq('accepted')

    members = CompanyMember.where(organization_id: organization.id).index_by(&:user_id)
    expect(members[recipient.id].role_id).to eq(Role::OWNER_ID)
    expect(members[owner.id].role_id).to eq(Role::MANAGER_ID)
    expect(EmailOutbox.where(template: 'ownership_transfer_accepted').count).to eq(2)
  end

  it 'marks an expired transfer and refuses it' do
    transfer.update!(expires_at: 1.minute.ago)
    result = described_class.call(transfer_id: transfer.id, actor: recipient)
    expect(result.failure.code).to eq(Api::ErrorCodes::OWNERSHIP_TRANSFER_EXPIRED)
    expect(transfer.reload.status).to eq('expired')
  end

  it 'refuses a second acceptance' do
    described_class.call(transfer_id: transfer.id, actor: recipient)
    expect(described_class.call(transfer_id: transfer.id, actor: recipient).failure.code)
      .to eq(Api::ErrorCodes::INVALID_STATUS_TRANSITION)
  end
end
