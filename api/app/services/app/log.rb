# frozen_string_literal: true

module App
  # Structured JSON application logs (FR-LOG-5). Never log personal, auth, or payment data.
  module Log
    BLOCKED_KEYS = %i[
      token password password_confirmation card card_number cvv cvc authorization
      access_token refresh_token x_token page_url pageUrl secret email phone
    ].freeze

    module_function

    def info(component:, **fields)
      write(:info, component, fields)
    end

    def warn(component:, **fields)
      write(:warn, component, fields)
    end

    def error(component:, **fields)
      write(:error, component, fields)
    end

    def write(level, component, fields)
      payload = {
        timestamp: Time.current.utc.iso8601,
        level: level.to_s,
        component: component.to_s
      }
      payload[:request_id] = Current.request_id if Current.request_id.present?
      payload.merge!(sanitize(fields))

      Rails.logger.public_send(level, payload.to_json)
    end
    private_class_method :write

    def sanitize(value)
      case value
      when Hash
        value.each_with_object({}) do |(key, val), acc|
          next if BLOCKED_KEYS.include?(key.to_sym)

          acc[key.to_sym] = sanitize(val)
        end
      when Array
        value.map { |item| sanitize(item) }
      else
        value
      end
    end
    private_class_method :sanitize
  end
end
