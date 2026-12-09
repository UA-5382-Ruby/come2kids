# frozen_string_literal: true

module Api
  class OwnershipTransferBlueprint < Blueprinter::Base
    identifier :id
    fields :organization_id, :from_user_id, :to_user_id, :status

    field :expires_at do |transfer|
      transfer.expires_at&.utc&.iso8601(3)
    end

    field :responded_at do |transfer|
      transfer.responded_at&.utc&.iso8601(3)
    end

    field :created_at do |transfer|
      transfer.created_at&.utc&.iso8601(3)
    end
  end
end
