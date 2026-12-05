# frozen_string_literal: true

module Caching
  # Thin Rails.cache wrapper with a stable key namespace for domain reads.
  module Store
    PREFIX = 'come2kids:v1'

    module_function

    def fetch(*parts, expires_in:, &block)
      Rails.cache.fetch(key(parts), expires_in: expires_in, &block)
    end

    def delete(*parts)
      Rails.cache.delete(key(parts))
    end

    def delete_matched(pattern)
      Rails.cache.delete_matched("#{PREFIX}:#{pattern}")
    end

    def key(parts)
      "#{PREFIX}:#{Array(parts).flatten.map(&:to_s).join(':')}"
    end
  end
end
