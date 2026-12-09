# frozen_string_literal: true

module ActivityLogs
  class LogService
    def self.call(**attrs)
      new(**attrs).call
    end

    def initialize(**attrs)
      @attrs = attrs
    end

    def call
      payload = @attrs.merge(
        timestamp: (@attrs[:timestamp] || Time.current.utc).iso8601(6)
      ).stringify_keys

      ActivityLogJob.perform_later(payload)
      true
    rescue StandardError => e
      Rails.logger.error("[ActivityLogs::LogService] failed to enqueue log: #{e.class}: #{e.message}")
      false
    end
  end
end
