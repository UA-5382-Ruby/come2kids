# frozen_string_literal: true

require 'rails_helper'

RSpec.describe ExpireOwnershipTransfersJob do
  it 'expires only pending transfers past their deadline' do
    overdue = create(:ownership_transfer, expires_at: 1.minute.ago)
    fresh = create(:ownership_transfer, expires_at: 1.day.from_now)
    accepted = create(:ownership_transfer, status: 'accepted', expires_at: 1.minute.ago)

    described_class.perform_now

    expect(overdue.reload.status).to eq('expired')
    expect(overdue.reload.responded_at).to be_present
    expect(fresh.reload.status).to eq('pending')
    expect(accepted.reload.status).to eq('accepted')
  end
end
