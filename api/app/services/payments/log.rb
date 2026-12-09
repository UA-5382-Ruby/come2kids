# frozen_string_literal: true

module Payments
  # Structured JSON logs for the monobank payment flow. Never log tokens, card data, or page URLs.
  module Log
    BLOCKED_KEYS = %i[token x_token password card cvv page_url pageUrl authorization].freeze

    module_function

    def info(**fields)
      write(:info, fields)
    end

    def warn(**fields)
      write(:warn, fields)
    end

    def error(**fields)
      write(:error, fields)
    end

    def write(level, fields)
      payload = sanitize(fields).merge(component: 'payments')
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
