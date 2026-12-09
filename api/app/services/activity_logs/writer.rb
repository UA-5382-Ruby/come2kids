# frozen_string_literal: true

module ActivityLogs
  class Writer
    include Dry::Monads[:result]

    SENSITIVE_KEY_PATTERN = /password|token|secret|card|cvv|cvc|pan|authorization|api_key/i

    def self.call(**attrs)
      new(**attrs).call
    end

    def initialize(**attrs)
      @attrs = attrs
    end

    def call
      log = ActivityLog.create!(
        timestamp: @attrs[:timestamp] || Time.current.utc,
        user_id: @attrs[:user_id],
        role: @attrs[:role],
        action: @attrs.fetch(:action),
        entity_type: @attrs[:entity_type],
        entity_id: @attrs[:entity_id]&.to_s,
        result: @attrs.fetch(:result, 'failure'),
        ip: @attrs[:ip],
        user_agent: @attrs[:user_agent],
        request_id: @attrs[:request_id],
        metadata: sanitize_metadata(@attrs.fetch(:metadata, {}))
      )
      Success(log)
    rescue StandardError => e
      Rails.logger.error("[ActivityLogs::Writer] failed to persist log: #{e.class}: #{e.message}")
      Failure(e)
    end

    private

    def sanitize_metadata(value)
      case value
      when Hash
        value.each_with_object({}) do |(k, v), acc|
          next if k.to_s.match?(SENSITIVE_KEY_PATTERN)

          acc[k.to_s] = sanitize_metadata(v)
        end
      when Array
        value.map { |item| sanitize_metadata(item) }
      else
        value
      end
    end
  end
end
