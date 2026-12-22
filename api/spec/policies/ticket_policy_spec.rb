# frozen_string_literal: true

require 'rails_helper'

RSpec.describe TicketPolicy, type: :policy do
  let(:user) { create(:user) }
  let(:other_user) { create(:user) }
  let(:ticket) { create(:ticket, user: user) }

  describe '#my?' do
    it 'allows an authenticated user' do
      expect(described_class.new(user, Ticket).my?).to be(true)
    end

    it 'denies a guest' do
      expect(described_class.new(nil, Ticket).my?).to be(false)
    end
  end

  describe '#show?' do
    it 'allows the ticket owner' do
      expect(described_class.new(user, ticket).show?).to be(true)
    end

    it 'denies another user' do
      expect(described_class.new(other_user, ticket).show?).to be(false)
    end
  end

  describe '#pdf?' do
    it 'allows the ticket holder' do
      expect(described_class.new(user, ticket).pdf?).to be(true)
    end

    it 'allows a manager of the event organization' do
      manager = create(:user)
      create(:company_member, :manager, organization: ticket.event.organization, user: manager)

      expect(described_class.new(manager, ticket).pdf?).to be(true)
    end

    it 'denies an unrelated user' do
      expect(described_class.new(other_user, ticket).pdf?).to be(false)
    end

    it 'denies a guest' do
      expect(described_class.new(nil, ticket).pdf?).to be(false)
    end

    it 'allows a platform moderator' do
      moderator = create(:user, :moderator)

      expect(described_class.new(moderator, ticket).pdf?).to be(true)
    end
  end
end
