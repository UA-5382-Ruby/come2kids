# frozen_string_literal: true

module App
  # Structured JSON application logs. Never log tokens, passwords, or card data.
  module Log
    BLOCKED_KEYS = %i[
      token password password_confirmation card cvv authorization
      access_token refresh_token x_token page_url pageUrl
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
      payload = sanitize(fields).merge(component: component.to_s)
      Rails.logger.public_send(level, payload.to_json)
    end
    private_class_method :write

    def sanitize(fields)
      fields.each_with_object({}) do |(key, value), acc|
        next if BLOCKED_KEYS.include?(key.to_sym)

        acc[key.to_sym] = value
      end
    end
    private_class_method :sanitize
  end
end
