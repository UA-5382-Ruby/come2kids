# frozen_string_literal: true

require 'rails_helper'

RSpec.describe OwnershipTransferMailer do
  let(:organization) { create(:organization) }
  let(:transfer) { create(:ownership_transfer, organization: organization) }
  let(:outbox) do
    EmailOutbox.create!(
      to_email: transfer.to_user.email, template: 'ownership_transfer_requested',
      dedup_key: "ownership_transfer_requested:#{transfer.id}",
      payload: { 'ownership_transfer_id' => transfer.id, 'user_id' => transfer.to_user.id }
    )
  end

  before { OrganizationTranslation.create!(organization: organization, locale: 'uk', name: 'Демо Події') }

  it 'renders the request in Ukrainian by default' do
    mail = described_class.requested(outbox)
    expect(mail.to).to eq([ transfer.to_user.email ])
    expect(mail.subject).to include('Демо Події')
    expect(mail.body.encoded).to include('Демо Події')
  end

  it 'renders the request in English when the recipient prefers en' do
    transfer.to_user.update!(preferred_locale: 'en')
    OrganizationTranslation.create!(organization: organization, locale: 'en', name: 'Demo Events')
    mail = described_class.requested(outbox)
    expect(mail.subject).to include('Demo Events')
    expect(mail.body.encoded).to include('Demo Events')
  end

  it 'notifies the previous owner about acceptance' do
    row = EmailOutbox.create!(
      to_email: transfer.from_user.email, template: 'ownership_transfer_accepted',
      dedup_key: "ownership_transfer_accepted:#{transfer.id}:from",
      payload: { 'ownership_transfer_id' => transfer.id, 'user_id' => transfer.from_user.id }
    )
    mail = described_class.accepted(row)
    expect(mail.to).to eq([ transfer.from_user.email ])
  end
end
