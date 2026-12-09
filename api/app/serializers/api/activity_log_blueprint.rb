# frozen_string_literal: true

module Api
  # Activity log entry stored in MongoDB (FR-LOG-2, FR-LOG-4).
  class ActivityLogBlueprint < Blueprinter::Base
    identifier(:id) { |log| log.id.to_s }

    fields :user_id, :role, :action, :entity_type, :entity_id,
           :result, :ip, :user_agent, :request_id, :metadata

    field(:timestamp) { |log| ModerationFields.time(log.timestamp) }
  end
end
