# frozen_string_literal: true

require 'logger'

module App
  # Formats Rails.logger output as structured JSON (FR-LOG-5).
  class JsonLogFormatter < ::Logger::Formatter
    include ActiveSupport::TaggedLogging::Formatter

    def call(severity, time, _progname, msg)
      return "#{msg}\n" if json_object?(msg)

      payload = {
        timestamp: time.utc.iso8601,
        level: severity.downcase,
        message: msg.to_s
      }
      payload[:request_id] = Current.request_id if Current.request_id.present?
      payload[:tags] = current_tags if current_tags.any?
      "#{payload.to_json}\n"
    end

    private

    def json_object?(msg)
      msg.is_a?(String) && msg.start_with?('{') && msg.end_with?('}')
    end
  end
end
