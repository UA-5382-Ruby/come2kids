# frozen_string_literal: true

module ActivityLoggable
  extend ActiveSupport::Concern

  private

  def log_activity(action:, result: 'success', entity: nil, entity_type: nil, entity_id: nil, user: current_user, metadata: {})
    ActivityLogs::LogService.call(
      user_id: user&.id,
      role: user&.platform_role&.to_s&.downcase || 'guest',
      action: action,
      entity_type: entity_type || entity&.class&.name,
      entity_id: entity_id || entity&.id,
      result: result,
      ip: Current.ip || request.remote_ip,
      user_agent: Current.user_agent || request.user_agent,
      request_id: Current.request_id || request.request_id,
      metadata: metadata
    )
  end
end
